// Parses cutoff spreadsheets (exported to CSV) into rows for the `colleges` and `cutoffs` tables.
//
// Two layouts are accepted (header names are case-insensitive):
//
// 1. WIDE — like the KEA cutoff PDFs: one row per college + branch, one column per category.
//      college_code,college_name,city,type,branch_code,branch_name,GM,1G,2AG,...,STR
//    `year` and `round` come from the import form.
//
// 2. LONG — one row per closing rank:
//      year,round,college_code,college_name,city,type,branch_code,branch_name,category,closing_rank
//
// Empty cells and "--" / "-" (KEA's "no allotment") are skipped.

import { ALL_CATEGORY_CODES } from "./kcet";

export interface ParsedCollege {
  code: string;
  name: string;
  city: string | null;
  type: string | null;
}

export interface ParsedCutoff {
  year: number;
  round: string;
  college_code: string;
  branch_code: string;
  branch_name: string;
  category: string;
  closing_rank: number;
}

export interface ParseResult {
  colleges: ParsedCollege[];
  cutoffs: ParsedCutoff[];
  errors: string[];
  layout: "wide" | "long";
}

/** RFC 4180-style CSV split: handles quotes, escaped quotes, commas and newlines inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const src = text.replace(/^\uFEFF/, "");

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') inQuotes = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

const ALIASES: Record<string, string> = {
  "college code": "college_code",
  collegecode: "college_code",
  "college name": "college_name",
  college: "college_name",
  "branch code": "branch_code",
  "course code": "branch_code",
  "branch name": "branch_name",
  branch: "branch_name",
  course: "branch_name",
  "course name": "branch_name",
  "closing rank": "closing_rank",
  rank: "closing_rank",
  location: "city",
};

function normaliseHeader(h: string): string {
  const k = h.trim().toLowerCase().replace(/[\s_]+/g, " ");
  return ALIASES[k] ?? ALIASES[k.replace(/ /g, "_")] ?? k.replace(/ /g, "_");
}

function parseRank(raw: string | undefined): number | null {
  if (raw == null) return null;
  const cleaned = raw.trim().replace(/,/g, "");
  if (!cleaned || cleaned === "-" || cleaned === "--" || cleaned.toLowerCase() === "na") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : NaN;
}

const COLLEGE_TYPES = ["Government", "Aided", "Private", "University", "Autonomous"];

function normaliseType(raw: string | undefined): string | null {
  const t = (raw ?? "").trim().toLowerCase();
  if (!t) return null;
  return COLLEGE_TYPES.find((c) => c.toLowerCase() === t || t.startsWith(c.toLowerCase().slice(0, 4))) ?? null;
}

export function parseCutoffCsv(text: string, defaults: { year?: number; round?: string } = {}): ParseResult {
  const table = parseCsv(text);
  const errors: string[] = [];
  if (table.length < 2) return { colleges: [], cutoffs: [], errors: ["The file has no data rows."], layout: "wide" };

  const rawHeaders = table[0].map((h) => h.trim());
  const headers = rawHeaders.map(normaliseHeader);
  const col = (name: string) => headers.indexOf(name);

  for (const required of ["college_code", "branch_code", "branch_name"]) {
    if (col(required) === -1) errors.push(`Missing required column "${required}".`);
  }

  const isLong = col("category") !== -1 && col("closing_rank") !== -1;
  const knownCategories = new Set(ALL_CATEGORY_CODES);
  const categoryCols = isLong
    ? []
    : rawHeaders
        .map((h, i) => ({ code: h.trim().toUpperCase(), i }))
        .filter((c) => knownCategories.has(c.code));

  if (!isLong && categoryCols.length === 0) {
    errors.push("No category columns found (expected headers like GM, 1G, 2AG, SCG). For one row per rank, include 'category' and 'closing_rank' columns.");
  }
  if (!isLong && (!defaults.year || !defaults.round)) {
    errors.push("Choose the year and round for this file.");
  }
  if (errors.length) return { colleges: [], cutoffs: [], errors, layout: isLong ? "long" : "wide" };

  const colleges = new Map<string, ParsedCollege>();
  const cutoffs = new Map<string, ParsedCutoff>();

  table.slice(1).forEach((cells, idx) => {
    const line = idx + 2;
    const get = (name: string) => (col(name) === -1 ? "" : (cells[col(name)] ?? "").trim());
    const collegeCode = get("college_code").toUpperCase();
    const branchCode = get("branch_code").toUpperCase();
    const branchName = get("branch_name");
    if (!collegeCode || !branchCode || !branchName) {
      errors.push(`Line ${line}: college_code, branch_code and branch_name are required.`);
      return;
    }

    const existing = colleges.get(collegeCode);
    const name = get("college_name") || existing?.name || collegeCode;
    colleges.set(collegeCode, {
      code: collegeCode,
      name,
      city: get("city") || existing?.city || null,
      type: normaliseType(get("type")) ?? existing?.type ?? null,
    });

    const year = isLong ? Number(get("year") || defaults.year) : defaults.year!;
    const round = (isLong ? get("round") || defaults.round : defaults.round)!.toUpperCase();
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      errors.push(`Line ${line}: invalid year "${get("year")}".`);
      return;
    }

    const add = (category: string, raw: string | undefined) => {
      const rank = parseRank(raw);
      if (rank === null) return;
      if (Number.isNaN(rank)) {
        errors.push(`Line ${line}: "${raw}" is not a valid rank for ${category}.`);
        return;
      }
      const key = `${year}|${round}|${collegeCode}|${branchCode}|${category}`;
      cutoffs.set(key, { year, round, college_code: collegeCode, branch_code: branchCode, branch_name: branchName, category, closing_rank: rank });
    };

    if (isLong) {
      const cat = get("category").toUpperCase();
      if (!knownCategories.has(cat)) {
        errors.push(`Line ${line}: unknown category "${get("category")}".`);
        return;
      }
      add(cat, get("closing_rank"));
    } else {
      for (const c of categoryCols) add(c.code, cells[c.i]);
    }
  });

  return { colleges: [...colleges.values()], cutoffs: [...cutoffs.values()], errors, layout: isLong ? "long" : "wide" };
}
