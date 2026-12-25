// Writes the n8n workflow. The nine rules are taken from regeln.js, so all versions follow the same rules.
// Run: node n8n/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const rules = readFileSync(new URL('../regeln.js', import.meta.url), 'utf8').replaceAll('export ', '');

const check = `${rules}
const zeilen = (knoten) => $(knoten).all().map((item) => item.json);
const listen = { felder: zeilen('Feldliste öffnen'), lieferanten: zeilen('Lieferanten öffnen'), bestellungen: zeilen('Bestellungen öffnen') };
for (const [name, spalte] of [['felder', 'Feld'], ['lieferanten', 'USt-IdNr'], ['bestellungen', 'Bestell-Nr']]) if (!listen[name][0]?.[spalte]) throw new Error('Die Liste ' + name + ' hat keine Spalte ' + spalte);
// The XML node gives { 'cbc:ID': 'RE-1001', ... }. A part that occurs several times is a list: take the first one.
const kind = (knoten, name) => { const [, wert] = Object.entries(knoten).find(([key]) => key.split(':').pop() === name) ?? []; return Array.isArray(wert) ? wert[0] : wert; };
const text = (wert) => (typeof wert === 'string' ? wert : '');

const dateien = $('Rechnungen lesen').all().map((item) => item.json.fileName);
// The XML node silently drops a file it cannot open. The number from the step before shows which one is missing.
const gelesen = new Map($input.all().filter((item) => item.json.datei).map(({ json: { datei } }) => [Number(datei.nummer), kind(datei, 'Invoice')]));
const ergebnisse = [];
for (const [i, datei] of dateien.entries()) {
  const wurzel = gelesen.get(i);
  ergebnisse.push({ datei, ...(wurzel ? pruefen(lesen(wurzel, listen.felder, kind, text), listen, ergebnisse) : NICHT_LESBAR) });
}
return ergebnisse.map((r) => ({ json: { ...r.felder, Datei: r.datei, ok: r.ok, Kostenart: r.kostenart, Telefon: r.telefon, Grund: r.gruende.map((g) => g.de).join(' | ') } }));`;

const node = (name, type, version, position, parameters, extra = {}) => ({ id: name.toLowerCase().replace(/[^a-z]+/g, '-'), name, type: `n8n-nodes-base.${type}`, typeVersion: version, position, parameters, ...extra });
const root = '{{ $env.RECHNUNGEN_ORDNER }}', once = { executeOnce: true };
const read = (name, file, position) => node(name, 'readWriteFile', 1, position, { operation: 'read', fileSelector: `=${root}/uipath/Data/${file}`, options: {} }, once);
const open = (name, position) => node(name, 'extractFromFile', 1, position, { operation: 'csv', options: { delimiter: ';', headerRow: true, enableBOM: true } });
/** Keeps only these columns, in this order. { column: field of the invoice } */
const columns = (name, position, map) => node(name, 'set', 3.4, position, { assignments: { assignments: Object.entries(map).map(([column, field], i) => ({ id: String(i), name: column, value: `={{ $json['${field}'] ?? '' }}`, type: 'string' })) }, options: {} });
const toCsv = (name, position) => node(name, 'convertToFile', 1.1, position, { operation: 'csv', options: { delimiter: ';', headerRow: true } });
const write = (name, file, position) => node(name, 'readWriteFile', 1, position, { operation: 'write', fileName: `=${root}/n8n/ausgabe/${file}`, options: {} });

const nodes = [
  node('Start von Hand', 'manualTrigger', 1, [0, 0], {}),
  read('Feldliste lesen', '0_Listen/Felder.csv', [220, 0]), open('Feldliste öffnen', [440, 0]),
  read('Lieferanten lesen', '0_Listen/Lieferanten.csv', [660, 0]), open('Lieferanten öffnen', [880, 0]),
  read('Bestellungen lesen', '0_Listen/Bestellungen.csv', [1100, 0]), open('Bestellungen öffnen', [1320, 0]),
  read('Rechnungen lesen', '1_Eingang/*.xml', [0, 260]),
  node('Datei zu Text', 'extractFromFile', 1, [220, 260], { operation: 'xml', destinationKey: 'data', options: {} }),
  node('Nummer dazu', 'set', 3.4, [440, 260], { assignments: { assignments: [{ id: '0', name: 'data', value: "={{ '<datei><nummer>' + $itemIndex + '</nummer>' + $json.data.replace(/<[?]xml[^>]*[?]>/, '') + '</datei>' }}", type: 'string' }] }, options: {} }),
  node('XML öffnen', 'xml', 1, [660, 260], { mode: 'xmlToJson', dataPropertyName: 'data', options: { explicitArray: false, ignoreAttrs: true } }, { onError: 'continueRegularOutput', alwaysOutputData: true }),
  node('Neun Regeln prüfen', 'code', 2, [880, 260], { jsCode: check }),
  node('Alles richtig?', 'if', 2.2, [1100, 260], { conditions: { options: { caseSensitive: true, typeValidation: 'strict', version: 2 }, conditions: [{ id: 'ok', leftValue: '={{ $json.ok }}', rightValue: '', operator: { type: 'boolean', operation: 'true', singleValue: true } }], combinator: 'and' }, options: {} }),
  columns('Buchungszeile', [1320, 160], { 'Rechnungs-Nr': 'Rechnungs-Nr', Rechnungsdatum: 'Rechnungsdatum', Lieferant: 'Verkäufer', 'Bestell-Nr': 'Bestell-Nr', Kostenart: 'Kostenart', 'Netto EUR': 'Netto', 'Steuer EUR': 'Steuer', 'Brutto EUR': 'Brutto', IBAN: 'IBAN', Fällig: 'Fällig' }),
  toCsv('Ergebnis als CSV', [1540, 160]), write('Ergebnis speichern', 'Ergebnis.csv', [1760, 160]),
  columns('Zeile mit Grund', [1320, 380], { Datei: 'Datei', 'Rechnungs-Nr': 'Rechnungs-Nr', Lieferant: 'Verkäufer', 'Brutto EUR': 'Brutto', Grund: 'Grund', 'Telefon laut Lieferantenliste': 'Telefon' }),
  toCsv('Prüfliste als CSV', [1540, 380]), write('Prüfliste speichern', 'Pruefliste.csv', [1760, 380]),
];

const connections = {};
const connect = (from, to, output = 0) => { const main = ((connections[from] ??= { main: [] }).main); while (main.length <= output) main.push([]); main[output].push({ node: to, type: 'main', index: 0 }); };
const line = (...names) => names.slice(1).forEach((to, i) => connect(names[i], to));
line(...nodes.slice(0, 13).map((n) => n.name));
connect('Alles richtig?', 'Buchungszeile', 0); connect('Alles richtig?', 'Zeile mit Grund', 1);
line('Buchungszeile', 'Ergebnis als CSV', 'Ergebnis speichern'); line('Zeile mit Grund', 'Prüfliste als CSV', 'Prüfliste speichern');

writeFileSync(new URL('rechnungseingang.json', import.meta.url), JSON.stringify({ id: 'rechnungseingang1', name: 'Rechnungseingang', nodes, connections, settings: { executionOrder: 'v1' }, active: false }, null, 2) + '\n');
