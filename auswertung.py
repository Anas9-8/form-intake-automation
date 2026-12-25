"""Loads the robot's lists into a small SQLite database and answers the questions in sql/fragen.sql.

Run:  python auswertung.py      (Python only, nothing to install)
"""
import csv
import sqlite3
from pathlib import Path

HERE = Path(__file__).parent
DATA = HERE / "uipath" / "Data"


def read(path):
    """The rows of a list. An empty field becomes NULL, so an unreadable invoice does not count as 0 euros."""
    with open(path, encoding="utf-8-sig", newline="") as f:
        return [[value or None for value in row] for row in list(csv.reader(f, delimiter=";"))[1:]]


def load(database=":memory:"):
    db = sqlite3.connect(database)
    db.executescript("""
        CREATE TABLE lieferanten (ust_id TEXT PRIMARY KEY, name TEXT, iban TEXT, kostenart TEXT, telefon TEXT);
        CREATE TABLE rechnungen (rechnungs_nr TEXT, rechnungsdatum TEXT, lieferant TEXT, bestell_nr TEXT, kostenart TEXT,
                                 netto_eur REAL, steuer_eur REAL, brutto_eur REAL, iban TEXT, faellig TEXT,
                                 PRIMARY KEY (lieferant, rechnungs_nr));
        CREATE TABLE pruefliste (datei TEXT PRIMARY KEY, rechnungs_nr TEXT, lieferant TEXT, brutto_eur REAL, grund TEXT, telefon TEXT);
    """)
    for table, name in (("lieferanten", "0_Listen/Lieferanten.csv"), ("rechnungen", "3_Ergebnis/Ergebnis.csv"), ("pruefliste", "2_Pruefen/Pruefliste.csv")):
        rows = read(DATA / name)
        db.executemany(f"INSERT INTO {table} VALUES ({','.join('?' * len(rows[0]))})", rows)
    return db


def answers(db):
    """Returns (question, column names, rows) for every query in the file."""
    for block in (HERE / "sql" / "fragen.sql").read_text(encoding="utf-8").split(";"):
        if block.strip():
            cursor = db.execute(block)
            question = block.strip().splitlines()[0].removeprefix("-- ")
            yield question, [c[0] for c in cursor.description], cursor.fetchall()


if __name__ == "__main__":
    for question, columns, rows in answers(load()):
        print(f"\n{question}\n  " + " | ".join(columns))
        for row in rows:
            print("  " + " | ".join(str(value) for value in row))
