import { eligibleCategories } from "./kcet";

export interface CutoffRow {
  college_code: string;
  branch_code: string;
  branch_name: string;
  category: string;
  closing_rank: number;
  year: number;
  round: string;
  colleges?: { name: string; city: string | null; type: string | null; website: string | null } | null;
}

export type Chance = "safe" | "likely" | "reach";

export interface Prediction {
  college_code: string;
  college_name: string;
  city: string | null;
  type: string | null;
  website: string | null;
  branch_code: string;
  branch_name: string;
  /** Category column that gives this student the best (highest) closing rank. */
  category: string;
  closing_rank: number;
  chance: Chance;
  year: number;
  round: string;
}

/**
 * How far past last year's closing rank we still show an option ("reach").
 * Closing ranks move a few percent between years, so options just beyond
 * the line are still worth listing.
 */
export const REACH_MARGIN = 0.15;

/** Older and alternative spellings students type, mapped to the names stored in the data. */
const CITY_ALIASES: Record<string, string[]> = {
  bengaluru: ["bangalore", "banglore", "bengaluru"],
  mysuru: ["mysore", "mysuru"],
  mangaluru: ["mangalore", "mangaluru"],
  belagavi: ["belgaum", "belagavi"],
  kalaburagi: ["gulbarga", "kalaburagi", "kalburgi"],
  hubballi: ["hubli", "hubballi"],
  ballari: ["bellary", "ballari"],
  vijayapura: ["bijapur", "vijayapura"],
  shivamogga: ["shimoga", "shivamogga"],
  tumakuru: ["tumkur", "tumakuru"],
  davanagere: ["davangere", "davanagere"],
  chikkamagaluru: ["chikmagalur", "chikkamagaluru"],
};

function cityTerms(input: string): string[] {
  const q = input.trim().toLowerCase();
  for (const aliases of Object.values(CITY_ALIASES)) {
    if (aliases.some((a) => a.startsWith(q) || q.startsWith(a))) return aliases;
  }
  return [q];
}

/**
 * Does a branch match what the student typed? Short inputs ("CS", "AI", "ECE") match
 * branch codes or whole words, so "CS" doesn't match "ElectroniCS"; longer inputs match anywhere in the name.
 */
export function branchMatches(filter: string, code: string, name: string): boolean {
  const f = filter.trim().toLowerCase();
  if (!f) return true;
  const c = code.toLowerCase();
  if (c === f || c.startsWith(`${f}-`) || c.startsWith(f)) return true;
  const n = name.toLowerCase();
  if (f.length <= 3) return new RegExp(`\\b${f.replace(/[^a-z0-9]/g, "")}\\b`).test(n);
  return n.includes(f);
}
/** Below this share of the closing rank, an option is "safe". */
export const SAFE_MARGIN = 0.85;

export function classify(rank: number, closingRank: number): Chance | null {
  if (rank <= closingRank * SAFE_MARGIN) return "safe";
  if (rank <= closingRank) return "likely";
  if (rank <= closingRank * (1 + REACH_MARGIN)) return "reach";
  return null;
}

export interface PredictOptions {
  rank: number;
  category: string;
  /** Empty = all branches. Matched against branch_code and branch_name (case-insensitive substring). */
  branches?: string[];
  /** Optional city filter (case-insensitive substring). */
  city?: string;
}

/**
 * For each college + branch, uses the most favourable category column the student
 * is eligible for (their own category, its plain group, GM-with-suffix, and GM),
 * then keeps options the rank can plausibly reach.
 */
export function predict(rows: CutoffRow[], opts: PredictOptions): Prediction[] {
  const eligible = new Set(eligibleCategories(opts.category));
  const branchFilters = (opts.branches ?? []).map((b) => b.trim().toLowerCase()).filter(Boolean);
  const cityFilter = opts.city?.trim() ? cityTerms(opts.city) : null;

  const best = new Map<string, CutoffRow>();
  for (const row of rows) {
    if (!eligible.has(row.category.toUpperCase())) continue;
    if (branchFilters.length && !branchFilters.some((f) => branchMatches(f, row.branch_code, row.branch_name))) continue;
    if (cityFilter) {
      const hay = `${row.colleges?.city ?? ""} ${row.colleges?.name ?? ""}`.toLowerCase();
      if (!cityFilter.some((t) => hay.includes(t))) continue;
    }
    const key = `${row.college_code}|${row.branch_code}`;
    const current = best.get(key);
    if (!current || row.closing_rank > current.closing_rank) best.set(key, row);
  }

  const out: Prediction[] = [];
  for (const row of best.values()) {
    const chance = classify(opts.rank, row.closing_rank);
    if (!chance) continue;
    out.push({
      college_code: row.college_code,
      college_name: row.colleges?.name ?? row.college_code,
      city: row.colleges?.city ?? null,
      type: row.colleges?.type ?? null,
      website: row.colleges?.website ?? null,
      branch_code: row.branch_code,
      branch_name: row.branch_name,
      category: row.category.toUpperCase(),
      closing_rank: row.closing_rank,
      chance,
      year: row.year,
      round: row.round,
    });
  }

  // Most competitive (lowest closing rank) first: those are the best options to put on top.
  return out.sort((a, b) => a.closing_rank - b.closing_rank);
}

export const CHANCE_LABELS: Record<Chance, { label: string; hint: string }> = {
  safe: { label: "Safe", hint: "Your rank is well inside last year's closing rank." },
  likely: { label: "Likely", hint: "Your rank is inside last year's closing rank, but close to it." },
  reach: { label: "Reach", hint: "Slightly past last year's closing rank. Possible if cutoffs move." },
};
