import { requireSupabase } from "./supabase";
import type { CutoffRow } from "./predictor";

export interface RoundInfo {
  year: number;
  round: string;
  rows: number;
}

export interface College {
  code: string;
  name: string;
  city: string | null;
  type: string | null;
  website: string | null;
}

export interface SavedOption {
  college_code: string;
  branch_code: string;
  note: string | null;
  created_at: string;
  colleges: { name: string; city: string | null } | null;
}

const PAGE = 1000; // Supabase's default maximum rows per request

/** Year/round combinations that have data, newest first. */
export async function fetchRounds(): Promise<RoundInfo[]> {
  const { data, error } = await requireSupabase().from("cutoff_rounds").select("year, round, rows");
  if (error) throw error;
  return (data ?? []) as RoundInfo[];
}

/** Default round for predictions: the newest year, its Round 1 if present (the main allotment). */
export function defaultRound(rounds: RoundInfo[]): RoundInfo | null {
  if (!rounds.length) return null;
  const newest = Math.max(...rounds.map((r) => r.year));
  const sameYear = rounds.filter((r) => r.year === newest);
  return sameYear.find((r) => r.round === "R1") ?? sameYear[0];
}

/** All cutoff rows for one round in the given category columns, joined with college details. */
export async function fetchCutoffs(year: number, round: string, categories: string[]): Promise<CutoffRow[]> {
  const sb = requireSupabase();
  const out: CutoffRow[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await sb
      .from("cutoffs")
      .select("college_code, branch_code, branch_name, category, closing_rank, year, round, colleges(name, city, type, website)")
      .eq("year", year)
      .eq("round", round)
      .in("category", categories)
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw error;
    out.push(...((data ?? []) as unknown as CutoffRow[]));
    if (!data || data.length < PAGE) break;
  }
  return out;
}

export async function fetchColleges(): Promise<College[]> {
  const sb = requireSupabase();
  const out: College[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await sb
      .from("colleges")
      .select("code, name, city, type, website")
      .order("name")
      .range(from, from + PAGE - 1);
    if (error) throw error;
    out.push(...((data ?? []) as College[]));
    if (!data || data.length < PAGE) break;
  }
  return out;
}

/** General Merit closing ranks per college + branch for one round (for the colleges page). */
export async function fetchGmCutoffs(year: number, round: string): Promise<CutoffRow[]> {
  return fetchCutoffs(year, round, ["GM"]);
}

export async function fetchSavedOptions(): Promise<SavedOption[]> {
  const { data, error } = await requireSupabase()
    .from("saved_options")
    .select("college_code, branch_code, note, created_at, colleges(name, city)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as SavedOption[];
}

export async function saveOption(userId: string, collegeCode: string, branchCode: string): Promise<void> {
  const { error } = await requireSupabase()
    .from("saved_options")
    .upsert({ user_id: userId, college_code: collegeCode, branch_code: branchCode }, { onConflict: "user_id,college_code,branch_code" });
  if (error) throw error;
}

export async function removeOption(collegeCode: string, branchCode: string): Promise<void> {
  const { error } = await requireSupabase()
    .from("saved_options")
    .delete()
    .eq("college_code", collegeCode)
    .eq("branch_code", branchCode);
  if (error) throw error;
}

export interface ProfileUpdate {
  full_name?: string | null;
  kcet_rank?: number | null;
  category?: string | null;
  preferred_branches?: string[];
}

export async function updateProfile(userId: string, patch: ProfileUpdate): Promise<void> {
  const { error } = await requireSupabase().from("profiles").update(patch).eq("id", userId);
  if (error) throw error;
}
