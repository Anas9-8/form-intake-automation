// The same nine rules as uipath/Formular_Pruefen.xaml, in the same order.
export const FELDER = ['Formular-Nr', 'Datum', 'Name', 'Abteilung', 'E-Mail', 'Artikel', 'Menge', 'Einzelpreis', 'Bemerkung'];
export const REGELN = [
  ['Pflichtfelder', 'Required fields'], ['Format der Formular-Nr', 'Form number format'],
  ['Formular-Nr nur einmal', 'Form number used once'], ['Datum', 'Date'], ['E-Mail', 'E-mail'],
  ['Menge 1 bis 500', 'Quantity 1 to 500'], ['Einzelpreis', 'Unit price'],
  ['Höchstens 1000 €', 'At most €1,000'], ['Kategorie erkannt', 'Category recognised'],
];
const EN = {
  2: 'Form number has the wrong format', 3: 'Form number is a duplicate', 4: 'Date is invalid (expected YYYY-MM-DD)',
  5: 'E-mail is invalid', 6: 'Quantity is not a whole number from 1 to 500', 7: 'Unit price is invalid',
  8: 'Over 1,000 euros: approval needed', 9: 'Category is unclear',
};

function datumGueltig(text) {
  const m = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(text);
  if (!m || m[1] === '0000') return false;
  const d = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === text;
}

export function kategorieVon(artikel, bemerkung) {
  const text = `${artikel} ${bemerkung}`.toLowerCase();
  if (/ethanol|puffer|reagenz|agarose/.test(text)) return 'Chemikalie';
  if (/handschuh|pipettenspitze|petrischale|r(ö|oe)hrchen/.test(text)) return 'Verbrauchsmaterial';
  if (/zentrifuge|waage|mikroskop|pipette/.test(text)) return 'Gerät';
  return 'unklar';
}

/** Checks one form. `bekannt` holds the form numbers seen before. */
export function pruefen(eingabe, bekannt = []) {
  const f = Object.fromEntries(FELDER.map((n) => [n, String(eingabe[n] ?? '').trim()]));
  const gruende = [];
  const melde = (regel, de, en = EN[regel]) => gruende.push({ regel, de, en });

  const fehlend = FELDER.filter((n) => n !== 'Bemerkung' && f[n] === '').join(', ');
  if (fehlend) melde(1, `Pflichtfeld fehlt: ${fehlend}`, `Required field missing: ${fehlend}`);
  const nr = f['Formular-Nr'];
  if (nr && !/^BA-[0-9]{4}-[0-9]{3}$/.test(nr)) melde(2, 'Formular-Nr hat ein falsches Format');
  if (nr && bekannt.includes(nr)) melde(3, 'Formular-Nr ist doppelt');
  if (f.Datum && !datumGueltig(f.Datum)) melde(4, 'Datum ist ungültig (erwartet JJJJ-MM-TT)');
  if (f['E-Mail'] && !/^[^@ ]+@[^@ ]+[.][^@ .]+$/.test(f['E-Mail'])) melde(5, 'E-Mail ist ungültig');

  const menge = /^[0-9]{1,6}$/.test(f.Menge) ? Number(f.Menge) : 0;
  // Prices are counted in cents, because 0.1 + 0.2 is not exactly 0.3 in JavaScript.
  const cent = /^[0-9]{1,7}([.,][0-9]{1,2})?$/.test(f.Einzelpreis) ? Math.round(Number(f.Einzelpreis.replace(',', '.')) * 100) : 0;
  if (f.Menge && (menge < 1 || menge > 500)) melde(6, 'Menge ist keine ganze Zahl von 1 bis 500');
  if (f.Einzelpreis && cent <= 0) melde(7, 'Einzelpreis ist ungültig');
  const gesamt = (menge * cent) / 100;
  if (gesamt > 1000) melde(8, 'Über 1000 Euro: Genehmigung nötig');
  const kategorie = kategorieVon(f.Artikel, f.Bemerkung);
  if (f.Artikel && kategorie === 'unklar') melde(9, 'Kategorie ist unklar');

  return { felder: f, ok: gruende.length === 0, gruende, kategorie, gesamt };
}

const form = (datei, ...werte) => ({ datei, felder: Object.fromEntries(FELDER.map((n, i) => [n, String(werte[i])])) });
// The same ten invented forms that make_forms.py creates for the UiPath robot.
export const BEISPIELE = [
  form('01_ok_ethanol.xlsx', 'BA-2026-001', '2026-11-02', 'Mia Muster', 'Labor A', 'mia@beispiel-labor.example', 'Ethanol 70 %, 1 l', 10, 8.5, ''),
  form('02_ok_handschuhe.xlsx', 'BA-2026-002', '2026-11-02', 'Ben Beispiel', 'Labor B', 'ben@beispiel-labor.example', 'Nitril-Handschuhe Gr. M', 20, 6.9, 'bitte puderfrei'),
  form('03_fehlende_email.xlsx', 'BA-2026-003', '2026-11-03', 'Lea Test', 'Labor A', '', 'Petrischalen 90 mm', 100, 0.35, ''),
  form('04_menge_als_text.xlsx', 'BA-2026-004', '2026-11-03', 'Tom Probe', 'Labor C', 'tom@beispiel-labor.example', 'Pipettenspitzen 200 µl', 'zehn', 12, ''),
  form('05_ueber_1000_euro.xlsx', 'BA-2026-005', '2026-11-04', 'Mia Muster', 'Labor A', 'mia@beispiel-labor.example', 'Mini-Zentrifuge', 2, 640, 'Ersatz für altes Gerät'),
  form('06_doppelte_nummer.xlsx', 'BA-2026-002', '2026-11-05', 'Ben Beispiel', 'Labor B', 'ben@beispiel-labor.example', 'Nitril-Handschuhe Gr. M', 20, 6.9, ''),
  form('07_unklarer_artikel.xlsx', 'BA-2026-007', '2026-11-05', 'Eva Fiktiv', 'Labor C', 'eva@beispiel-labor.example', 'Sonderteil XY', 1, 45, ''),
  form('08_falsches_datum.xlsx', 'BA-2026-008', '31.02.2026', 'Lea Test', 'Labor A', 'lea@beispiel-labor.example', 'Agarose, 100 g', 2, 89, ''),
  form('09_ok_puffer.xlsx', 'BA-2026-009', '2026-11-06', 'Tom Probe', 'Labor C', 'tom@beispiel-labor.example', 'PBS-Puffer 10x', 6, '14,20', ''),
  { datei: '10_kaputte_datei.xlsx', felder: null },
];
export const NICHT_LESBAR = { felder: Object.fromEntries(FELDER.map((n) => [n, ''])), ok: false, kategorie: '', gesamt: 0,
  gruende: [{ regel: 0, de: 'Datei ist nicht lesbar', en: 'File cannot be read' }] };
