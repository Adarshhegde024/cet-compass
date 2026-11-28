"""
Parse KEA "UGCET ALLOTMENT CUT-OFF RANKS FOR Engineering" PDFs using table cell positions.

Per page: college headings ("College: E001 <name + address>") and tables, in vertical order.
A table that starts with a "Course Name" header row begins a college's course list; a table
without one continues the previous college's list from the last page.

Usage: python3 -I parse_kea.py R1=<pdf> R2=<pdf> ...  -> JSON on stdout
"""

import json
import re
import sys

import pdfplumber

RANK = re.compile(r"^\d+(?:\.\d+)?$")


def clean(cell):
    return re.sub(r"\s+", " ", (cell or "").replace("\n", " ")).strip()


def parse_pdf(path):
    colleges = {}   # code -> heading text
    rows = []       # {college_code, branch_name, values{cat: str}}
    problems = []
    current_code, current_cats = None, None

    with pdfplumber.open(path) as pdf:
        for pno, page in enumerate(pdf.pages, start=1):
            events = []
            for line in page.extract_text_lines():
                m = re.match(r"College:\s*(E\d{3})\s+(.*)", line["text"].strip())
                if m:
                    events.append((line["top"], "college", (m.group(1), clean(m.group(2)))))
            for t in page.find_tables():
                events.append((t.bbox[1], "table", t.extract()))
            events.sort(key=lambda e: e[0])

            for _, kind, data in events:
                if kind == "college":
                    current_code, heading = data
                    colleges[current_code] = heading
                    current_cats = None
                    continue
                table = data
                if not table:
                    continue
                if clean(table[0][0]).lower() == "course name":
                    current_cats = [clean(c) for c in table[0][1:]]
                    table = table[1:]
                if current_code is None or current_cats is None:
                    problems.append(f"p{pno}: table without college/header")
                    continue
                for raw in table:
                    cells = [clean(c) for c in raw]
                    # Long decimals wrap inside the cell ("34096.87 5" = 34096.875).
                    name, vals = cells[0], [v.replace(" ", "") for v in cells[1:]]
                    if not name and not any(vals):
                        continue
                    if len(vals) != len(current_cats):
                        problems.append(f"p{pno} {current_code} '{name}': {len(vals)} values for {len(current_cats)} columns")
                        continue
                    bad = [v for v in vals if v not in ("--", "") and not RANK.match(v.rstrip("."))]
                    if bad or not name:
                        problems.append(f"p{pno} {current_code} '{name}': bad values {bad[:3]}")
                        continue
                    rows.append({
                        "college_code": current_code,
                        "branch_name": name,
                        "values": {c: v.rstrip(".") for c, v in zip(current_cats, vals) if v not in ("--", "")},
                    })
    return colleges, rows, problems


def main():
    out = {"rounds": {}, "problems": []}
    for arg in sys.argv[1:]:
        rnd, path = arg.split("=", 1)
        colleges, rows, problems = parse_pdf(path)
        out["rounds"][rnd] = {"colleges": colleges, "rows": rows}
        out["problems"] += [f"{rnd}: {p}" for p in problems]
    json.dump(out, sys.stdout)


if __name__ == "__main__":
    main()
