"""Creates the fictional order forms. All names, numbers and companies are invented."""
from pathlib import Path
from openpyxl import Workbook

OUT = Path(__file__).parent / "uipath" / "Data" / "1_Eingang"
FIELDS = ["Formular-Nr", "Datum", "Name", "Abteilung", "E-Mail", "Artikel", "Menge", "Einzelpreis", "Bemerkung"]
FORMS = [
    ("01_ok_ethanol", ["BA-2026-001", "2026-11-02", "Mia Muster", "Labor A", "mia@beispiel-labor.example", "Ethanol 70 %, 1 l", 10, 8.5, ""]),
    ("02_ok_handschuhe", ["BA-2026-002", "2026-11-02", "Ben Beispiel", "Labor B", "ben@beispiel-labor.example", "Nitril-Handschuhe Gr. M", 20, 6.9, "bitte puderfrei"]),
    ("03_fehlende_email", ["BA-2026-003", "2026-11-03", "Lea Test", "Labor A", "", "Petrischalen 90 mm", 100, 0.35, ""]),
    ("04_menge_als_text", ["BA-2026-004", "2026-11-03", "Tom Probe", "Labor C", "tom@beispiel-labor.example", "Pipettenspitzen 200 µl", "zehn", 12.0, ""]),
    ("05_ueber_1000_euro", ["BA-2026-005", "2026-11-04", "Mia Muster", "Labor A", "mia@beispiel-labor.example", "Mini-Zentrifuge", 2, 640.0, "Ersatz für altes Gerät"]),
    ("06_doppelte_nummer", ["BA-2026-002", "2026-11-05", "Ben Beispiel", "Labor B", "ben@beispiel-labor.example", "Nitril-Handschuhe Gr. M", 20, 6.9, ""]),
    ("07_unklarer_artikel", ["BA-2026-007", "2026-11-05", "Eva Fiktiv", "Labor C", "eva@beispiel-labor.example", "Sonderteil XY", 1, 45.0, ""]),
    ("08_falsches_datum", ["BA-2026-008", "31.02.2026", "Lea Test", "Labor A", "lea@beispiel-labor.example", "Agarose, 100 g", 2, 89.0, ""]),
    ("09_ok_puffer", ["BA-2026-009", "2026-11-06", "Tom Probe", "Labor C", "tom@beispiel-labor.example", "PBS-Puffer 10x", 6, "14,20", ""]),
]

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for name, values in FORMS:
        book = Workbook()
        sheet = book.active
        sheet.title = "Formular"
        for row in zip(FIELDS, values):
            sheet.append(row)
        sheet.column_dimensions["A"].width = 18
        sheet.column_dimensions["B"].width = 36
        book.save(OUT / f"{name}.xlsx")
    (OUT / "10_kaputte_datei.xlsx").write_text("This is not an Excel file.", encoding="utf-8")
    print(f"{len(FORMS) + 1} forms written to {OUT}")
