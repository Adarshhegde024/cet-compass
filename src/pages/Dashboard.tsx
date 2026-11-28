import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, Loader2, MapPin, MessageSquare, Save, ShieldCheck, Target, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CategoryPicker } from "@/components/predictor/CategoryPicker";
import { useAuth } from "@/contexts/AuthContext";
import { fetchSavedOptions, removeOption, updateProfile } from "@/lib/data";
import { describeCategory } from "@/lib/kcet";

const Dashboard = () => {
  const { user, profile, refreshProfile } = useAuth();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [rank, setRank] = useState("");
  const [category, setCategory] = useState("GM");
  const [branches, setBranches] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setName(profile.full_name ?? "");
    setRank(profile.kcet_rank ? String(profile.kcet_rank) : "");
    setCategory(profile.category ?? "GM");
    setBranches((profile.preferred_branches ?? []).join(", "));
  }, [profile]);

  const savedQuery = useQuery({ queryKey: ["saved-options"], queryFn: fetchSavedOptions, enabled: Boolean(user) });

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setError(null);
    const r = rank.trim() ? Number(rank.replace(/,/g, "")) : null;
    if (r !== null && (!Number.isInteger(r) || r < 1 || r > 500000)) {
      setError("Enter your rank as a whole number, or leave it empty.");
      return;
    }
    setSaving(true);
    try {
      await updateProfile(user.id, {
        full_name: name.trim() || null,
        kcet_rank: r,
        category,
        preferred_branches: branches.split(",").map((b) => b.trim()).filter(Boolean),
      });
      await refreshProfile();
      toast.success("Profile saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save your profile.");
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove(college: string, branch: string) {
    try {
      await removeOption(college, branch);
      await queryClient.invalidateQueries({ queryKey: ["saved-options"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't remove it.");
    }
  }

  const predictorLink = profile?.kcet_rank
    ? `/predictor?rank=${profile.kcet_rank}&category=${encodeURIComponent(profile.category ?? "GM")}` +
      (profile.preferred_branches?.length ? `&branches=${encodeURIComponent(profile.preferred_branches.join(","))}` : "")
    : "/predictor";

  const firstName = (profile?.full_name || user?.email || "").split(/[\s@]/)[0];

  return (
    <Layout>
      <section className="pt-24 pb-10 gradient-hero">
        <div className="container mx-auto px-4">
          <h1 className="font-display text-3xl md:text-4xl font-bold text-primary-foreground">
            {firstName ? `Hi, ${firstName}` : "Your dashboard"}
          </h1>
          <p className="text-primary-foreground/80 mt-2">
            Keep your rank and category here, then use the predictor and AI counsellor with one click.
          </p>
        </div>
      </section>

      <section className="py-10 bg-muted/30">
        <div className="container mx-auto px-4 grid gap-6 lg:grid-cols-3">
          <Card variant="elevated" className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="font-display">Your KCET details</CardTitle>
              <CardDescription>Used to prefill the predictor and to give the counsellor context.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="space-y-4" noValidate>
                <div className="space-y-2">
                  <Label htmlFor="dash-name">Full name</Label>
                  <Input id="dash-name" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dash-rank">KCET engineering rank</Label>
                  <Input id="dash-rank" inputMode="numeric" value={rank} onChange={(e) => setRank(e.target.value)} placeholder="Leave empty until results are out" />
                </div>
                <CategoryPicker value={category} onChange={setCategory} idPrefix="dash-cat" />
                <p className="text-xs text-muted-foreground">{describeCategory(category)}</p>
                <div className="space-y-2">
                  <Label htmlFor="dash-branches">Preferred branches</Label>
                  <Input id="dash-branches" value={branches} onChange={(e) => setBranches(e.target.value)} placeholder="e.g. CS, AI, Electronics" />
                </div>
                {error && (
                  <p role="alert" className="text-sm font-medium text-destructive">
                    {error}
                  </p>
                )}
                <Button type="submit" variant="hero" className="w-full" disabled={saving}>
                  {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  Save details
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="lg:col-span-2 space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <Link to={predictorLink}>
                <Card variant="feature" className="p-6 h-full">
                  <Target className="h-8 w-8 text-primary mb-3" aria-hidden />
                  <h2 className="font-display font-bold text-lg">Predict my colleges</h2>
                  <p className="text-sm text-muted-foreground">
                    {profile?.kcet_rank ? `Rank ${profile.kcet_rank.toLocaleString("en-IN")} · ${profile.category ?? "GM"}` : "Enter your rank to start"}
                  </p>
                </Card>
              </Link>
              <Link to="/counsellor">
                <Card variant="feature" className="p-6 h-full">
                  <MessageSquare className="h-8 w-8 text-primary mb-3" aria-hidden />
                  <h2 className="font-display font-bold text-lg">Ask the AI counsellor</h2>
                  <p className="text-sm text-muted-foreground">Questions about counselling rounds, documents or your options.</p>
                </Card>
              </Link>
            </div>

            {profile?.is_admin && (
              <Link to="/admin">
                <Card className="p-4 flex items-center gap-3">
                  <ShieldCheck className="h-5 w-5 text-primary" aria-hidden />
                  <span className="font-medium">Admin: import cutoff data</span>
                </Card>
              </Link>
            )}

            <Card variant="elevated">
              <CardHeader>
                <CardTitle className="font-display flex items-center gap-2">
                  <Bookmark className="h-5 w-5 text-primary" aria-hidden />
                  My shortlist
                </CardTitle>
                <CardDescription>Save options from the predictor to plan your option entry.</CardDescription>
              </CardHeader>
              <CardContent>
                {savedQuery.isLoading ? (
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                ) : !savedQuery.data?.length ? (
                  <p className="text-sm text-muted-foreground">Nothing saved yet. Use the bookmark button in the predictor.</p>
                ) : (
                  <ol className="divide-y">
                    {savedQuery.data.map((s, i) => (
                      <li key={`${s.college_code}-${s.branch_code}`} className="flex items-center gap-3 py-3">
                        <span className="w-6 text-sm text-muted-foreground tabular-nums">{i + 1}.</span>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{s.colleges?.name ?? s.college_code}</p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            {s.branch_code}
                            {s.colleges?.city && (
                              <>
                                {" · "}
                                <MapPin className="h-3 w-3" aria-hidden />
                                {s.colleges.city}
                              </>
                            )}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => void handleRemove(s.college_code, s.branch_code)}
                          aria-label={`Remove ${s.colleges?.name ?? s.college_code} ${s.branch_code}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </li>
                    ))}
                  </ol>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default Dashboard;
