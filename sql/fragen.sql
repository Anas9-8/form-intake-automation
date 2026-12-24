-- Frage 1: Wie viele Formulare gingen durch, wie viele zum Menschen?
SELECT 'angenommen' AS weg, COUNT(*) AS anzahl FROM bestellungen
UNION ALL
SELECT 'zum Menschen', COUNT(*) FROM pruefliste;

-- Frage 2: Wie viel Geld pro Kategorie?
SELECT kategorie, COUNT(*) AS anzahl, ROUND(SUM(gesamt_eur), 2) AS summe_eur
FROM bestellungen
GROUP BY kategorie
ORDER BY summe_eur DESC;

-- Frage 3: Welche Bestellungen liegen über dem Durchschnitt?
SELECT formular_nr, artikel, gesamt_eur
FROM bestellungen
WHERE gesamt_eur > (SELECT AVG(gesamt_eur) FROM bestellungen)
ORDER BY gesamt_eur DESC;

-- Frage 4: Warum musste ein Mensch entscheiden?
SELECT grund, COUNT(*) AS anzahl
FROM pruefliste
GROUP BY grund
ORDER BY anzahl DESC, grund;
