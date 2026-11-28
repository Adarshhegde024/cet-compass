import { describe, expect, it } from "vitest";
import { classify, predict, type CutoffRow } from "../predictor";
import { categoryCode, eligibleCategories, describeCategory, ALL_CATEGORY_CODES } from "../kcet";

const college = (name: string, city = "Bengaluru") => ({ name, city, type: "Private", website: null });
const row = (c: string, b: string, cat: string, rank: number, city?: string): CutoffRow => ({
  college_code: c,
  branch_code: b,
  branch_name: b === "CS" ? "Computer Science and Engineering" : "Electronics and Communication",
  category: cat,
  closing_rank: rank,
  year: 2025,
  round: "R1",
  colleges: college(`College ${c}`, city),
});

describe("KEA category codes", () => {
  it("writes GM without a G suffix and others with one", () => {
    expect(categoryCode("GM", "G")).toBe("GM");
    expect(categoryCode("GM", "K")).toBe("GMK");
    expect(categoryCode("2A", "G")).toBe("2AG");
    expect(categoryCode("SC", "R")).toBe("SCR");
    expect(ALL_CATEGORY_CODES).toContain("STH");
    expect(ALL_CATEGORY_CODES).toHaveLength(32);
  });

  it("lets a reserved-category student compete for their group and GM", () => {
    expect(eligibleCategories("2AK").sort()).toEqual(["2AG", "2AK", "GM", "GMK"].sort());
    expect(eligibleCategories("GM")).toEqual(["GM"]);
    expect(eligibleCategories("GMR").sort()).toEqual(["GM", "GMR"]);
    expect(eligibleCategories("SCG").sort()).toEqual(["GM", "SCG"]);
  });

  it("describes codes in plain words", () => {
    expect(describeCategory("3BR")).toBe("Category 3B, Rural");
    expect(describeCategory("GM")).toBe("General Merit");
  });
});

describe("classify", () => {
  it("buckets by distance from last year's closing rank", () => {
    expect(classify(800, 1000)).toBe("safe");
    expect(classify(950, 1000)).toBe("likely");
    expect(classify(1100, 1000)).toBe("reach");
    expect(classify(1200, 1000)).toBeNull();
  });
});

describe("predict", () => {
  const rows = [
    row("E001", "CS", "GM", 1000),
    row("E001", "CS", "2AG", 2500),
    row("E002", "CS", "GM", 6000, "Mysuru"),
    row("E002", "EC", "GM", 9000, "Mysuru"),
    row("E003", "CS", "SCG", 50000),
  ];

  it("uses the best eligible category column", () => {
    const res = predict(rows, { rank: 2000, category: "2AG" });
    const e001 = res.find((r) => r.college_code === "E001");
    expect(e001?.category).toBe("2AG");
    expect(e001?.chance).toBe("safe");
  });

  it("ignores columns the student isn't eligible for", () => {
    const res = predict(rows, { rank: 20000, category: "GM" });
    expect(res.find((r) => r.college_code === "E003")).toBeUndefined();
  });

  it("drops options out of reach and sorts most competitive first", () => {
    const res = predict(rows, { rank: 5800, category: "GM" });
    expect(res.map((r) => `${r.college_code}-${r.branch_code}`)).toEqual(["E002-CS", "E002-EC"]);
  });

  it("filters by branch code or name, and city", () => {
    expect(predict(rows, { rank: 500, category: "GM", branches: ["computer"] }).every((r) => r.branch_code === "CS")).toBe(true);
    expect(predict(rows, { rank: 500, category: "GM", branches: ["EC"] }).map((r) => r.branch_code)).toEqual(["EC"]);
    expect(predict(rows, { rank: 500, category: "GM", city: "mysuru" }).every((r) => r.city === "Mysuru")).toBe(true);
  });
});
