// KCET / KEA reference data used across the app.

/** Base reservation groups, in the order KEA prints them. */
export const CATEGORY_GROUPS = [
  { code: "GM", label: "General Merit" },
  { code: "1", label: "Category 1" },
  { code: "2A", label: "Category 2A" },
  { code: "2B", label: "Category 2B" },
  { code: "3A", label: "Category 3A" },
  { code: "3B", label: "Category 3B" },
  { code: "SC", label: "Scheduled Caste" },
  { code: "ST", label: "Scheduled Tribe" },
] as const;

/** KEA suffixes: G = general, K = Kannada medium, R = rural, H = Hyderabad-Karnataka (371J). */
export const CATEGORY_SUFFIXES = [
  { code: "G", label: "General" },
  { code: "K", label: "Kannada medium" },
  { code: "R", label: "Rural" },
  { code: "H", label: "Hyderabad-Karnataka (371J)" },
] as const;

/**
 * KEA writes General Merit as GM / GMK / GMR / GMH (no "G" suffix for plain GM),
 * and the others as 1G, 2AK, SCR, STH, ...
 */
export function categoryCode(group: string, suffix: string): string {
  if (group === "GM") return suffix === "G" ? "GM" : `GM${suffix}`;
  return `${group}${suffix}`;
}

export const ALL_CATEGORY_CODES: string[] = CATEGORY_GROUPS.flatMap((g) =>
  CATEGORY_SUFFIXES.map((s) => categoryCode(g.code, s.code)),
);

export function describeCategory(code: string): string {
  const upper = code.toUpperCase();
  for (const g of CATEGORY_GROUPS) {
    for (const s of CATEGORY_SUFFIXES) {
      if (categoryCode(g.code, s.code) === upper) {
        return s.code === "G" ? g.label : `${g.label}, ${s.label}`;
      }
    }
  }
  return upper;
}

/**
 * A student in a reserved category also competes for General Merit seats, and a
 * Kannada-medium / rural / HK candidate also competes in their plain group.
 * Returns every category column this student can be allotted under.
 */
export function eligibleCategories(code: string): string[] {
  const upper = code.toUpperCase();
  const out = new Set<string>([upper]);
  const gm = upper.startsWith("GM");
  const suffix = gm ? upper.slice(2) || "G" : upper.slice(-1);
  const group = gm ? "GM" : upper.slice(0, -1);
  out.add(categoryCode(group, "G"));
  if (suffix !== "G") out.add(categoryCode("GM", suffix));
  out.add("GM");
  return [...out];
}

export const ROUND_LABELS: Record<string, string> = {
  R1: "Round 1",
  R2: "Round 2",
  R3: "Round 3",
  EXT: "Extended round",
};
