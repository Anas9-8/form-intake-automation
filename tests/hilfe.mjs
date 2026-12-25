// Opens the lists and the sample invoices for the tests, without an extra package.
import { readFileSync, readdirSync } from 'node:fs';
import { NICHT_LESBAR, lesen, pruefen } from '../regeln.js';

export const datei = (pfad) => readFileSync(new URL(`../${pfad}`, import.meta.url), 'utf8').replace(/^\uFEFF/, '');
/** The rows of a list, each as { column: value }. */
export function liste(pfad, kopf) {
  const zeilen = datei(pfad).split(/\r?\n/).filter(Boolean).map((zeile) => zeile.split(';').map((wert) => wert.replace(/^"|"$/g, '')));
  const spalten = kopf ?? zeilen.shift();
  return zeilen.map((zeile) => Object.fromEntries(spalten.map((name, i) => [name, zeile[i]])));
}
const DATEN = 'uipath/Data';
export const listen = { felder: liste(`${DATEN}/0_Listen/Felder.csv`), lieferanten: liste(`${DATEN}/0_Listen/Lieferanten.csv`), bestellungen: liste(`${DATEN}/0_Listen/Bestellungen.csv`) };

/** A very small XML reader, just enough for these files. A file that breaks off gives null. */
function oeffnen(xml) {
  const wurzel = { kinder: [] }, weg = [wurzel];
  for (const [, ende, name, text] of xml.matchAll(/<(\/?)([\w:]+)[^>]*>([^<]*)/g)) {
    if (ende) weg.pop();
    else { const knoten = { name: name.split(':').pop(), text, kinder: [] }; weg.at(-1).kinder.push(knoten); weg.push(knoten); }
  }
  return weg.length === 1 && xml.trim().endsWith('>') ? wurzel.kinder[0] : null;
}
export function felder(xml) {
  const wurzel = oeffnen(xml);
  return wurzel && lesen(wurzel, listen.felder, (knoten, name) => knoten.kinder.find((k) => k.name === name), (knoten) => knoten.text);
}

/** All twelve invoices, checked one after the other as the robot does. */
export const ergebnisse = [];
for (const name of readdirSync(new URL(`../${DATEN}/1_Eingang`, import.meta.url)).sort()) {
  const f = felder(datei(`${DATEN}/1_Eingang/${name}`));
  ergebnisse.push({ datei: name, ...(f ? pruefen(f, listen, ergebnisse) : NICHT_LESBAR) });
}
export const grund = (r) => r.gruende.map((g) => g.de).join(' | ');
