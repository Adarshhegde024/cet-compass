"""
Turn parsed KEA cutoff JSON into clean colleges + cutoffs:
  - repair course names that KEA wrapped mid-word ("D ATA" -> "DATA")
  - drop the "B TECH IN" degree prefix and title-case names
  - give each distinct course a short code (e.g. CSE, ECE, AIML)
  - split college headings into name + address, derive city and type
  - keep the 24 KCET reservation categories; floor tie-break decimals (exact for integer ranks)
Usage: python3 -I normalize.py parsed.json out_dir
"""

import collections
import csv
import json
import math
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from overrides import NAMES  # noqa: E402

CATS = ["1G", "1K", "1R", "2AG", "2AK", "2AR", "2BG", "2BK", "2BR", "3AG", "3AK", "3AR",
        "3BG", "3BK", "3BR", "GM", "GMK", "GMR", "SCG", "SCK", "SCR", "STG", "STK", "STR"]
# Words that are always correct even if rare in this data.
EXTRA_WORDS = {"BIG", "BLOCK", "CHAIN", "SOFTWARE", "INDUSTRIAL", "EXCLUSIVELY", "DATA", "ARTIFICIAL",
               "ARTIFICAL", "COMMUNICATION", "TELECOMMUNICATION", "ENVIRONMENTAL", "INSTRUMENTATION",
               "MANUFACTURING", "PHARMACEUTICAL", "INTERNET", "CYBER", "SECURITY", "DEVOPS", "BIOTECHNOLOGY"}
SMALL = {"and", "of", "in", "with", "for", "&"}
KEEP_UPPER = {"AI", "ML", "VLSI", "AR", "VR", "AIML", "IT", "II", "MGMT"}


def tokens(name):
    return re.findall(r"[A-Za-z]+|[0-9]+|[^A-Za-z0-9\s]", name)


def build_vocab(names_count):
    freq = collections.Counter()
    for n, c in names_count.items():
        for t in tokens(n.upper()):
            if t.isalpha():
                freq[t] += c
    valid = {w for w, c in freq.items() if c >= 6 and len(w) > 1} | EXTRA_WORDS | {"IN", "OF", "IT", "AI", "ML", "AR", "VR", "B"}
    return valid


def repair(name, valid):
    toks = tokens(name.upper())
    out = []
    i = 0
    while i < len(toks):
        t = toks[i]
        if t.isalpha():
            # Greedily merge following alpha fragments while the merge forms a valid word
            # and at least one piece isn't a valid word on its own.
            j = i + 1
            merged = t
            while j < len(toks) and toks[j].isalpha():
                cand = merged + toks[j]
                if cand in valid and (merged not in valid or toks[j] not in valid):
                    merged = cand
                    j += 1
                else:
                    break
            out.append(merged)
            i = j
        else:
            out.append(t)
            i += 1
    text = " ".join(out)
    text = re.sub(r"\s*([()&/])\s*", r" \1 ", text)
    text = re.sub(r"\(\s+", "(", text)
    text = re.sub(r"\s+\)", ")", text)
    text = re.sub(r"\s+/\s+", "/", text)
    text = re.sub(r"\s+-\s*", "-", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def strip_degree(name):
    return re.sub(r"^(B\s*\.?\s*TECH\s*(\(HONS\))?\s+IN|BTECH\s+IN|B\s+TECH\s+IN)\s+", "", name, flags=re.I).strip()


FIXES = {"ARTIFICAL": "ARTIFICIAL", "SICENCE": "SCIENCE", "MATHAMATICS": "MATHEMATICS", "VIRUTAL": "VIRTUAL",
         "INTEGTATED": "INTEGRATED", "ENGG": "ENGINEERING", "AERO SPACE": "AEROSPACE", "BIO- TECHNOLOGY": "BIOTECHNOLOGY",
         "BIO-TECHNOLOGY": "BIOTECHNOLOGY", "BIO- ENGINEERING": "BIOENGINEERING", "DATA SCIENCES": "DATA SCIENCE",
         "MGMT": "MANAGEMENT", "INSTRUMENTATI ON": "INSTRUMENTATION", "TELECOMMUNIC ATION": "TELECOMMUNICATION",
         "TELECOMMUNICAT ION": "TELECOMMUNICATION", "CLOU D": "CLOUD", "D EV OPS": "DEVOPS", "DEV OPS": "DEVOPS",
         "B . PLAN": "B.PLAN", "AGRICULTURE ENGINEERING": "AGRICULTURAL ENGINEERING", "&": "AND",
         "INFORMATION SCIENCE ENGINEERING": "INFORMATION SCIENCE AND ENGINEERING", "ROBOTIC ENGINEERING": "ROBOTICS ENGINEERING",
         "AIML": "ARTIFICIAL INTELLIGENCE AND MACHINE LEARNING", "AI AND ML": "ARTIFICIAL INTELLIGENCE AND MACHINE LEARNING",
         "AI ML": "ARTIFICIAL INTELLIGENCE AND MACHINE LEARNING", "(IOT)": "(INTERNET OF THINGS)",
         "AR/VR": "AR/VR"}


def apply_fixes(name):
    name = re.sub(r"\s*&\s*", " AND ", name)
    for a, b in FIXES.items():
        if a == "&":
            continue
        name = re.sub(rf"(?<![A-Z]){re.escape(a)}(?![A-Z])", b, name)
    return re.sub(r"\s+", " ", name).strip()


def title(name):
    words = name.split(" ")
    out = []
    for i, w in enumerate(words):
        core = re.sub(r"[^A-Za-z]", "", w).upper()
        if core == "IOT":
            out.append(w.upper().replace("IOT", "IoT"))
        elif core in KEEP_UPPER or (len(core) <= 3 and core in {"AI", "ML", "AR", "VR", "IT"}):
            out.append(w.upper())
        elif w.lower() in SMALL and i > 0:
            out.append(w.lower())
        else:
            out.append(re.sub(r"[A-Za-z]+", lambda m: m.group(0).capitalize(), w.lower()))
    s = " ".join(out)
    s = re.sub(r"\(\s*", "(", s)
    s = s.replace("Ai&Ml", "AI & ML").replace("AI &ML", "AI & ML").replace("(Hons)", "(Hons)")
    return s


STOP = {"AND", "&", "IN", "OF", "WITH", "FOR", "THE", "INCLUDING"}

CODE_MAP = {
    "COMPUTER SCIENCE AND ENGINEERING": "CSE",
    "ELECTRONICS AND COMMUNICATION ENGINEERING": "ECE",
    "ELECTRICAL AND ELECTRONICS ENGINEERING": "EEE",
    "MECHANICAL ENGINEERING": "ME",
    "CIVIL ENGINEERING": "CV",
    "INFORMATION SCIENCE AND ENGINEERING": "ISE",
    "INFORMATION SCIENCE": "IS",
    "INFORMATION TECHNOLOGY": "IT",
    "ARTIFICIAL INTELLIGENCE AND MACHINE LEARNING": "AIML",
    "ARTIFICIAL INTELLIGENCE AND DATA SCIENCE": "AIDS",
    "ARTIFICIAL INTELLIGENCE": "AI",
    "COMPUTER SCIENCE AND DESIGN": "CSD",
    "COMPUTER SCIENCE AND BUSINESS SYSTEMS": "CSBS",
    "COMPUTER SCIENCE": "CS",
    "COMPUTER ENGINEERING": "CE",
    "CYBER SECURITY": "CY",
    "DATA SCIENCE": "DS",
    "CHEMICAL ENGINEERING": "CH",
    "BIOTECHNOLOGY": "BT",
    "BIO-MEDICAL ENGINEERING": "BM",
    "AERONAUTICAL ENGINEERING": "AE",
    "AEROSPACE ENGINEERING": "AS",
    "AUTOMOBILE ENGINEERING": "AU",
    "AUTOMOTIVE ENGINEERING": "AT",
    "AGRICULTURAL ENGINEERING": "AG",
    "MECHATRONICS": "MT",
    "MECHATRONICS ENGINEERING": "MTE",
    "MARINE ENGINEERING": "MR",
    "MINING ENGINEERING": "MN",
    "ELECTRONICS AND INSTRUMENTATION ENGINEERING": "EIE",
    "ELECTRONICS AND TELECOMMUNICATION ENGINEERING": "ETE",
    "ELECTRONICS AND COMPUTER ENGINEERING": "ECM",
    "ELECTRICAL AND COMPUTER ENGINEERING": "ELC",
    "ELECTRONICS ENGINEERING": "EL",
    "MEDICAL ELECTRONICS ENGINEERING": "MD",
    "ROBOTICS AND AUTOMATION": "RA",
    "AUTOMATION AND ROBOTICS": "AR",
    "ROBOTICS AND ARTIFICIAL INTELLIGENCE": "RAI",
    "ROBOTICS ENGINEERING": "RO",
    "INDUSTRIAL ENGINEERING AND MANAGEMENT": "IEM",
    "INDUSTRIAL AND PRODUCTION ENGINEERING": "IPE",
    "PRODUCTION ENGINEERING": "PE",
    "TEXTILES TECHNOLOGY": "TX",
    "SILK TECHNOLOGY": "SK",
    "CIVIL ENGINEERING (KANNADA MEDIUM)": "CV-KN",
    "MECHANICAL ENGINEERING (KANNADA MEDIUM)": "ME-KN",
    "PETROLEUM ENGINEERING": "PT",
    "PHARMACEUTICAL ENGINEERING": "PH",
    "ENERGY ENGINEERING": "EN",
    "ENVIRONMENTAL ENGINEERING": "EV",
}
SUB_MAP = {"DATA SCIENCE": "DS", "CYBER SECURITY": "CY", "ARTIFICIAL INTELLIGENCE AND MACHINE LEARNING": "AIML",
           "ARTIFICIAL INTELLIGENCE AND DATA SCIENCE": "AIDS", "ARTIFICIAL INTELLIGENCE": "AI", "IOT": "IOT",
           "INTERNET OF THINGS": "IOT", "BLOCK CHAIN": "BC", "CLOUD COMPUTING": "CC", "DEVOPS": "DO", "ROBOTICS": "RB",
           "DATA ANALYTICS": "DA", "BUSINESS SYSTEMS": "BS", "BIG DATA": "BD", "FULL STACK DEVELOPMENT": "FS",
           "VLSI DESIGN AND TECHNOLOGY": "VLSI", "INFORMATION SECURITY": "ISEC"}


def make_code(name):
    up = name.upper().strip()
    if up in CODE_MAP:
        return CODE_MAP[up]
    base, _, paren = up.partition("(")
    base, paren = base.strip(), paren.rstrip(")").strip()
    if base in CODE_MAP and paren:
        sub = SUB_MAP.get(paren) or "".join(w[0] for w in re.findall(r"[A-Z]+", paren) if w not in STOP)[:5]
        return f"{CODE_MAP[base]}-{sub}"
    base, _, paren = name.upper().partition("(")
    def initials(s):
        return "".join(w[0] for w in re.findall(r"[A-Z]+", s) if w not in STOP)
    code = initials(base)
    if paren:
        code += initials(paren)[:4]
    return code[:10] or "X"


# ---------------- colleges ----------------
CITIES = [
    ("Bengaluru", ["BENGALURU", "BANGALORE", "BANGLORE", "BENGALORE"]), ("Mysuru", ["MYSURU", "MYSORE"]),
    ("Mangaluru", ["MANGALURU", "MANGALORE"]), ("Belagavi", ["BELAGAVI", "BELGAUM", "BELGAVI"]),
    ("Kalaburagi", ["KALABURAGI", "GULBARGA", "KALBURGI"]), ("Hubballi", ["HUBBALLI", "HUBLI"]), ("Dharwad", ["DHARWAD"]),
    ("Davanagere", ["DAVANAGERE", "DAVANGERE"]), ("Ballari", ["BALLARI", "BELLARY"]), ("Vijayapura", ["VIJAYAPURA", "BIJAPUR"]),
    ("Shivamogga", ["SHIVAMOGGA", "SHIMOGA"]), ("Tumakuru", ["TUMAKURU", "TUMKUR"]), ("Udupi", ["UDUPI"]), ("Hassan", ["HASSAN"]),
    ("Mandya", ["MANDYA"]), ("Bidar", ["BIDAR"]), ("Raichur", ["RAICHUR"]), ("Bagalkote", ["BAGALKOTE", "BAGALKOT"]),
    ("Chitradurga", ["CHITRADURGA"]), ("Chikkamagaluru", ["CHIKKAMAGALURU", "CHIKMAGALUR", "CHIKKAMAGALUR"]),
    ("Kolar", ["KOLAR"]), ("Ramanagara", ["RAMANAGARA", "RAMANAGAR", "RAMANAGARAM"]), ("Karwar", ["KARWAR"]),
    ("Chikkaballapura", ["CHIKKABALLAPURA", "CHIKBALLAPUR", "CHIKABALLAPURA", "CHIKKABALLAPUR"]), ("Chamarajanagara", ["CHAMARAJANAGARA", "CHAMARAJANAGAR"]),
    ("Koppal", ["KOPPAL"]), ("Gadag", ["GADAG"]), ("Haveri", ["HAVERI"]), ("Yadgir", ["YADGIR", "YADIGIR"]), ("Madikeri", ["MADIKERI", "KODAGU", "COORG"]),
    ("Moodbidri", ["MOODBIDRI", "MOODABIDRE", "MOODABIDRI", "MOODBIDRE"]), ("Tiptur", ["TIPTUR"]), ("Puttur", ["PUTTUR"]), ("Sullia", ["SULLIA"]),
    ("Bhatkal", ["BHATKAL"]), ("Ujire", ["UJIRE"]), ("Nitte", ["NITTE"]), ("Gangavathi", ["GANGAVATHI", "GANGAVATI"]), ("Hosapete", ["HOSPET", "HOSAPETE"]),
    ("Chintamani", ["CHINTAMANI"]), ("Kundapura", ["KUNDAPURA", "KUNDAPUR"]), ("Bantwal", ["BANTWAL", "BANTWALA"]), ("Karkala", ["KARKALA"]),
    ("Sirsi", ["SIRSI"]), ("Nippani", ["NIPPANI"]), ("Athani", ["ATHANI"]), ("Gokak", ["GOKAK"]), ("Chikodi", ["CHIKODI"]), ("Bhalki", ["BHALKI"]),
    ("Shravanabelagola", ["SHRAVANABELAGOLA"]), ("Kushalanagar", ["KUSHALANAGAR"]), ("Challakere", ["CHALLAKERE"]), ("Huvinahadagali", ["HUVINAHADAGALI", "HOOVINA HADAGALI", "HADAGALI"]),
    ("Kanakapura", ["KANAKAPURA"]), ("Nelamangala", ["NELAMANGALA"]), ("Mudhol", ["MUDHOL"]), ("Jamkhandi", ["JAMKHANDI"]), ("Sindhanur", ["SINDHANUR"]), ("Shorapur", ["SHORAPUR"]),
]


def split_heading(heading):
    """Name is mixed case; the address that follows is usually ALL CAPS. Returns (name, address)."""
    toks = heading.split(" ")
    def is_upper(t):
        letters = re.sub(r"[^A-Za-z]", "", t)
        return not letters or letters.isupper()
    # Find the longest all-caps tail (at least 2 tokens, at least one with 3+ letters).
    cut = len(toks)
    for i in range(len(toks) - 1, 0, -1):
        if is_upper(toks[i]):
            cut = i
        else:
            break
    tail = toks[cut:]
    if cut < len(toks) and len(tail) >= 1 and cut >= 2 and any(len(re.sub(r"[^A-Za-z]", "", t)) >= 3 for t in tail):
        # Keep "(AUTONOMOUS)" with the name.
        while tail and re.sub(r"[^A-Z]", "", tail[0].upper()) in {"AUTONOMOUS", "A"} and "(" in tail[0]:
            tail.pop(0)
            cut += 1
        name = " ".join(toks[:cut]).strip(" ,.")
        address = " ".join(tail).strip(" ,")
        return name, address
    return heading.strip(" ,."), ""


def find_city(name, address):
    hay_name = name.upper()
    hay_all = (name + " " + address).upper()
    best = None
    for hay in (hay_name, hay_all):
        hits = []
        for city, aliases in CITIES:
            for a in aliases:
                for m in re.finditer(rf"\b{a}\b", hay):
                    hits.append((m.start(), city))
        if hits:
            best = max(hits)[1]  # last mention: names end with ", City"
            break
    return best


def college_type(code, name):
    n = name.upper()
    if re.search(r"\bGOVT\b|\bGOVERNMENT\b", n) or code in {"E001"}:
        return "Government"
    if "UNIVERSITY" in n or "VTU" in n or "DEEMED" in n:
        return "University"
    return "Private"


# Government-aided colleges (from the KCET seat matrix's "Government Aided" list).
AIDED_HINTS = ["B M S COLLEGE OF ENGINEERING", "BASAVESHWARA ENGINEERING COLLEGE", "DR. AMBEDKAR INSTITUTE OF TECHNOLOGY",
               "MALNAD COLLEGE OF ENGINEERING", "P D A COLLEGE OF ENGINEERING", "PDA COLLEGE OF ENGINEERING",
               "P E S COLLEGE OF ENGINEERING", "PES COLLEGE OF ENGINEERING", "SRI JAYACHAMARAJENDRA COLLEGE OF ENGINEERING",
               "THE NATIONAL INSTITUTE OF ENGINEERING", "NATIONAL INSTITUTE OF ENGINEERING"]


def main():
    src, out_dir = sys.argv[1], sys.argv[2]
    data = json.load(open(src))
    names_count = collections.Counter(r["branch_name"] for v in data["rounds"].values() for r in v["rows"])
    valid = build_vocab(names_count)

    display, prefixed = {}, {}
    for n in names_count:
        repaired = repair(n, valid)
        stripped = strip_degree(repaired)
        prefixed[n] = stripped != repaired
        display[n] = title(apply_fixes(stripped))
    # Where dropping "B Tech in" would merge two different programmes at one college, keep them apart.
    for v in data["rounds"].values():
        by_col = collections.defaultdict(list)
        for r in v["rows"]:
            by_col[(r["college_code"], display[r["branch_name"]])].append(r["branch_name"])
        for (_, dname), raws in by_col.items():
            if len(set(raws)) > 1:
                for raw in set(raws):
                    if prefixed[raw]:
                        display[raw] = f"{dname} (B.Tech)"

    # One code per display name; resolve collisions with a numeric suffix.
    codes, used = {}, collections.defaultdict(list)
    for d in sorted(set(display.values())):
        c = make_code(d)
        used[c].append(d)
    for c, ds in used.items():
        ds = sorted(ds, key=lambda d: (d.upper() not in CODE_MAP, d))
        for i, d in enumerate(ds):
            codes[d] = c if i == 0 else f"{c}{i + 1}"

    headings = {}
    for v in data["rounds"].values():
        headings.update(v["colleges"])  # later rounds overwrite (same text)
    colleges = []
    for code, heading in sorted(headings.items()):
        name, address = split_heading(heading)
        ctype = college_type(code, name)
        if any(h in name.upper().replace(",", "") for h in AIDED_HINTS):
            ctype = "Aided"
        city = find_city(name, address)
        if code in NAMES:
            name, city, forced = NAMES[code]
            ctype = forced or ctype
        name = re.sub(r"\s*\(AUTONOMOUS\)", " (Autonomous)", re.sub(r"\s+", " ", name)).replace(" ,", ",").strip()
        colleges.append({"code": code, "name": name, "address": address, "city": city, "type": ctype, "heading": heading})

    cutoffs = []
    for rnd, v in data["rounds"].items():
        seen = {}
        for r in v["rows"]:
            dname = display[r["branch_name"]]
            bcode = codes[dname]
            for cat, raw in r["values"].items():
                if cat not in CATS:
                    continue
                rank = math.floor(float(raw))
                if rank < 1:
                    continue
                key = (rnd, r["college_code"], bcode, cat)
                if key in seen and seen[key] != rank:
                    print(f"WARN duplicate {key}: {seen[key]} vs {rank}", file=sys.stderr)
                seen[key] = rank
                cutoffs.append({"year": 2025, "round": rnd, "college_code": r["college_code"], "branch_code": bcode,
                                "branch_name": dname, "category": cat, "closing_rank": rank})

    # De-duplicate on the table's unique key (keep the higher closing rank if a course repeats).
    dedup = {}
    for c in cutoffs:
        k = (c["year"], c["round"], c["college_code"], c["branch_code"], c["category"])
        if k not in dedup or c["closing_rank"] > dedup[k]["closing_rank"]:
            dedup[k] = c
    cutoffs = list(dedup.values())

    os.makedirs(out_dir, exist_ok=True)
    json.dump({"colleges": colleges, "cutoffs": cutoffs, "branches": codes}, open(f"{out_dir}/kcet2025.json", "w"))
    with open(f"{out_dir}/kcet2025_cutoffs_long.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["year", "round", "college_code", "college_name", "city", "type", "branch_code", "branch_name", "category", "closing_rank"])
        w.writeheader()
        cmap = {c["code"]: c for c in colleges}
        for c in sorted(cutoffs, key=lambda x: (x["round"], x["college_code"], x["branch_code"], CATS.index(x["category"]))):
            col = cmap[c["college_code"]]
            w.writerow({**c, "college_name": col["name"], "city": col["city"] or "", "type": col["type"]})
    print(f"colleges={len(colleges)} branches={len(set(codes.values()))} cutoffs={len(cutoffs)}")


if __name__ == "__main__":
    main()
