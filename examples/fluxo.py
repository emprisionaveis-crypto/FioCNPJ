"""Exercita o cadastro local e imprime as leituras de cada etapa para o FioCNPJ."""

import argparse
from contextlib import closing
import csv
from io import StringIO
import json
from pathlib import Path
import sqlite3
from xml.etree import ElementTree as ET


def run(initial, broken=False):
    steps = []

    def record(name, rows):
        steps.append({"name": name, "rows": rows})
        return rows

    with closing(sqlite3.connect(":memory:")) as db:

        def read():
            return [
                dict(id=k, cnpj=v)
                for k, v in db.execute("SELECT id, cnpj FROM empresa ORDER BY id")
            ]

        db.execute("CREATE TABLE empresa(id TEXT PRIMARY KEY, cnpj TEXT NOT NULL)")
        for row in initial:
            raw = row["cnpj"].translate(str.maketrans("", "", "./-"))
            db.execute("INSERT INTO empresa VALUES(?, ?)", (row["id"], raw))
        for row in record("Inclusão no SQLite", read()):
            value = row["cnpj"]
            if broken:
                value = "".join(c for c in value if c in "0123456789")
            db.execute("UPDATE empresa SET cnpj=? WHERE id=?", (value, row["id"]))
        db.commit()
        updated = record("Edição no SQLite", read())

    buf = StringIO(newline="")
    writer = csv.DictWriter(buf, fieldnames=["id", "cnpj"], delimiter=";")
    writer.writeheader()
    writer.writerows(updated)
    buf.seek(0)
    rows = record("CSV", list(csv.DictReader(buf, delimiter=";")))
    root = ET.Element("empresas")
    for row in rows:
        ET.SubElement(root, "empresa", row)
    restored = ET.fromstring(ET.tostring(root))
    record("XML", [dict(x.attrib) for x in restored])
    return {"initial": initial, "steps": steps}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--falha", action="store_true", help="Reproduz um filtro que descarta letras ao editar."
    )
    args = parser.parse_args()
    data = json.loads(Path(__file__).with_name("casos.json").read_text(encoding="utf-8"))
    print(json.dumps(run(data, args.falha), ensure_ascii=True))
