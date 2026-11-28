import { describe, expect, it } from "vitest";
import { parseCsv, parseCutoffCsv } from "../cutoffCsv";

describe("parseCsv", () => {
  it("handles quotes, escaped quotes, CRLF and a BOM", () => {
    const rows = parseCsv('﻿a,"b, c","say ""hi"""\r\n1,2,3\r\n');
    expect(rows).toEqual([
      ["a", "b, c", 'say "hi"'],
      ["1", "2", "3"],
    ]);
  });
});

describe("parseCutoffCsv", () => {
  it("reads the wide KEA layout with one column per category", () => {
    const csv = [
      "College Code,College Name,City,Type,Course Code,Course Name,GM,2AG,SCG,1K",
      'E001,"R V College of Engineering",Bengaluru,Private,CS,Computer Science,"1,234",2100,--,',
      "E001,R V College of Engineering,Bengaluru,Private,EC,Electronics,3000,-,9000,4000",
    ].join("\n");
    const res = parseCutoffCsv(csv, { year: 2025, round: "r1" });
    expect(res.errors).toEqual([]);
    expect(res.layout).toBe("wide");
    expect(res.colleges).toEqual([{ code: "E001", name: "R V College of Engineering", city: "Bengaluru", type: "Private" }]);
    expect(res.cutoffs).toHaveLength(5);
    expect(res.cutoffs.find((c) => c.branch_code === "CS" && c.category === "GM")?.closing_rank).toBe(1234);
    expect(res.cutoffs.every((c) => c.round === "R1" && c.year === 2025)).toBe(true);
  });

  it("reads the long layout", () => {
    const csv = [
      "year,round,college_code,college_name,branch_code,branch_name,category,closing_rank",
      "2024,R2,E005,NIE Mysuru,CS,Computer Science,GM,5400",
      "2024,R2,E005,NIE Mysuru,CS,Computer Science,STG,30111",
    ].join("\n");
    const res = parseCutoffCsv(csv);
    expect(res.errors).toEqual([]);
    expect(res.layout).toBe("long");
    expect(res.cutoffs.map((c) => c.category)).toEqual(["GM", "STG"]);
  });

  it("reports bad rows and missing settings instead of guessing", () => {
    expect(parseCutoffCsv("college_code,branch_code,branch_name,GM\nE1,CS,CSE,100").errors[0]).toMatch(/year and round/);
    const res = parseCutoffCsv("college_code,branch_code,branch_name,GM\nE1,CS,CSE,abc\n,CS,CSE,5", { year: 2025, round: "R1" });
    expect(res.errors.length).toBe(2);
    expect(res.cutoffs).toHaveLength(0);
    expect(parseCutoffCsv("foo,bar\n1,2", { year: 2025, round: "R1" }).errors[0]).toMatch(/college_code/);
  });
});
