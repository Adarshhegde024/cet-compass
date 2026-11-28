import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, FileSpreadsheet, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { NativeSelect } from "@/components/ui/native-select";
import { requireSupabase } from "@/lib/supabase";
import { fetchRounds } from "@/lib/data";
import { parseCutoffCsv, type ParseResult } from "@/lib/cutoffCsv";
import { ROUND_LABELS } from "@/lib/kcet";

const BATCH = 500;

const Admin = () => {
  const queryClient = useQueryClient();
  const roundsQuery = useQuery({ queryKey: ["rounds"], queryFn: fetchRounds });
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [round, setRound] = useState("R1");
  const [fileName, setFileName] = useState<string | null>(null);
  const [text, setText] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParseResult | null>(null);
  const [replace, setReplace] = useState(true);
  const [progress, setProgress] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  function reparse(nextText = text, nextYear = year, nextRound = round) {
    if (!nextText) return;
    setParsed(parseCutoffCsv(nextText, { year: Number(nextYear), round: nextRound }));
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const content = await file.text();
    setText(content);
    reparse(content);
  }

  async function runImport() {
    if (!parsed || parsed.errors.length || !parsed.cutoffs.length) return;
    const sb = requireSupabase();
    setImporting(true);
    try {
      setProgress(`Saving ${parsed.colleges.length} colleges…`);
      for (let i = 0; i < parsed.colleges.length; i += BATCH) {
        const { error } = await sb.from("colleges").upsert(parsed.colleges.slice(i, i + BATCH), { onConflict: "code" });
        if (error) throw error;
      }

      if (replace) {
        const pairs = [...new Set(parsed.cutoffs.map((c) => `${c.year}|${c.round}`))];
        for (const pair of pairs) {
          const [y, r] = pair.split("|");
          setProgress(`Clearing old ${y} ${r} cutoffs…`);
          const { error } = await sb.from("cutoffs").delete().eq("year", Number(y)).eq("round", r);
          if (error) throw error;
        }
      }

      for (let i = 0; i < parsed.cutoffs.length; i += BATCH) {
        setProgress(`Saving cutoffs ${i + 1}–${Math.min(i + BATCH, parsed.cutoffs.length)} of ${parsed.cutoffs.length}…`);
        const { error } = await sb
          .from("cutoffs")
          .upsert(parsed.cutoffs.slice(i, i + BATCH), { onConflict: "year,round,college_code,branch_code,category" });
        if (error) throw error;
      }

      toast.success(`Imported ${parsed.cutoffs.length} closing ranks.`);
      setProgress(null);
      setParsed(null);
      setText(null);
      setFileName(null);
      await queryClient.invalidateQueries();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Import failed.";
      setProgress(null);
      toast.error(msg);
    } finally {
      setImporting(false);
    }
  }

  return (
    <Layout>
      <section className="pt-24 pb-8 gradient-hero">
        <div className="container mx-auto px-4">
          <h1 className="font-display text-3xl md:text-4xl font-bold text-primary-foreground">Admin: cutoff data</h1>
          <p className="text-primary-foreground/80 mt-2">Import KEA closing ranks from a CSV export of the cutoff sheets.</p>
        </div>
      </section>

      <section className="py-10 bg-muted/30">
        <div className="container mx-auto px-4 grid gap-6 lg:grid-cols-3">
          <Card variant="elevated" className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="font-display flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-primary" aria-hidden />
                Import a CSV
              </CardTitle>
              <CardDescription>
                Wide layout (like KEA's PDFs): <code>college_code, college_name, city, type, branch_code, branch_name, GM, 1G, 2AG, …</code>
                <br />
                Long layout: <code>year, round, college_code, college_name, branch_code, branch_name, category, closing_rank</code>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="imp-year">Year</Label>
                  <Input
                    id="imp-year"
                    inputMode="numeric"
                    value={year}
                    onChange={(e) => {
                      setYear(e.target.value);
                      reparse(text, e.target.value, round);
                    }}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="imp-round">Round</Label>
                  <NativeSelect
                    id="imp-round"
                    value={round}
                    onChange={(e) => {
                      setRound(e.target.value);
                      reparse(text, year, e.target.value);
                    }}
                  >
                    {Object.entries(ROUND_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="imp-file">CSV file</Label>
                  <Input id="imp-file" type="file" accept=".csv,text/csv" onChange={(e) => void onFile(e)} />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Checkbox id="imp-replace" checked={replace} onCheckedChange={(v) => setReplace(v === true)} />
                <Label htmlFor="imp-replace" className="font-normal">
                  Replace existing cutoffs for this year and round
                </Label>
              </div>

              {parsed && (
                <div className="rounded-lg border p-4 space-y-2 text-sm">
                  <p className="font-medium">
                    {fileName}: {parsed.layout} layout · {parsed.colleges.length} colleges · {parsed.cutoffs.length} closing ranks
                  </p>
                  {parsed.errors.length > 0 ? (
                    <div className="text-destructive space-y-1">
                      <p className="flex items-center gap-2 font-medium">
                        <AlertTriangle className="h-4 w-4" aria-hidden />
                        Fix these before importing ({parsed.errors.length}):
                      </p>
                      <ul className="list-disc pl-6 max-h-48 overflow-y-auto">
                        {parsed.errors.slice(0, 50).map((e) => (
                          <li key={e}>{e}</li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <p className="flex items-center gap-2 text-success">
                      <CheckCircle2 className="h-4 w-4" aria-hidden />
                      Ready to import.
                    </p>
                  )}
                </div>
              )}

              <Button
                variant="hero"
                onClick={() => void runImport()}
                disabled={importing || !parsed || parsed.errors.length > 0 || parsed.cutoffs.length === 0}
              >
                {importing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                Import
              </Button>
              {progress && <p className="text-sm text-muted-foreground" role="status">{progress}</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-display">Data in the database</CardTitle>
            </CardHeader>
            <CardContent>
              {roundsQuery.isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
              ) : !roundsQuery.data?.length ? (
                <p className="text-sm text-muted-foreground">No cutoffs imported yet.</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {roundsQuery.data.map((r) => (
                    <li key={`${r.year}-${r.round}`} className="flex justify-between">
                      <span>
                        {r.year} · {ROUND_LABELS[r.round] ?? r.round}
                      </span>
                      <span className="tabular-nums text-muted-foreground">{r.rows.toLocaleString("en-IN")} ranks</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </section>
    </Layout>
  );
};

export default Admin;
