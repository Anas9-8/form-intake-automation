// The nine rules for incoming invoices, in the same order as uipath/Rechnung_Pruefen.xaml.
// The web page and the n8n workflow use this file.

export const WIR = 'Beispiel Handel GmbH';   // the invented company that receives the invoices
export const GRENZE = 1000;                  // euros; above this amount a person has to approve

export const REGELN = [
  ['Pflichtangaben sind da', 'Required details are there'], ['An uns gerichtet', 'Addressed to us'], ['Lieferant ist bekannt', 'Supplier is known'],
  ['Nummer ist neu', 'Number is new'], ['Beträge stimmen', 'Amounts are right'], ['IBAN ist gültig', 'IBAN is valid'],
  ['IBAN gehört zum Lieferanten', 'IBAN belongs to supplier'], ['Bestellung deckt den Betrag', 'Order covers the amount'], ['Höchstens 1.000 €', 'At most €1,000'],
];

/** Invoices come from outside. In a list, a ; would start a new column and a text with = in front would be a formula in Excel. */
const sauber = (text) => text.replace(/\s+/g, ' ').trim().replaceAll(';', ',').replace(/^[=+@-]/, "'$&");

/** Reads the fields of one invoice. The list Felder.csv says where each field stands in the file.
 *  `kind` finds a child by its name and `text` returns the text of a node: both depend on the tool that opened the XML. */
export function lesen(wurzel, felder, kind, text) {
  return Object.fromEntries(felder.map(({ Feld, Pfad }) => {
    const knoten = Pfad.split('/').reduce((k, name) => k && kind(k, name), wurzel);
    return [Feld, knoten ? sauber(text(knoten)) : ''];
  }));
}

/** Money is counted in cents, because 0.1 + 0.2 is not exactly 0.3 on a computer. A text that is no amount gives NaN. */
export const cent = (text) => (/^[0-9]{1,9}([.][0-9]{1,2})?$/.test(text) ? Math.round(Number(text) * 100) : NaN);

/** Check digits of a bank account: first four characters to the end, A = 10 to Z = 35, then divide by 97. The rest must be 1. */
export function ibanStimmt(iban) {
  if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$/.test(iban)) return false;
  const zahlen = [...(iban.slice(4) + iban.slice(0, 4))].map((zeichen) => parseInt(zeichen, 36)).join('');
  return [...zahlen].reduce((rest, ziffer) => (rest * 10 + Number(ziffer)) % 97, 0) === 1;
}

/** Checks one invoice. f: its fields, listen: { felder, lieferanten, bestellungen }, frueher: the results of the invoices before it. */
export function pruefen(f, listen, frueher = []) {
  const gruende = [], melde = (regel, de, en) => gruende.push({ regel, de, en });
  const fehlend = listen.felder.filter((zeile) => zeile.Pflicht === 'ja' && !f[zeile.Feld]).map((zeile) => zeile.Feld).join(', ');
  const lieferant = listen.lieferanten.find((zeile) => zeile['USt-IdNr'] === f['USt-IdNr']);
  const bestellung = listen.bestellungen.find((zeile) => zeile['Bestell-Nr'] === f['Bestell-Nr'] && zeile['USt-IdNr'] === f['USt-IdNr']);
  const gelesen = frueher.filter((r) => r.felder);
  const abgerechnet = gelesen.filter((r) => r.ok && r.felder['Bestell-Nr'] === f['Bestell-Nr']).reduce((summe, r) => summe + cent(r.felder.Netto), 0);

  if (fehlend) melde(1, `Pflichtangabe fehlt: ${fehlend}`, `Required detail missing: ${fehlend}`);
  if (f.Empfänger !== WIR) melde(2, 'Rechnung ist nicht an uns gerichtet', 'Invoice is not addressed to us');
  if (!lieferant) melde(3, 'Lieferant ist nicht bekannt', 'Supplier is not known');
  if (gelesen.some((r) => r.felder['USt-IdNr'] === f['USt-IdNr'] && r.felder['Rechnungs-Nr'] === f['Rechnungs-Nr'])) melde(4, 'Rechnungs-Nr gibt es schon', 'Invoice number already exists');
  if (cent(f.Netto) + cent(f.Steuer) !== cent(f.Brutto)) melde(5, 'Beträge stimmen nicht: Netto plus Steuer muss Brutto sein', 'Amounts are wrong: net plus tax must be the total');
  if (!ibanStimmt(f.IBAN)) melde(6, 'IBAN fehlt oder ist ungültig', 'IBAN is missing or invalid');
  if (lieferant && f.IBAN !== lieferant.IBAN) melde(7, 'IBAN ist anders als beim Lieferanten gespeichert', 'IBAN differs from the one stored for this supplier');
  if (!bestellung) melde(8, 'Keine passende Bestellung', 'No matching order');
  else if (cent(f.Netto) > cent(bestellung['Netto EUR']) - abgerechnet) melde(8, 'Betrag ist höher als die offene Bestellung', 'Amount is higher than the open order');
  if (cent(f.Brutto) > GRENZE * 100) melde(9, 'Über 1000 Euro: Freigabe nötig', 'Over 1,000 euros: approval needed');

  return { felder: f, ok: gruende.length === 0, gruende, kostenart: lieferant?.Kostenart ?? '', telefon: lieferant?.Telefon ?? '' };
}

/** The result for a file that cannot be opened. */
export const NICHT_LESBAR = { felder: null, ok: false, kostenart: '', telefon: '', gruende: [{ regel: 0, de: 'Datei ist nicht lesbar', en: 'File cannot be read' }] };
