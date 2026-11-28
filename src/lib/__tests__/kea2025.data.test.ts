import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { parseCutoffCsv } from "../cutoffCsv";
import { branchMatches, predict, type CutoffRow } from "../predictor";

// Checks the bundled KEA 2025 cutoff files with the same importer the Admin page uses.
const file = (r: string) => readFileSync(path.resolve(__dirname, `../../../data/kea/kcet_2025_${r}_cutoffs.csv`), "utf8");

function toRows(r: string): CutoffRow[] {
  const parsed = parseCutoffCsv(file(r));
  const colleges = new Map(parsed.colleges.map((c) => [c.code, c]));
  return parsed.cutoffs.map((c) => {
    const col = colleges.get(c.college_code)!;
    return { ...c, colleges: { name: col.name, city: col.city, type: col.type, website: null } };
  });
}

describe("KEA 2025 data files", () => {
  for (const [r, count] of [["r1", 18850], ["r2", 14613], ["r3", 10949]] as const) {
    it(`${r} imports cleanly`, () => {
      const res = parseCutoffCsv(file(r));
      expect(res.errors).toEqual([]);
      expect(res.layout).toBe("long");
      expect(res.cutoffs).toHaveLength(count);
      expect(res.colleges.length).toBeGreaterThan(220);
    });
  }

  it("matches values printed in KEA's Round 1 PDF", () => {
    const rows = parseCutoffCsv(file("r1")).cutoffs;
    const get = (c: string, b: string, cat: string) =>
      rows.find((x) => x.college_code === c && x.branch_code === b && x.category === cat)?.closing_rank;
    expect(get("E005", "CSE", "GM")).toBe(234); // RV College of Engineering
    expect(get("E001", "CSE", "GM")).toBe(3473); // UVCE
    expect(get("E001", "CV", "2AR")).toBe(76553); // PDF: 76553.5 (tie-break decimal)
    expect(get("E003", "EEE", "GM")).toBe(5247); // BMS
  });

  it("gives sensible predictions on real data", () => {
    const rows = toRows("r1");
    const top = predict(rows, { rank: 230, category: "GM", branches: ["CSE"] });
    expect(top.some((p) => p.college_code === "E005" && p.branch_code === "CSE")).toBe(true);

    const mid = predict(rows, { rank: 20000, category: "2AG", city: "Bangalore" });
    expect(mid.length).toBeGreaterThan(20);
    expect(mid.every((p) => (p.city ?? "") === "Bengaluru" || /bangalore|bengaluru/i.test(p.college_name))).toBe(true);

    const cs = predict(rows, { rank: 50000, category: "GM", branches: ["cs"] });
    expect(cs.length).toBeGreaterThan(0);
    expect(cs.some((p) => /electronics|robotics|mechatronics/i.test(p.branch_name) && !/computer/i.test(p.branch_name))).toBe(false);
  });
});

describe("branchMatches", () => {
  it("treats short inputs as codes or whole words", () => {
    expect(branchMatches("cs", "CSE", "Computer Science and Engineering")).toBe(true);
    expect(branchMatches("cs", "ECE", "Electronics and Communication Engineering")).toBe(false);
    expect(branchMatches("ai", "CSE-AIML", "Computer Science and Engineering (AI & ML)")).toBe(true);
    expect(branchMatches("computer", "ECM", "Electronics and Computer Engineering")).toBe(true);
  });
});
