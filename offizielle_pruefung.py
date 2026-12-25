"""Runs the official German checker for e-invoices (KoSIT) on the sample invoices and compares the answer with docs/offizielle_pruefung.csv.

Run:  python offizielle_pruefung.py            needs Java 11 or newer; downloads the checker once (11 MB)
      python offizielle_pruefung.py --write    stores the answer as the new docs/offizielle_pruefung.csv
"""
import csv
import hashlib
import io
import os
import subprocess
import sys
import urllib.request
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

HERE = Path(__file__).parent
TOOL, REPORTS, LIST = HERE / ".kosit", HERE / ".kosit" / "berichte", HERE / "docs" / "offizielle_pruefung.csv"
GITHUB = "https://github.com/itplr-kosit"
JAR = (f"{GITHUB}/validator/releases/download/v1.6.3/validator-1.6.3-standalone.jar", "799e64befca97d4080e03608c80b85dd5a5ecc5f4ae4f35d1116ec2855b9a7c9")
RULES = (f"{GITHUB}/validator-configuration-xrechnung/releases/download/v2026-08-31/xrechnung-3.0.2-validator-configuration-2026-08-31.zip", "2530cd107c414511c5d0462ec10f886910395abfca820db82e83d70bf01221a8")
REPORT = "{http://www.xoev.de/de/validator/varl/1}"


def download(url, checksum):
    """Downloads a file. It is only used when it is exactly the file that was checked before."""
    with urllib.request.urlopen(url, timeout=60) as answer:
        content = answer.read()
    if hashlib.sha256(content).hexdigest() != checksum:
        sys.exit(f"Unexpected content: {url}")
    return content


def prepare():
    if not (TOOL / "validator.jar").exists():
        TOOL.mkdir(exist_ok=True)
        zipfile.ZipFile(io.BytesIO(download(*RULES))).extractall(TOOL / "regeln")
        (TOOL / "validator.jar").write_bytes(download(*JAR))


def check():
    """One row for each invoice: file, answer, codes of the messages."""
    files = sorted((HERE / "uipath" / "Data" / "1_Eingang").glob("*.xml"))
    REPORTS.mkdir(exist_ok=True)
    command = [os.environ.get("JAVA", "java"), "-jar", "validator.jar", "-s", "regeln/scenarios.xml", "-r", "regeln", "-o", REPORTS.name, *files]
    subprocess.run(command, cwd=TOOL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)      # its exit code counts the rejected files
    rows = []
    for file in files:
        report = ET.parse(REPORTS / f"{file.stem}-report.xml")
        accepted = report.find(f".//{REPORT}accept") is not None
        rows.append([file.name, "angenommen" if accepted else "abgelehnt", " ".join(sorted({m.get("code") for m in report.iter(f"{REPORT}message")}))])
    return rows


if __name__ == "__main__":
    prepare()
    text = io.StringIO()
    csv.writer(text, delimiter=";", lineterminator="\r\n").writerows([["Datei", "Offizielles Prüfprogramm", "Meldung"], *check()])
    if "--write" in sys.argv:
        LIST.write_text(text.getvalue(), encoding="utf-8-sig", newline="")
    print(text.getvalue())
    sys.exit(LIST.read_text(encoding="utf-8-sig").splitlines() != text.getvalue().splitlines())
