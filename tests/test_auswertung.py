"""The SQL answers must fit the robot's lists. The expected numbers are added up here without SQL."""
import csv
import sqlite3
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ROOT))
import auswertung  # noqa: E402


def rows(name):
    with open(ROOT / "uipath" / "Data" / name, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f, delimiter=";"))


class SqlAnswers(unittest.TestCase):
    def setUp(self):
        self.db = auswertung.load()
        self.good, self.unclear = rows("3_Ergebnis/Ergebnis.csv"), rows("2_Pruefen/Pruefliste.csv")
        self.answer = [r for _, _, r in auswertung.answers(self.db)]

    def test_counts(self):
        self.assertEqual(self.answer[0], [("angenommen", len(self.good)), ("zum Menschen", len(self.unclear))])

    def test_money(self):
        total = sum(float(r["Gesamt EUR"]) for r in self.good)
        self.assertAlmostEqual(sum(r[2] for r in self.answer[1]), total, places=2)

    def test_above_average(self):
        mean = sum(float(r["Gesamt EUR"]) for r in self.good) / len(self.good)
        self.assertEqual({r[0] for r in self.answer[2]}, {r["Formular-Nr"] for r in self.good if float(r["Gesamt EUR"]) > mean})

    def test_every_reason_is_counted(self):
        self.assertEqual(sum(r[1] for r in self.answer[3]), len(self.unclear))

    def test_same_number_twice_is_refused(self):
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("INSERT INTO bestellungen (formular_nr) VALUES ('BA-2026-001')")


if __name__ == "__main__":
    unittest.main()
