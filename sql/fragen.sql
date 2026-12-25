-- Frage 1: Wie viele Rechnungen gingen durch, wie viele zum Menschen?
SELECT 'bereit zum Buchen' AS weg, COUNT(*) AS anzahl, ROUND(SUM(brutto_eur), 2) AS summe_eur FROM rechnungen
UNION ALL
SELECT 'zum Menschen', COUNT(*), ROUND(SUM(brutto_eur), 2) FROM pruefliste;

-- Frage 2: Wofür geben wir Geld aus?
SELECT kostenart, COUNT(*) AS anzahl, ROUND(SUM(netto_eur), 2) AS netto_eur
FROM rechnungen
GROUP BY kostenart
ORDER BY netto_eur DESC;

-- Frage 3: Bei welchem Lieferanten musste ein Mensch wie oft nachsehen?
SELECT l.name, COUNT(p.datei) AS nachgesehen
FROM lieferanten AS l
LEFT JOIN pruefliste AS p ON p.lieferant = l.name
GROUP BY l.name
ORDER BY nachgesehen DESC, l.name;

-- Frage 4: Welche Rechnungen über dem Durchschnitt warten noch?
SELECT rechnungs_nr, lieferant, brutto_eur, grund
FROM pruefliste
WHERE brutto_eur > (SELECT AVG(brutto_eur) FROM pruefliste)
ORDER BY brutto_eur DESC;
