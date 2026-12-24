"""Loads the robot's two result lists into a small SQLite database and answers the questions in sql/fragen.sql.

Run:  python auswertung.py      (Python only, nothing to install)
"""
import csv
import sqlite3
from pathlib import Path

HERE = Path(__file__).parent
DATA = HERE / "uipath" / "Data"


def read(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.reader(f, delimiter=";"))[1:]      # without the header line


def load(database=":memory:"):
    db = sqlite3.connect(database)
    db.executescript("""
        CREATE TABLE bestellungen (formular_nr TEXT PRIMARY KEY, datum TEXT, name TEXT, abteilung TEXT,
                                   artikel TEXT, menge INTEGER, gesamt_eur REAL, kategorie TEXT);
        CREATE TABLE pruefliste (datei TEXT PRIMARY KEY, formular_nr TEXT, grund TEXT);
    """)
    db.executemany("INSERT INTO bestellungen VALUES (?,?,?,?,?,?,?,?)", read(DATA / "3_Ergebnis" / "Ergebnis.csv"))
    db.executemany("INSERT INTO pruefliste VALUES (?,?,?)", read(DATA / "2_Pruefen" / "Pruefliste.csv"))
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
            print("  " + " | ".join(str(v) for v in row))
