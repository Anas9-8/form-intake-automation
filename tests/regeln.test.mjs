import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BEISPIELE, NICHT_LESBAR, pruefen } from '../regeln.js';

const gut = BEISPIELE[0].felder;
const regeln = (aenderung, bekannt) => pruefen({ ...gut, ...aenderung }, bekannt).gruende.map((g) => g.regel);

// Reads one of the lists the robot wrote. First line: column names.
const liste = (datei) => readFileSync(new URL(`../uipath/Data/${datei}`, import.meta.url), 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/).slice(1).map((z) => z.split(';'));

test('browser rules agree with the recorded UiPath run for all ten forms', () => {
  const bekannt = [], gutErwartet = [], pruefErwartet = [];
  for (const b of BEISPIELE) {
    const r = b.felder ? pruefen(b.felder, bekannt) : NICHT_LESBAR;
    if (b.felder) bekannt.push(b.felder['Formular-Nr']);
    if (r.ok) gutErwartet.push([b.felder['Formular-Nr'], r.gesamt.toFixed(2), r.kategorie]);
    else pruefErwartet.push([b.datei, r.gruende.map((g) => g.de).join(' | ')]);
  }
  assert.deepEqual(liste('3_Ergebnis/Ergebnis.csv').map((z) => [z[0], z[6], z[7]]), gutErwartet);
  const letzterLauf = liste('Audit_Log.csv').slice(-10).filter((z) => z[2] === 'PRUEFEN').map((z) => [z[1], z[3]]);
  assert.deepEqual(letzterLauf, pruefErwartet);
  assert.equal(gutErwartet.length + pruefErwartet.length, 10);
});
test('limits are exact', () => {
  assert.deepEqual(regeln({ Menge: '500', Einzelpreis: '2' }), []);
  assert.deepEqual(regeln({ Menge: '500', Einzelpreis: '2,01' }), [8]);
  assert.deepEqual(regeln({ Menge: '501', Einzelpreis: '0.01' }), [6]);
  assert.deepEqual(regeln({ Menge: '0' }), [6]);
  assert.deepEqual(regeln({ Menge: '-5' }), [6]);
  assert.deepEqual(regeln({ Einzelpreis: '0' }), [7]);
});
test('leap years are handled', () => {
  assert.deepEqual(regeln({ Datum: '2028-02-29' }), []);
  assert.deepEqual(regeln({ Datum: '2026-02-29' }), [4]);
});
test('empty form names every required field once', () => {
  assert.deepEqual(pruefen({}).gruende.map((g) => g.regel), [1]);
});
test('wrong number format and known number', () => {
  assert.deepEqual(regeln({ 'Formular-Nr': 'ba-1' }), [2]);
  assert.deepEqual(regeln({}, ['BA-2026-001']), [3]);
});
