"""The SQL answers must fit the robot's lists. The expected numbers are added up here without SQL."""
import sqlite3
import sys
import unittest
from collections import Counter
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))
import auswertung  # noqa: E402


class SqlAnswers(unittest.TestCase):
    def setUp(self):
        self.db = auswertung.load()
        self.good, self.open = auswertung.read(auswertung.DATA / "3_Ergebnis/Ergebnis.csv"), auswertung.read(auswertung.DATA / "2_Pruefen/Pruefliste.csv")
        self.answer = [rows for _, _, rows in auswertung.answers(self.db)]

    def test_counts_and_sums(self):
        self.assertEqual([row[1] for row in self.answer[0]], [len(self.good), len(self.open)])
        self.assertAlmostEqual(self.answer[0][0][2], float(sum(Decimal(row[7]) for row in self.good)))
        self.assertAlmostEqual(self.answer[0][1][2], float(sum(Decimal(row[3]) for row in self.open if row[3])))

    def test_every_euro_has_a_type_of_cost(self):
        self.assertAlmostEqual(sum(row[2] for row in self.answer[1]), float(sum(Decimal(row[5]) for row in self.good)))

    def test_suppliers_without_a_check_are_listed_too(self):
        wanted = Counter(row[2] for row in self.open)
        self.assertEqual(dict(self.answer[2]), {row[1]: wanted[row[1]] for row in auswertung.read(auswertung.DATA / "0_Listen/Lieferanten.csv")})

    def test_above_average(self):
        amounts = [Decimal(row[3]) for row in self.open if row[3]]
        mean = sum(amounts) / len(amounts)
        self.assertEqual([row[2] for row in self.answer[3]], [float(a) for a in sorted(amounts, reverse=True) if a > mean])

    def test_an_invoice_cannot_be_stored_twice(self):
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("INSERT INTO rechnungen (lieferant, rechnungs_nr) VALUES (?, ?)", (self.good[0][2], self.good[0][0]))


if __name__ == "__main__":
    unittest.main()
