"""Writes the twelve sample invoices and the lists of suppliers and orders for the robot.

Run:  python make_rechnungen.py      (Python only, nothing to install)

All companies, people and numbers are invented. The bank code 00000000 does not exist, the VAT
numbers have a wrong check digit, and the telephone numbers are reserved for films by the
Bundesnetzagentur ("Drama Numbers"). So nothing here belongs to anybody.
The files are real XRechnung files (version 3.0, UBL): the official German checker reads them.
"""
import csv
from decimal import ROUND_HALF_UP, Decimal
from pathlib import Path
from xml.sax.saxutils import escape

DATA = Path(__file__).parent / "uipath" / "Data"
WIR = "Beispiel Handel GmbH"                                    # the invented company that receives the invoices

# VAT number: name, street, bank account, type of cost, telephone
LIEFERANTEN = {
    "DE123456709": ("Muster Bürobedarf GmbH", "Papierweg 4", "DE72000000000000001001", "Büro", "069 90009 101"),
    "DE223344507": ("Beispiel Druck KG", "Druckgasse 12", "DE11000000000000002002", "Werbung", "069 90009 202"),
    "DE334455600": ("Probe IT-Service GmbH", "Kabelstraße 7", "DE47000000000000003003", "IT", "069 90009 303"),
    "DE445566700": ("Test Gebäudereinigung GmbH", "Besenweg 3", "DE83000000000000004004", "Gebäude", "069 90009 404"),
}
# order number: supplier, agreed amount without tax
BESTELLUNGEN = {
    "B-2026-041": ("DE123456709", "180.00"),
    "B-2026-042": ("DE223344507", "120.00"),
    "B-2026-043": ("DE445566700", "240.00"),
    "B-2026-044": ("DE334455600", "300.00"),
    "B-2026-045": ("DE123456709", "96.00"),
    "B-2026-046": ("DE223344507", "250.00"),
    "B-2026-047": ("DE334455600", "1280.00"),
}
PAPIER, DRUCK, IT, REINIGUNG = LIEFERANTEN
# file, supplier, invoice number, date, delivery date, order, goods, quantity, unit (C62 = piece, HUR = hour), price
RECHNUNGEN = [
    ("01_buerobedarf", PAPIER, "RE-1001", "2026-12-01", "2026-11-28", "B-2026-041", "Kopierpapier A4", 40, "C62", "4.50"),
    ("02_druckerei", DRUCK, "D-318", "2026-12-02", "2026-12-01", "B-2026-042", "Flyer A5", 2000, "C62", "0.06"),
    ("03_ohne_lieferdatum", REINIGUNG, "TG-77", "2026-12-03", "", "B-2026-043", "Büroreinigung", 8, "HUR", "30.00"),
    ("04_doppelt", PAPIER, "RE-1001", "2026-12-04", "2026-11-28", "B-2026-041", "Kopierpapier A4", 40, "C62", "4.50"),
    ("05_summe_falsch", REINIGUNG, "TG-78", "2026-12-04", "2026-12-02", "B-2026-043", "Büroreinigung", 8, "HUR", "30.00"),
    ("06_it_service", IT, "IT-5520", "2026-12-05", "2026-12-04", "B-2026-044", "Wartung der Drucker", 4, "HUR", "75.00"),
    ("07_neue_iban", PAPIER, "RE-1019", "2026-12-08", "2026-12-07", "B-2026-045", "Ordner A4", 32, "C62", "3.00"),
    ("08_mehr_als_bestellt", DRUCK, "D-325", "2026-12-08", "2026-12-07", "B-2026-046", "Plakate A2", 100, "C62", "5.00"),
    ("09_ueber_1000_euro", IT, "IT-5533", "2026-12-09", "2026-12-08", "B-2026-047", "Notebook", 2, "C62", "640.00"),
    ("10_unbekannter_lieferant", "DE998877607", "2026-9", "2026-12-10", "2026-12-10", "", "Eintrag im Firmenverzeichnis", 1, "C62", "398.00"),
    ("11_falscher_empfaenger", DRUCK, "D-330", "2026-12-10", "2026-12-09", "A-77", "Flyer A5", 1000, "C62", "0.06"),
]
UNBEKANNT = ("Fantasie Verlag UG", "Luftschloss 1", "DE15000000000000009999", "", "030 23125 909")   # right would be DE14: the check digits are wrong
# the forged invoice: a valid account and a telephone number, but both belong to the forger and not to the supplier
FALSCHE_IBAN, FALSCHES_TELEFON = "DE22000000000000005005", "030 23125 666"


def money(value):
    return str(Decimal(value).quantize(Decimal("0.01"), ROUND_HALF_UP))


def party(kind, name, street, vat, mail, phone=""):
    contact = f"""
      <cac:Contact>
        <cbc:Name>Mia Muster</cbc:Name>
        <cbc:Telephone>{phone}</cbc:Telephone>
        <cbc:ElectronicMail>{mail}</cbc:ElectronicMail>
      </cac:Contact>""" if kind == "Supplier" else ""
    tax = f"""
      <cac:PartyTaxScheme>
        <cbc:CompanyID>{vat}</cbc:CompanyID>
        <cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>
      </cac:PartyTaxScheme>""" if vat else ""
    return f"""
  <cac:Accounting{kind}Party>
    <cac:Party>
      <cbc:EndpointID schemeID="EM">{mail}</cbc:EndpointID>
      <cac:PostalAddress>
        <cbc:StreetName>{street}</cbc:StreetName>
        <cbc:CityName>Musterstadt</cbc:CityName>
        <cbc:PostalZone>12345</cbc:PostalZone>
        <cac:Country><cbc:IdentificationCode>DE</cbc:IdentificationCode></cac:Country>
      </cac:PostalAddress>{tax}
      <cac:PartyLegalEntity>
        <cbc:RegistrationName>{escape(name)}</cbc:RegistrationName>
      </cac:PartyLegalEntity>{contact}
    </cac:Party>
  </cac:Accounting{kind}Party>"""


def invoice(file, vat, number, date, delivered, order, goods, quantity, unit, price):
    name, street, iban, _, phone = LIEFERANTEN.get(vat, UNBEKANNT)
    net = Decimal(price) * quantity
    tax = Decimal(money(net * Decimal("0.19")))
    gross = net + tax
    # the mistakes that the robot has to find
    if file == "05_summe_falsch":
        gross += 10
    if file == "07_neue_iban":
        iban, phone = FALSCHE_IBAN, FALSCHES_TELEFON
    buyer = "Andere Firma AG" if file == "11_falscher_empfaenger" else WIR
    delivery = f"\n  <cac:Delivery><cbc:ActualDeliveryDate>{delivered}</cbc:ActualDeliveryDate></cac:Delivery>" if delivered else ""
    reference = f"\n  <cac:OrderReference><cbc:ID>{order}</cbc:ID></cac:OrderReference>" if order else ""
    category = "<cbc:ID>S</cbc:ID><cbc:Percent>19</cbc:Percent><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>"
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<!-- Erfundene Beispielrechnung, invented sample invoice -->
<ubl:Invoice xmlns:ubl="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
  xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
  xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:CustomizationID>urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0</cbc:CustomizationID>
  <cbc:ProfileID>urn:fdc:peppol.eu:2017:poacc:billing:01:1.0</cbc:ProfileID>
  <cbc:ID>{number}</cbc:ID>
  <cbc:IssueDate>{date}</cbc:IssueDate>
  <cbc:DueDate>2026-12-31</cbc:DueDate>
  <cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>
  <cbc:DocumentCurrencyCode>EUR</cbc:DocumentCurrencyCode>
  <cbc:BuyerReference>Einkauf</cbc:BuyerReference>{reference}{party("Supplier", name, street, vat, "rechnung@lieferant.example", phone)}{party("Customer", buyer, "Musterstraße 1", "", "eingang@beispiel-handel.example")}{delivery}
  <cac:PaymentMeans>
    <cbc:PaymentMeansCode>58</cbc:PaymentMeansCode>
    <cac:PayeeFinancialAccount><cbc:ID>{iban}</cbc:ID></cac:PayeeFinancialAccount>
  </cac:PaymentMeans>
  <cac:TaxTotal>
    <cbc:TaxAmount currencyID="EUR">{money(tax)}</cbc:TaxAmount>
    <cac:TaxSubtotal>
      <cbc:TaxableAmount currencyID="EUR">{money(net)}</cbc:TaxableAmount>
      <cbc:TaxAmount currencyID="EUR">{money(tax)}</cbc:TaxAmount>
      <cac:TaxCategory>{category}</cac:TaxCategory>
    </cac:TaxSubtotal>
  </cac:TaxTotal>
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="EUR">{money(net)}</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="EUR">{money(net)}</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="EUR">{money(gross)}</cbc:TaxInclusiveAmount>
    <cbc:PayableAmount currencyID="EUR">{money(gross)}</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>
  <cac:InvoiceLine>
    <cbc:ID>1</cbc:ID>
    <cbc:InvoicedQuantity unitCode="{unit}">{quantity}</cbc:InvoicedQuantity>
    <cbc:LineExtensionAmount currencyID="EUR">{money(net)}</cbc:LineExtensionAmount>
    <cac:Item>
      <cbc:Name>{escape(goods)}</cbc:Name>
      <cac:ClassifiedTaxCategory>{category}</cac:ClassifiedTaxCategory>
    </cac:Item>
    <cac:Price><cbc:PriceAmount currencyID="EUR">{price}</cbc:PriceAmount></cac:Price>
  </cac:InvoiceLine>
</ubl:Invoice>
"""


def write_list(name, header, rows):
    with open(DATA / name, "w", encoding="utf-8-sig", newline="") as f:
        csv.writer(f, delimiter=";", lineterminator="\r\n").writerows([header, *rows])


def main():
    inbox = DATA / "1_Eingang"
    inbox.mkdir(parents=True, exist_ok=True)
    for row in RECHNUNGEN:
        (inbox / f"{row[0]}.xml").write_text(invoice(*row), encoding="utf-8", newline="\n")
    # the twelfth file breaks off in the middle, as after a failed download
    broken = invoice("12_beschaedigt", PAPIER, "RE-1020", "2026-12-11", "2026-12-10", "B-2026-041", "Kopierpapier A4", 10, "C62", "4.50")
    (inbox / "12_beschaedigt.xml").write_text(broken[:1900], encoding="utf-8", newline="\n")
    write_list("0_Listen/Lieferanten.csv", ["USt-IdNr", "Name", "IBAN", "Kostenart", "Telefon"], [[vat, name, iban, cost, phone] for vat, (name, _, iban, cost, phone) in LIEFERANTEN.items()])
    write_list("0_Listen/Bestellungen.csv", ["Bestell-Nr", "USt-IdNr", "Netto EUR"], [[number, *rest] for number, rest in BESTELLUNGEN.items()])


if __name__ == "__main__":
    main()
