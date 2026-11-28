# KEA cutoff PDF → CSV

How `data/kea/kcet_2025_r*_cutoffs.csv` were made from KEA's official
"UGCET-2025 ALLOTMENT CUT-OFF RANKS FOR Engineering" PDFs (Rest of Karnataka seats).

```sh
pip install pdfplumber
python3 -I scripts/kea/parse_kea.py R1=PROF_CODE_E_R_R1english.pdf R2=PROF_CODE_E_R_30082025english.pdf R3=PROF_CODE_E_R_11092025english.pdf > parsed.json
python3 -I scripts/kea/normalize.py parsed.json out/
```

What the scripts do:
- Read table cells by position (text order breaks at page boundaries and wrapped cells).
- Re-join numbers and words that KEA wrapped mid-cell (`34096.87 5` → `34096.875`, `D ATA` → `DATA`).
- Keep the 24 KCET reservation categories (GM, 1, 2A, 2B, 3A, 3B, SC, ST × G/K/R). Round 2/3 also list GMP, NRI, OPN and OTH quotas; those are skipped.
- Round tie-break decimals down (`76553.5` → `76553`). For whole-number student ranks this gives exactly the same comparisons.
- Give each course a short code (CSE, ECE, EEE, ME, CV, ISE, AIML, CSE-DS, …). These are CET Navigator's own codes, not KEA's.
- Split each college heading into name + address and derive the city and type. `overrides.py` holds hand-checked names for headings the automatic split gets wrong.
  Aided colleges appear under two KEA codes (aided and unaided seats). Both are labelled "Aided".

Each year: download the new PDFs, add new colleges to `overrides.py` if needed, run both scripts, then upload the CSVs on the Admin page.
