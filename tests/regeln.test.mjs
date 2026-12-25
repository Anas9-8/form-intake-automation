import test from 'node:test';
import assert from 'node:assert/strict';
import { ibanStimmt, pruefen } from '../regeln.js';
import { datei, ergebnisse, felder, grund, listen, liste } from './hilfe.mjs';

const [gut] = ergebnisse;                                   // the first invoice is in order
const regeln = (aenderung, frueher) => pruefen({ ...gut.felder, ...aenderung }, listen, frueher).gruende.map((g) => g.regel);

const angenommen = ergebnisse.filter((r) => r.ok).map(({ felder: f, kostenart }) => ({ 'Rechnungs-Nr': f['Rechnungs-Nr'], Rechnungsdatum: f.Rechnungsdatum, Lieferant: f.Verkäufer, 'Bestell-Nr': f['Bestell-Nr'], Kostenart: kostenart, 'Netto EUR': f.Netto, 'Steuer EUR': f.Steuer, 'Brutto EUR': f.Brutto, IBAN: f.IBAN, Fällig: f.Fällig }));
const zumMenschen = ergebnisse.filter((r) => !r.ok).map((r) => ({ Datei: r.datei, 'Rechnungs-Nr': r.felder?.['Rechnungs-Nr'] ?? '', Lieferant: r.felder?.Verkäufer ?? '', 'Brutto EUR': r.felder?.Brutto ?? '', Grund: grund(r), 'Telefon laut Lieferantenliste': r.telefon }));

test('the twelve invoices: three can be booked, nine go to a person', () => {
  assert.deepEqual(ergebnisse.map((r) => r.gruende.map((g) => g.regel).join(',')), ['', '', '1', '4,8', '5', '', '7', '8', '9', '3,6,8', '2,8', '0']);
});
test('the UiPath robot wrote exactly the same lists', () => {
  assert.deepEqual(liste('uipath/Data/3_Ergebnis/Ergebnis.csv'), angenommen);
  assert.deepEqual(liste('uipath/Data/2_Pruefen/Pruefliste.csv'), zumMenschen);
});
test('n8n wrote exactly the same lists', () => {
  assert.deepEqual(liste('n8n/ausgabe/Ergebnis.csv'), angenommen);
  assert.deepEqual(liste('n8n/ausgabe/Pruefliste.csv'), zumMenschen);
});
test('the audit log has one line for every invoice', () => {
  const lauf = liste('uipath/Data/Audit_Log.csv', ['Zeit', 'Datei', 'Weg', 'Grund']).slice(-12);
  assert.deepEqual(lauf.map(({ Datei, Weg, Grund }) => [Datei, Weg, Grund]), ergebnisse.map((r) => [r.datei, r.ok ? 'OK' : 'PRUEFEN', grund(r)]));
});
test('the n8n file holds the current rules', () => {
  const code = JSON.parse(datei('n8n/rechnungseingang.json')).nodes.find((n) => n.name === 'Neun Regeln prüfen').parameters.jsCode;
  assert.ok(code.startsWith(datei('regeln.js').replaceAll('export ', '')));
});

test('the limit of 1,000 euros is exact', () => {
  assert.deepEqual(regeln({ Netto: '100.00', Steuer: '900.00', Brutto: '1000.00' }), []);
  assert.deepEqual(regeln({ Netto: '100.00', Steuer: '900.01', Brutto: '1000.01' }), [9]);
});
test('the order covers its amount and not one cent more', () => {
  assert.deepEqual(regeln({ Netto: '180.00', Steuer: '0.00', Brutto: '180.00' }), []);
  assert.deepEqual(regeln({ Netto: '180.01', Steuer: '0.00', Brutto: '180.01' }), [8]);
});
test('for a changed bank account the person gets the telephone number we know, not the one on the invoice', () => {
  const faelschung = ergebnisse.find((r) => r.datei === '07_neue_iban.xml');
  assert.equal(faelschung.telefon, '069 90009 101');
  assert.ok(!datei('uipath/Data/1_Eingang/07_neue_iban.xml').includes(faelschung.telefon));
});
test('the same bill under a new number is not paid twice', () => {
  assert.deepEqual(regeln({ 'Rechnungs-Nr': 'RE-1002' }, [gut]), [8]);
  assert.deepEqual(regeln({ Netto: '80.00', Steuer: '0.00', Brutto: '80.00' }, [{ ...gut, felder: { ...gut.felder, 'Rechnungs-Nr': 'RE-1000', Netto: '100.00' } }]), []);
});
test('two suppliers may use the same invoice number', () => {
  assert.deepEqual(regeln({}, [{ ...gut, felder: { ...gut.felder, 'USt-IdNr': 'DE223344507', 'Bestell-Nr': 'B-2026-042' } }]), []);
});
test('nonsense instead of an amount is never accepted', () => {
  for (const wert of ['abc', '-180.00', '1e3', '180,00', '']) assert.ok(regeln({ Netto: wert, Steuer: wert, Brutto: wert }).includes(5), wert);
});
test('cents are added without rounding errors', () => {
  assert.deepEqual(regeln({ Netto: '0.10', Steuer: '0.20', Brutto: '0.30' }), []);
});
test('an empty invoice names every required detail', () => {
  const leer = Object.fromEntries(listen.felder.map((z) => [z.Feld, '']));
  assert.equal(pruefen(leer, listen).gruende[0].de, 'Pflichtangabe fehlt: Rechnungs-Nr, Rechnungsdatum, Leistungsdatum, Verkäufer, Anschrift Verkäufer, USt-IdNr, Empfänger, Anschrift Empfänger, Leistung, Menge, Netto, Steuersatz, Steuer');
});
test('check digits of a bank account', () => {
  assert.ok(ibanStimmt('DE89370400440532013000'));          // the well-known sample account number
  for (const falsch of ['DE98370400440532013000', 'DE89370400440532013001', 'de89370400440532013000', 'DE89 3704 0044 0532 0130 00', '']) assert.ok(!ibanStimmt(falsch), falsch);
});
test('text from outside cannot break the lists or become a formula', () => {
  const xml = datei('uipath/Data/1_Eingang/01_buerobedarf.xml').replace('<cbc:ID>RE-1001<', '<cbc:ID>=1+1;\n x<');
  assert.equal(felder(xml)['Rechnungs-Nr'], "'=1+1, x");
});
