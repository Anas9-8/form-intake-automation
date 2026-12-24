# Formular-Eingang mit UiPath: einfach erklärt

## Was macht das Projekt?

Bestellformulare kommen als Excel-Datei an. Ein Roboter liest sie und prüft neun Regeln. Gute Formulare kommen in eine Liste. Unklare Formulare bekommt ein Mensch, zusammen mit dem Grund.

## Schritt für Schritt

1. Der Roboter öffnet jede Datei im Ordner „1_Eingang“.
2. Er liest neun Felder, zum Beispiel Datum, E-Mail, Menge und Preis.
3. Er prüft neun Regeln. Beispiel: Ist die Formular-Nummer schon einmal da gewesen?
4. Ist alles gut, schreibt er das Formular in die Ergebnisliste.
5. Ist etwas unklar, kopiert er die Datei nach „2_Pruefen“ und schreibt den Grund dazu.
6. Jeder Schritt steht mit Datum im Audit-Log.

## Warum diese Werkzeuge?

- **UiPath:** Ein bekanntes Werkzeug für Automatisierung. Man sieht den Ablauf als Bild.
- **Feste Regeln statt KI:** Jeder kann nachlesen, warum ein Formular abgelehnt wurde.
- **CSV-Dateien:** Man kann sie überall öffnen. Der Roboter braucht keine Datenbank.
- **SQL für die Auswertung:** Ein kleines Programm lädt die Listen in eine Datenbank. Vier Abfragen zeigen zum Beispiel, warum ein Mensch entscheiden musste.
- **Mensch in der Mitte:** Der Roboter soll nicht raten. Bei Zweifel entscheidet ein Mensch.

## 10 Fragen im Vorstellungsgespräch

**1. Was ist RPA?**

Ein Programm macht wiederholte Büroarbeit, die sonst ein Mensch am Computer macht.

**2. Warum geht ein Fall an einen Menschen?**

Wenn eine Regel verletzt ist. Zum Beispiel kostet eine Bestellung über 1000 Euro. Dann braucht es eine Genehmigung.

**3. Was passiert mit einer kaputten Datei?**

Der Roboter stoppt nicht. Try Catch fängt den Fehler ab. Die Datei geht zur Prüfung.

**4. Wie erkennen Sie doppelte Formulare?**

Der Roboter merkt sich die Formular-Nummern. Kommt eine Nummer noch einmal, ist sie doppelt.

**5. Warum haben Sie keine KI benutzt?**

Die Regeln reichen aus. Sie sind schneller, kosten nichts und sind leicht zu prüfen.

**6. Wozu ist das Audit-Log gut?**

Man kann später sehen, was mit jedem Formular passiert ist und warum.

**7. Ist das Projekt im Einsatz?**

Nein. Es ist ein Beispiel mit zehn erfundenen Formularen.

**8. Wie haben Sie getestet?**

Zehn Formulare mit bekannten Fehlern. Drei sind gut, sieben müssen zur Prüfung. Die Browser-Version kommt zum gleichen Ergebnis.

**9. Was würden Sie für den echten Einsatz ändern?**

Einen Zeitplan, eine Nachricht an die prüfende Person, Zugriffsrechte und einen Test mit echten Formularen.

**10. Welchen Teil hat KI geschrieben?**

Der Ablauf entstand mit KI-Werkzeugen. Die Regeln sind klein und man kann jede einzeln zeigen.

## Vorführung in 2 Minuten

1. Seite öffnen und das Problem nennen: Formulare prüfen kostet Zeit.
2. Ein gutes Formular durch die Anlage schicken. Alle neun Lampen werden grün.
3. Das Formular über 1000 Euro schicken. Eine Lampe wird gelb, das Blatt geht zum Menschen.
4. „Alle zehn“ starten und danach selbst einen Fall freigeben.
5. UiPath Studio öffnen und Main.xaml zeigen: Es ist der gleiche Ablauf.
