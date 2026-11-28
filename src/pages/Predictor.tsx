import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Bookmark, BookmarkCheck, ExternalLink, Info, Loader2, MapPin, MessageSquare, Search, Target } from "lucide-react";
import { toast } from "sonner";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { NativeSelect } from "@/components/ui/native-select";
import { CategoryPicker } from "@/components/predictor/CategoryPicker";
import { NotConnectedNotice } from "@/components/NotConnectedNotice";
import { useAuth } from "@/contexts/AuthContext";
import { isSupabaseConfigured } from "@/lib/supabase";
import { defaultRound, fetchCutoffs, fetchRounds, fetchSavedOptions, removeOption, saveOption } from "@/lib/data";
import { CHANCE_LABELS, predict, type Chance, type Prediction } from "@/lib/predictor";
import { describeCategory, eligibleCategories, ROUND_LABELS } from "@/lib/kcet";

const CHANCE_STYLE: Record<Chance, string> = {
  safe: "bg-success/15 text-success border-success/30",
  likely: "bg-primary/10 text-primary border-primary/30",
  reach: "bg-accent/15 text-accent-foreground border-accent/40",
};

interface Query {
  rank: number;
  category: string;
  branches: string[];
  city: string;
  year: number;
  round: string;
}

const Predictor = () => {
  const [params, setParams] = useSearchParams();
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();

  const [rank, setRank] = useState(params.get("rank") ?? "");
  const [category, setCategory] = useState(params.get("category") ?? "GM");
  const [branches, setBranches] = useState(params.get("branches") ?? "");
  const [city, setCity] = useState(params.get("city") ?? "");
  const [roundKey, setRoundKey] = useState(params.get("round") ?? "");
  const [submitted, setSubmitted] = useState<Query | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Prefill from the student's profile once it loads.
  useEffect(() => {
    if (!profile || params.get("rank")) return;
    if (profile.kcet_rank) setRank(String(profile.kcet_rank));
    if (profile.category) setCategory(profile.category);
    if (profile.preferred_branches?.length) setBranches(profile.preferred_branches.join(", "));
  }, [profile, params]);

  const roundsQuery = useQuery({ queryKey: ["rounds"], queryFn: fetchRounds, enabled: isSupabaseConfigured });
  const rounds = roundsQuery.data ?? [];
  useEffect(() => {
    if (!roundKey && rounds.length) {
      const d = defaultRound(rounds);
      if (d) setRoundKey(`${d.year}-${d.round}`);
    }
  }, [rounds, roundKey]);

  const cutoffsQuery = useQuery({
    queryKey: ["cutoffs", submitted?.year, submitted?.round, submitted?.category],
    queryFn: () => fetchCutoffs(submitted!.year, submitted!.round, eligibleCategories(submitted!.category)),
    enabled: Boolean(submitted),
    staleTime: 10 * 60_000,
  });

  const savedQuery = useQuery({ queryKey: ["saved-options"], queryFn: fetchSavedOptions, enabled: Boolean(user) });
  const savedKeys = useMemo(
    () => new Set((savedQuery.data ?? []).map((s) => `${s.college_code}|${s.branch_code}`)),
    [savedQuery.data],
  );

  const results = useMemo<Prediction[]>(() => {
    if (!submitted || !cutoffsQuery.data) return [];
    return predict(cutoffsQuery.data, submitted);
  }, [submitted, cutoffsQuery.data]);

  const byChance = useMemo(() => {
    const groups: Record<Chance, Prediction[]> = { safe: [], likely: [], reach: [] };
    for (const r of results) groups[r.chance].push(r);
    return groups;
  }, [results]);

  // Re-run automatically when arriving with ?rank= in the URL.
  useEffect(() => {
    if (params.get("rank") && roundKey && !submitted) runPrediction();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundKey]);

  function runPrediction(e?: React.FormEvent) {
    e?.preventDefault();
    setFormError(null);
    const r = Number(rank.replace(/,/g, ""));
    if (!Number.isInteger(r) || r < 1 || r > 500000) {
      setFormError("Enter your KCET engineering rank as a whole number, e.g. 12450.");
      return;
    }
    const [y, rd] = roundKey.split("-");
    if (!y || !rd) {
      setFormError("No cutoff data is loaded yet.");
      return;
    }
    const q: Query = {
      rank: r,
      category,
      branches: branches.split(",").map((b) => b.trim()).filter(Boolean),
      city: city.trim(),
      year: Number(y),
      round: rd,
    };
    setSubmitted(q);
    const next = new URLSearchParams({ rank: String(r), category, round: roundKey });
    if (q.branches.length) next.set("branches", q.branches.join(","));
    if (q.city) next.set("city", q.city);
    setParams(next, { replace: true });
  }

  async function toggleSave(p: Prediction) {
    if (!user) {
      toast.info("Log in to save colleges to your shortlist.");
      return;
    }
    const key = `${p.college_code}|${p.branch_code}`;
    try {
      if (savedKeys.has(key)) {
        await removeOption(p.college_code, p.branch_code);
        toast.success("Removed from your shortlist.");
      } else {
        await saveOption(user.id, p.college_code, p.branch_code);
        toast.success("Saved to your shortlist.");
      }
      await queryClient.invalidateQueries({ queryKey: ["saved-options"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't update your shortlist.");
    }
  }

  return (
    <Layout>
      <section className="pt-24 pb-12 gradient-hero">
        <div className="container mx-auto px-4 max-w-3xl text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <Target className="h-12 w-12 mx-auto text-accent mb-4" aria-hidden />
            <h1 className="font-display text-4xl md:text-5xl font-bold text-primary-foreground mb-4">College Predictor</h1>
            <p className="text-primary-foreground/80 text-lg">
              Enter your KCET rank and category to see which colleges and branches closed at or after your rank
              in the last counselling round.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-12 bg-muted/30">
        <div className="container mx-auto px-4 grid gap-8 lg:grid-cols-[360px_1fr]">
          <Card variant="elevated" className="h-fit lg:sticky lg:top-24">
            <CardHeader>
              <CardTitle className="font-display">Your details</CardTitle>
              <CardDescription>Predictions use official KEA closing ranks.</CardDescription>
            </CardHeader>
            <CardContent>
              {!isSupabaseConfigured ? (
                <NotConnectedNotice feature="The predictor" />
              ) : (
                <form onSubmit={runPrediction} className="space-y-4" noValidate>
                  <div className="space-y-2">
                    <Label htmlFor="rank">KCET engineering rank</Label>
                    <Input id="rank" inputMode="numeric" value={rank} onChange={(e) => setRank(e.target.value)} placeholder="e.g. 12450" />
                  </div>
                  <CategoryPicker value={category} onChange={setCategory} />
                  <p className="text-xs text-muted-foreground">
                    Checked columns: {eligibleCategories(category).join(", ")} ({describeCategory(category)})
                  </p>
                  <div className="space-y-2">
                    <Label htmlFor="branches">Branches (optional)</Label>
                    <Input id="branches" value={branches} onChange={(e) => setBranches(e.target.value)} placeholder="e.g. CS, Electronics, AI" />
                    <p className="text-xs text-muted-foreground">Comma-separated branch codes or words in the branch name.</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="city">City (optional)</Label>
                    <Input id="city" value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Bengaluru" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="round">Cutoff data</Label>
                    <NativeSelect id="round" value={roundKey} onChange={(e) => setRoundKey(e.target.value)} disabled={!rounds.length}>
                      {!rounds.length && <option value="">{roundsQuery.isLoading ? "Loading…" : "No data imported yet"}</option>}
                      {rounds.map((r) => (
                        <option key={`${r.year}-${r.round}`} value={`${r.year}-${r.round}`}>
                          {r.year} · {ROUND_LABELS[r.round] ?? r.round}
                        </option>
                      ))}
                    </NativeSelect>
                  </div>
                  {formError && (
                    <p role="alert" className="text-sm font-medium text-destructive">
                      {formError}
                    </p>
                  )}
                  <Button type="submit" variant="hero" className="w-full" disabled={cutoffsQuery.isFetching}>
                    {cutoffsQuery.isFetching ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                    Find colleges
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>

          <div className="space-y-6">
            {!submitted ? (
              <Card className="border-dashed">
                <CardContent className="py-16 text-center text-muted-foreground">
                  Your matching colleges will appear here.
                </CardContent>
              </Card>
            ) : cutoffsQuery.isError ? (
              <Card>
                <CardContent className="py-10 text-center text-destructive">
                  Couldn't load cutoffs: {(cutoffsQuery.error as Error).message}
                </CardContent>
              </Card>
            ) : cutoffsQuery.isLoading ? (
              <div className="flex justify-center py-16" role="status" aria-label="Loading results">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-muted-foreground">
                    <span className="font-semibold text-foreground">{results.length}</span> options for rank{" "}
                    <span className="font-semibold text-foreground">{submitted.rank.toLocaleString("en-IN")}</span> ({submitted.category}),
                    based on {submitted.year} {ROUND_LABELS[submitted.round] ?? submitted.round}.
                  </p>
                  <Link to={`/counsellor?rank=${submitted.rank}&category=${submitted.category}`}>
                    <Button variant="outline" size="sm">
                      <MessageSquare className="mr-2 h-4 w-4" />
                      Ask the AI counsellor
                    </Button>
                  </Link>
                </div>

                <Tabs defaultValue="safe">
                  <TabsList className="grid grid-cols-3 w-full">
                    {(Object.keys(CHANCE_LABELS) as Chance[]).map((c) => (
                      <TabsTrigger key={c} value={c}>
                        {CHANCE_LABELS[c].label} ({byChance[c].length})
                      </TabsTrigger>
                    ))}
                  </TabsList>
                  {(Object.keys(CHANCE_LABELS) as Chance[]).map((c) => (
                    <TabsContent key={c} value={c} className="space-y-3 mt-4">
                      <p className="text-sm text-muted-foreground">{CHANCE_LABELS[c].hint}</p>
                      {byChance[c].length === 0 ? (
                        <Card className="border-dashed">
                          <CardContent className="py-10 text-center text-muted-foreground">No options in this group.</CardContent>
                        </Card>
                      ) : (
                        byChance[c].map((p) => {
                          const saved = savedKeys.has(`${p.college_code}|${p.branch_code}`);
                          return (
                            <Card key={`${p.college_code}-${p.branch_code}`} className="p-4">
                              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                                <div className="flex-1 min-w-0">
                                  <div className="flex flex-wrap items-center gap-2 mb-1">
                                    <h3 className="font-semibold text-foreground">{p.college_name}</h3>
                                    <span className="text-xs text-muted-foreground">{p.college_code}</span>
                                    {p.type && <Badge variant="secondary">{p.type}</Badge>}
                                  </div>
                                  <p className="text-sm text-foreground">
                                    {p.branch_name} <span className="text-muted-foreground">({p.branch_code})</span>
                                  </p>
                                  {p.city && (
                                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                                      <MapPin className="h-3 w-3" aria-hidden />
                                      {p.city}
                                    </p>
                                  )}
                                </div>
                                <div className="flex items-center gap-3 sm:text-right">
                                  <div>
                                    <div className="text-xs text-muted-foreground">Closing rank ({p.category})</div>
                                    <div className="font-display text-lg font-bold">{p.closing_rank.toLocaleString("en-IN")}</div>
                                  </div>
                                  <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${CHANCE_STYLE[p.chance]}`}>
                                    {CHANCE_LABELS[p.chance].label}
                                  </span>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => void toggleSave(p)}
                                    aria-label={saved ? "Remove from shortlist" : "Save to shortlist"}
                                  >
                                    {saved ? <BookmarkCheck className="h-5 w-5 text-primary" /> : <Bookmark className="h-5 w-5" />}
                                  </Button>
                                  {p.website && (
                                    <a href={p.website} target="_blank" rel="noopener noreferrer" aria-label={`${p.college_name} website`}>
                                      <ExternalLink className="h-4 w-4 text-muted-foreground hover:text-foreground" />
                                    </a>
                                  )}
                                </div>
                              </div>
                            </Card>
                          );
                        })
                      )}
                    </TabsContent>
                  ))}
                </Tabs>

                <p className="flex gap-2 text-xs text-muted-foreground">
                  <Info className="h-4 w-4 shrink-0" aria-hidden />
                  Closing ranks change every year, so these are estimates from past allotments, not a guarantee of a seat.
                  Always confirm on the official KEA website before option entry.
                </p>
              </>
            )}
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default Predictor;
