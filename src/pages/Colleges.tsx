import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Building2, MapPin, GraduationCap, ExternalLink, Search, Filter, Loader2 } from "lucide-react";
import { NotConnectedNotice } from "@/components/NotConnectedNotice";
import { isSupabaseConfigured } from "@/lib/supabase";
import { defaultRound, fetchColleges, fetchGmCutoffs, fetchRounds, type College } from "@/lib/data";
import { ROUND_LABELS } from "@/lib/kcet";
import { Layout } from "@/components/layout/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

const TYPES = ["Government", "Aided", "Private", "University", "Autonomous"];

interface CollegeCard extends College {
  branches: { code: string; name: string; gm: number | null }[];
}

const Colleges = () => {
  const [params] = useSearchParams();
  // Homepage city links arrive as /colleges?city=Mysuru
  const [searchTerm, setSearchTerm] = useState(params.get("city") ?? params.get("q") ?? "");
  const [selectedType, setSelectedType] = useState<string | null>(null);

  const roundsQuery = useQuery({ queryKey: ["rounds"], queryFn: fetchRounds, enabled: isSupabaseConfigured });
  const round = defaultRound(roundsQuery.data ?? []);
  const collegesQuery = useQuery({ queryKey: ["colleges"], queryFn: fetchColleges, enabled: isSupabaseConfigured });
  const gmQuery = useQuery({
    queryKey: ["cutoffs-gm", round?.year, round?.round],
    queryFn: () => fetchGmCutoffs(round!.year, round!.round),
    enabled: Boolean(round),
    staleTime: 10 * 60_000,
  });

  const cards = useMemo<CollegeCard[]>(() => {
    const branchMap = new Map<string, Map<string, { code: string; name: string; gm: number | null }>>();
    for (const r of gmQuery.data ?? []) {
      const m = branchMap.get(r.college_code) ?? new Map();
      m.set(r.branch_code, { code: r.branch_code, name: r.branch_name, gm: r.closing_rank });
      branchMap.set(r.college_code, m);
    }
    return (collegesQuery.data ?? []).map((c) => ({
      ...c,
      branches: [...(branchMap.get(c.code)?.values() ?? [])].sort((a, b) => (a.gm ?? Infinity) - (b.gm ?? Infinity)),
    }));
  }, [collegesQuery.data, gmQuery.data]);

  const filteredColleges = cards.filter((college) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      college.name.toLowerCase().includes(q) ||
      (college.city ?? "").toLowerCase().includes(q) ||
      college.code.toLowerCase().includes(q);
    const matchesType = !selectedType || college.type === selectedType;
    return matchesSearch && matchesType;
  });

  const loading = collegesQuery.isLoading || roundsQuery.isLoading;

  return (
    <Layout>
      {/* Hero */}
      <section className="pt-24 pb-16 gradient-hero">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-3xl mx-auto text-center"
          >
            <h1 className="font-display text-4xl md:text-5xl font-bold text-primary-foreground mb-6">
              Explore Engineering Colleges
            </h1>
            <p className="text-primary-foreground/80 text-lg mb-8">
              Browse Karnataka engineering colleges and their branch-wise General Merit
              closing ranks from the latest KCET counselling round.
            </p>
            
            {/* Search Bar */}
            <div className="relative max-w-xl mx-auto">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search by college name, code or city..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-12 h-14 text-lg bg-card/90 backdrop-blur-sm border-0 shadow-lg"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Filters */}
      <section className="py-6 bg-background border-b sticky top-16 z-40">
        <div className="container mx-auto px-4">
          <div className="flex items-center gap-4 overflow-x-auto pb-2">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Filter className="h-4 w-4" />
              <span className="text-sm font-medium">Filter:</span>
            </div>
            <Button
              variant={selectedType === null ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedType(null)}
            >
              All
            </Button>
            {TYPES.map((t) => (
              <Button
                key={t}
                variant={selectedType === t ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedType(t)}
              >
                {t}
              </Button>
            ))}
          </div>
        </div>
      </section>

      {/* College Grid */}
      <section className="py-12 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <p className="text-muted-foreground">
              Showing <span className="font-semibold text-foreground">{filteredColleges.length}</span> colleges
              {round && (
                <>
                  {" "}· GM closing ranks from {round.year} {ROUND_LABELS[round.round] ?? round.round}
                </>
              )}
            </p>
          </div>

          {!isSupabaseConfigured && <NotConnectedNotice feature="The college list" />}
          {loading && (
            <div className="flex justify-center py-16" role="status" aria-label="Loading colleges">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          )}
          {collegesQuery.isError && (
            <p className="text-center text-destructive py-8">Couldn't load colleges: {(collegesQuery.error as Error).message}</p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredColleges.map((college, index) => (
              <motion.div
                key={college.code}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: Math.min(index, 12) * 0.04 }}
              >
                <Card variant="feature" className="h-full flex flex-col">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <CardTitle className="text-lg leading-tight mb-2">
                          {college.name}
                        </CardTitle>
                        <div className="flex items-center gap-2 text-muted-foreground text-sm">
                          <MapPin className="h-4 w-4" />
                          {college.city ?? "—"} · {college.code}
                        </div>
                      </div>
                      {college.type && (
                        <Badge variant={college.type === "Government" ? "default" : "secondary"}>{college.type}</Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1 flex flex-col">
                    {/* Branches with GM closing rank */}
                    <div className="mb-4">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                        <GraduationCap className="h-4 w-4" />
                        Branches · GM closing rank
                      </div>
                      {college.branches.length === 0 ? (
                        <p className="text-xs text-muted-foreground">No cutoff data for this round.</p>
                      ) : (
                        <ul className="space-y-1">
                          {college.branches.slice(0, 5).map((b) => (
                            <li key={b.code} className="flex justify-between gap-3 text-sm">
                              <span className="truncate" title={b.name}>{b.name}</span>
                              <span className="font-medium tabular-nums">{b.gm?.toLocaleString("en-IN") ?? "—"}</span>
                            </li>
                          ))}
                          {college.branches.length > 5 && (
                            <li className="text-xs text-primary">+{college.branches.length - 5} more branches</li>
                          )}
                        </ul>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="mt-auto pt-4 border-t">
                      {college.website ? (
                      <a
                        href={college.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full"
                      >
                        <Button variant="outline" size="sm" className="w-full">
                          <ExternalLink className="h-4 w-4 mr-2" />
                          Visit Website
                        </Button>
                      </a>
                      ) : (
                        <p className="text-xs text-muted-foreground text-center">Website not listed</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* Empty State */}
          {!loading && isSupabaseConfigured && filteredColleges.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-16"
            >
              <Building2 className="h-16 w-16 text-muted-foreground/50 mx-auto mb-4" />
              <h3 className="font-display text-xl font-bold text-foreground mb-2">
                No colleges found
              </h3>
              <p className="text-muted-foreground">
                {cards.length === 0 ? "College data hasn't been imported yet." : "Try adjusting your search or filters"}
              </p>
            </motion.div>
          )}
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
          >
            <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground mb-4">
              Need Personalized Recommendations?
            </h2>
            <p className="text-muted-foreground text-lg mb-6 max-w-2xl mx-auto">
              Enter your rank and category to see the colleges and branches you can realistically get.
            </p>
            <Link to="/predictor">
              <Button variant="hero" size="lg">
                Get Smart Recommendations
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>
    </Layout>
  );
};

export default Colleges;
