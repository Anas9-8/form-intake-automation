# Form intake automation with UiPath

A UiPath robot reads order forms from Excel, checks nine rules and writes the good ones into a result list. Everything unclear goes to a person, **with the reason**. Every step is logged.

[![The robot as a 3D machine: scanner, nine rule lamps and two trays](docs/bild.jpg)](https://anas9-8.github.io/formular/)

**[Try it in your browser](https://anas9-8.github.io/formular/)** (German and English, nothing to install)

![Flow from input to output](docs/ablauf.svg)

## The problem

Somebody opens every order form, checks it and types it into a list. That is slow, and mistakes such as a missing e-mail or a number used twice are found late. The robot does the checking. It never guesses: an unclear case always goes to a person.

## Result with the ten sample forms

| Forms | Decision |
|---|---|
| 3 | go into the result list |
| 7 | go to review: missing e-mail, quantity written as a word, over 1,000 euros, number used twice, unclear category, impossible date, damaged file |

## Questions to the results in SQL

`python auswertung.py` loads both lists into a small SQLite database and runs the queries in [`sql/fragen.sql`](sql/fragen.sql). It needs only Python.

| Question | Answer for the sample forms |
|---|---|
| How many went through, how many to a person? | 3 and 7 |
| How much money per category? | chemicals 170.20 euros, consumables 138.00 euros |
| Which orders are above average? | BA-2026-002, gloves, 138.00 euros |
| Why did a person have to decide? | seven different reasons, one form each |

## Run it

**In the browser:** open the [demo](https://anas9-8.github.io/formular/). It uses the same nine rules in JavaScript.

**As a UiPath robot:** you need Windows and UiPath Studio (the free Community edition is enough).

1. Clone this repository.
2. Open `uipath/project.json` in UiPath Studio.
3. Open `Main.xaml` and press **Run**.
4. Look at `uipath/Data/3_Ergebnis`, `2_Pruefen` and `Audit_Log.csv`.

`python make_forms.py` creates the sample forms again (needs `pip install openpyxl==3.1.5`). Tests: `npm test` and `python -m unittest discover tests`.

## What is inside

| File | Job |
|---|---|
| `uipath/Main.xaml` | goes through the folder, writes lists and log |
| `uipath/Formular_Pruefen.xaml` | reads one form and checks the nine rules |
| `make_forms.py` | creates the invented sample forms |
| `regeln.js` | the same nine rules for the browser version |
| `auswertung.py`, `sql/` | the SQL questions above |
| `tests/` | checks the browser rules against the robot's recorded result, and the SQL answers against the lists |

## Limitations

- Tested only with the ten invented forms, on one computer, started by hand. It is not in use anywhere.
- It reads Excel files with this layout, not scans or handwriting.
- The category comes from a short word list. Unknown articles go to a person.
- No AI step is included. Fixed rules were enough and are easier to check.

This project was built with the help of AI tools. Simple explanation in German: [ERKLAERUNG.md](ERKLAERUNG.md).
