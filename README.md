<a href="https://anas9-8.github.io/rechnungen/"><img src="docs/bild.jpg" width="100%" alt="A modern office in the evening: laptop, small robot, screen with nine rules, a green and an amber tray, telephone"></a>

<h1 align="center">Invoice intake with UiPath and n8n</h1>

<p align="center">A robot checks every incoming e-invoice with nine rules <b>before any money is paid</b>. Clear invoices go to accounting, doubtful ones to a person, with the reason.</p>

<p align="center"><a href="https://anas9-8.github.io/rechnungen/"><img src="docs/demo.svg" height="48" alt="Open the 3D demo"></a></p>

<p align="center"><code>UiPath</code> <code>n8n</code> <code>XRechnung 3.0</code> <code>BPMN 2.0</code> <code>SQL</code> <code>GitHub Actions</code></p>

> [!TIP]
> **One of the twelve sample invoices is forged.** The official checker accepts it, because the file is formally correct. The robot finds it, because it compares the bank account with the company's own supplier list. Can you find it first?

<table><tr><td width="33%" valign="top"><b>The problem</b><br><br>Since 2025 every company in Germany must be able to receive e-invoices from other companies. An e-invoice is an XML file. People still open it, compare it and type it into accounting.</td><td width="33%" valign="top"><b>The robot</b><br><br>reads 17 details from each file and asks nine questions: Is it for us? Do we know the company? Is this its account? Did we order this? Was it here before?</td><td width="33%" valign="top"><b>The result</b><br><br>Three lists: what can be booked, what a person has to look at and why, and an audit log. The robot never guesses and never pays.</td></tr></table>

## How it works

![BPMN plan of the project](docs/prozess.svg)

The same process is built twice, in **UiPath** and in **n8n**. Both read the same twelve files, and a test proves that they write the same lists. The plan is a real BPMN 2.0 file: [docs/prozess.bpmn](docs/prozess.bpmn). It opens, for example, at [bpmn.io](https://demo.bpmn.io/).

## Result with the twelve sample invoices

| Invoice | Official checker (KoSIT) | Robot |
|---|---|---|
| 01, 02, 06 | accepted | ✅ ready to book |
| 03 no delivery date | accepted, with a remark | 🟡 person: required detail missing |
| 04 same invoice again | accepted | 🟡 person: number exists, order is used up |
| 05 wrong total | **rejected** | 🟡 person: amounts are wrong |
| 07 **changed bank account** | accepted | 🔴 person: call the supplier, with the number from the own list |
| 08 more than ordered | accepted | 🟡 person: order does not cover the amount |
| 09 over 1,000 euros | accepted | 🟡 person: approval needed |
| 10 unknown supplier | accepted, with a warning | 🟡 person: supplier, account and order unknown |
| 11 for another company | accepted | 🟡 person: not addressed to us |
| 12 damaged file | **rejected** | 🟡 person: cannot be read |

The [official checker](https://github.com/itplr-kosit/validator) answers whether a file is a correct e-invoice. It cannot know whether the company owes the money. In a company both checks run, one after the other.

## What I learned

n8n first reported only eleven of twelve invoices, without any error. Its XML node leaves out a file that it cannot open. A test found this. Now every file gets a number before it is opened, and a missing number is reported as "cannot be read".

## Files and folders

```text
make_rechnungen.py        writes the twelve sample invoices and the lists
regeln.js                 the nine rules for n8n and the web page
uipath/                   project for UiPath Studio
  Main.xaml               goes through all files, writes the lists and the audit log
  Rechnung_Lesen.xaml     reads one XML file
  Rechnung_Pruefen.xaml   the nine rules
  Data/0_Listen/          fields, suppliers, orders
  Data/1_Eingang/         invoices that arrive
  Data/2_Pruefen/         for a person, with the reason
  Data/3_Ergebnis/        ready to book
n8n/                      the same process as an n8n workflow, and its lists
sql/fragen.sql            four questions to the lists
auswertung.py             runs them in SQLite
offizielle_pruefung.py    runs the official checker on the samples
tests/                    compares UiPath, n8n and the rules
```

## Run it

<details>
<summary><b>In the browser</b></summary>

Open the [demo](https://anas9-8.github.io/rechnungen/). It uses the same nine rules in JavaScript. You can change an invoice or open an XRechnung of your own. The file stays on your device.

</details>

<details>
<summary><b>With UiPath (Windows, free Community edition)</b></summary>

1. Clone this repository and open `uipath/project.json` in UiPath Studio.
2. Open `Main.xaml` and press **Run**.
3. Look at `uipath/Data/3_Ergebnis`, `2_Pruefen` and `Audit_Log.csv`.

</details>

<details>
<summary><b>With n8n (Node 24, no account needed)</b></summary>

```bash
npm install -g n8n@2.50.20
export RECHNUNGEN_ORDNER="$PWD" N8N_RESTRICT_FILE_ACCESS_TO="$PWD" N8N_BLOCK_ENV_ACCESS_IN_NODE=false
n8n import:workflow --input=n8n/rechnungseingang.json
n8n execute --id=rechnungseingang1
```

The lists are then in `n8n/ausgabe`. After a change in `regeln.js`, `node n8n/build.mjs` writes the workflow again.

</details>

<details>
<summary><b>Tests, SQL and the official checker</b></summary>

```bash
npm test                                   # 15 tests: rules, UiPath lists, n8n lists
python -m unittest discover tests          # 5 tests: SQL answers
python auswertung.py                       # answers four questions in SQL
python offizielle_pruefung.py              # needs Java 11, downloads the checker once
```

</details>

## Limits

- All companies, amounts, accounts and telephone numbers are invented. It was never used in a company.
- It remembers earlier invoices only during one run, and it leaves the files in the inbox, so the example can be run again.
- It reads the first line item and the first tax rate of an invoice.
- Rule 5 only adds up net and tax. Whether the tax fits the rate is checked by the official checker (its rule BR-CO-17).
- It writes a list. It does not book into accounting software.
- Since October 2025, banks in the euro area also compare the name with the account number of a transfer. The robot does not replace that.

Built with the help of AI tools. Simple explanation in German, with interview questions: [ERKLAERUNG.md](ERKLAERUNG.md).
