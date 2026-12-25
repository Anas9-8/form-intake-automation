# Rechnungseingang mit UiPath und n8n: einfach erklärt

## Was macht das Projekt?

Firmen bekommen Rechnungen als XML-Datei. Das nennt man E-Rechnung. Ein Roboter liest jede Rechnung und stellt neun Fragen, bevor Geld bezahlt wird. Gute Rechnungen kommen in die Liste für die Buchhaltung. Alles andere bekommt ein Mensch, zusammen mit dem Grund. Der gleiche Ablauf ist zweimal gebaut: in UiPath und in n8n.

## Schritt für Schritt

1. Der Roboter öffnet jede Datei im Ordner „1_Eingang“.
2. Er liest 17 Angaben. In der Liste „Felder.csv“ steht, wo jede Angabe in der Datei zu finden ist.
3. Er prüft neun Regeln. Beispiel: Gehört die IBAN wirklich zu diesem Lieferanten?
4. Ist alles gut, schreibt er eine Zeile in „3_Ergebnis/Ergebnis.csv“.
5. Ist etwas falsch, legt er die Datei in „2_Pruefen“ und schreibt den Grund in die Prüfliste.
6. Jede Entscheidung steht mit Uhrzeit im Audit-Log.
7. Ein Mensch schaut nur noch die unklaren Fälle an.

## Warum diese Werkzeuge?

- **UiPath:** arbeitet wie ein Mensch am Computer. Es kann auch alte Programme bedienen, die keine Schnittstelle haben. Viele Firmen in Deutschland suchen es.
- **n8n:** verbindet Dienste über Schnittstellen. Es läuft auf dem eigenen Rechner, ohne Konto.
- **XRechnung:** ist das deutsche Format für E-Rechnungen. Darum passt das Beispiel zu jeder Firma, nicht nur zu einer Branche.
- **Feste Regeln statt KI:** Jeder kann nachlesen, warum eine Rechnung liegen bleibt. Bei Geld ist das wichtig.
- **SQL:** Vier Abfragen zeigen zum Beispiel, wofür das Geld ausgegeben wird.
- **BPMN:** Der Plan zeigt den Ablauf so, wie Fachabteilung und Technik ihn beide lesen können.

## 10 Fragen im Vorstellungsgespräch

**1. Was ist RPA?**

Ein Programm macht wiederholte Büroarbeit, die sonst ein Mensch am Computer macht.

**2. Warum Rechnungen?**

Jede Firma bekommt sie. Seit 2025 muss jede Firma in Deutschland E-Rechnungen von anderen Firmen annehmen können. Ab 2027 und 2028 müssen die meisten Firmen sie auch schicken.

**3. Welche Rechnung ist gefälscht, und warum merkt es das offizielle Prüfprogramm nicht?**

Nummer 07. Die Datei ist richtig aufgebaut, nur die IBAN ist neu. Das offizielle Programm prüft den Aufbau. Es kennt unsere Lieferanten nicht. Mein Roboter vergleicht die IBAN mit der eigenen Liste.

**4. Was passiert dann?**

Der Roboter bezahlt nicht. Er gibt dem Menschen die Telefonnummer aus der eigenen Liste. Die Nummer auf der gefälschten Rechnung gehört vielleicht dem Betrüger.

**5. Warum zwei Werkzeuge?**

Firmen benutzen verschiedene. So sieht man, was das Werkzeug ist und was der Prozess ist. Ein Test zeigt, dass beide dieselben Listen schreiben.

**6. Wann nehmen Sie UiPath, wann n8n?**

UiPath, wenn ein Programm nur Fenster und Knöpfe hat. n8n, wenn es Schnittstellen gibt, zum Beispiel E-Mail oder Web-Dienste.

**7. Welchen Fehler haben Sie beim Testen gefunden?**

n8n hat eine kaputte Datei ohne Meldung weggelassen. Es waren nur elf statt zwölf Rechnungen. Jetzt bekommt jede Datei zuerst eine Nummer. Fehlt später eine Nummer, wird die Datei als „nicht lesbar“ gemeldet.

**8. Warum haben Sie keine KI benutzt?**

Die Rechnung ist schon Text für Computer. Feste Regeln reichen. Sie kosten nichts und sind leicht zu prüfen.

**9. Ist das Projekt im Einsatz?**

Nein. Es ist ein Beispiel mit zwölf erfundenen Rechnungen. Für den echten Einsatz fehlen zum Beispiel ein Zeitplan, Rechte, ein Gedächtnis über mehrere Läufe und die Verbindung zum Buchhaltungsprogramm.

**10. Welchen Teil hat KI geschrieben?**

Ein großer Teil des Codes entstand mit KI-Werkzeugen. Ich habe die Aufgabe festgelegt, und Tests prüfen das Ergebnis. Die Teile und ihre Grenzen kann ich erklären.

## Vorführung in 2 Minuten

1. Die Seite öffnen. Fragen: „Eine dieser zwölf Rechnungen ist gefälscht. Welche?“
2. Eine gute Rechnung anklicken: neun grüne Haken, grüner Korb.
3. Die gefälschte Rechnung anklicken (Muster Bürobedarf, 114,24 €): Regel „IBAN gehört zum Lieferanten“ wird rot. Das Telefon zeigt die richtige Nummer.
4. Unten eine Rechnung selbst ändern und den Roboter täuschen.
5. Den Vergleich zeigen: Zehn bestehen die offizielle Prüfung, nur drei sollte man sofort bezahlen.
6. UiPath Studio öffnen und Main.xaml zeigen: Es ist der gleiche Ablauf wie im Plan.
