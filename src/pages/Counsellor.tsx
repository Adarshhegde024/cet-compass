import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Bot, Loader2, Send, User } from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { requireSupabase } from "@/lib/supabase";
import { defaultRound, fetchCutoffs, fetchRounds } from "@/lib/data";
import { predict } from "@/lib/predictor";
import { eligibleCategories, ROUND_LABELS } from "@/lib/kcet";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const SUGGESTIONS = [
  "Which of my options should I put first in option entry?",
  "What documents do I need for document verification?",
  "What's the difference between choice 1, 2, 3 and 4 after allotment?",
  "Should I accept my Round 1 seat or wait for Round 2?",
];

const Counsellor = () => {
  const [params] = useSearchParams();
  const { profile } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const rank = Number(params.get("rank")) || profile?.kcet_rank || null;
  const category = params.get("category") || profile?.category || null;
  const branches = useMemo(() => profile?.preferred_branches ?? [], [profile]);

  const roundsQuery = useQuery({ queryKey: ["rounds"], queryFn: fetchRounds });
  const round = defaultRound(roundsQuery.data ?? []);
  const cutoffsQuery = useQuery({
    queryKey: ["cutoffs", round?.year, round?.round, category],
    queryFn: () => fetchCutoffs(round!.year, round!.round, eligibleCategories(category!)),
    enabled: Boolean(round && rank && category),
    staleTime: 10 * 60_000,
  });

  const context = useMemo(() => {
    const preds =
      rank && category && cutoffsQuery.data ? predict(cutoffsQuery.data, { rank, category, branches }).slice(0, 40) : [];
    return {
      rank,
      category,
      branches,
      data_round: round ? `${round.year} ${ROUND_LABELS[round.round] ?? round.round}` : null,
      predictions: preds.map((p) => ({
        college: `${p.college_name} (${p.college_code})`,
        branch: p.branch_name,
        category: p.category,
        closing_rank: p.closing_rank,
        chance: p.chance,
      })),
    };
  }, [rank, category, branches, cutoffsQuery.data, round]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending]);

  async function send(text: string) {
    const question = text.trim();
    if (!question || sending) return;
    setError(null);
    const next: Message[] = [...messages, { role: "user", content: question }];
    setMessages(next);
    setInput("");
    setSending(true);
    try {
      const { data, error: err } = await requireSupabase().functions.invoke<{ reply?: string; error?: string }>("counsellor", {
        body: { messages: next, context },
      });
      if (err) {
        let detail = err.message;
        try {
          const ctxBody = await (err as { context?: Response }).context?.json();
          if (ctxBody?.error) detail = ctxBody.error;
        } catch {
          /* keep the generic message */
        }
        throw new Error(detail);
      }
      setMessages([...next, { role: "assistant", content: data?.reply ?? data?.error ?? "No answer." }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The counsellor couldn't answer right now.");
      setMessages(messages);
      setInput(question);
    } finally {
      setSending(false);
    }
  }

  return (
    <Layout>
      <section className="pt-24 pb-8 bg-gradient-to-b from-primary/5 via-background to-muted/20 border-b border-border/40">
        <div className="container mx-auto px-4 max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            Real-Time AI Counselling Assistant
          </div>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground flex items-center gap-3">
            <Bot className="h-8 w-8 text-primary" aria-hidden />
            KCET AI Counsellor
          </h1>
          <p className="text-muted-foreground text-sm md:text-base leading-relaxed">
            Ask any question about KCET document verification, fees, choice rounds (1/2/3/4), and option ordering.
            {rank && category
              ? ` Grounded with your rank (${rank.toLocaleString("en-IN")}, Category ${category})${context.predictions.length ? ` and ${context.predictions.length} predicted college options` : ""}.`
              : " Tip: Save your rank on the dashboard for personalized admission advice."}
          </p>
        </div>
      </section>

      <section className="py-8 bg-muted/30 min-h-[60vh]">
        <div className="container mx-auto px-4 max-w-3xl">
          <Card variant="elevated">
            <CardContent className="p-4 md:p-6">
              <div className="space-y-4 max-h-[55vh] overflow-y-auto pr-1" aria-live="polite">
                {messages.length === 0 && (
                  <div className="space-y-3">
                    <p className="text-sm text-muted-foreground">Try one of these:</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {SUGGESTIONS.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => void send(s)}
                          className="text-left text-sm rounded-lg border p-3 hover:bg-muted transition-colors"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {messages.map((m, i) => (
                  <div key={i} className={`flex gap-3 ${m.role === "user" ? "justify-end" : ""}`}>
                    {m.role === "assistant" && <Bot className="h-6 w-6 shrink-0 text-primary mt-1" aria-hidden />}
                    <div
                      className={`rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap max-w-[85%] ${
                        m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"
                      }`}
                    >
                      {m.content}
                    </div>
                    {m.role === "user" && <User className="h-6 w-6 shrink-0 text-muted-foreground mt-1" aria-hidden />}
                  </div>
                ))}
                {sending && (
                  <div className="flex gap-3 items-center text-muted-foreground text-sm" role="status">
                    <Loader2 className="h-4 w-4 animate-spin" /> Thinking…
                  </div>
                )}
                <div ref={endRef} />
              </div>

              {error && (
                <p role="alert" className="mt-4 text-sm font-medium text-destructive">
                  {error}
                </p>
              )}

              <form
                className="mt-4 flex gap-2 items-end"
                onSubmit={(e) => {
                  e.preventDefault();
                  void send(input);
                }}
              >
                <label htmlFor="question" className="sr-only">
                  Your question
                </label>
                <Textarea
                  id="question"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void send(input);
                    }
                  }}
                  placeholder="Ask a question about KCET counselling…"
                  rows={2}
                  maxLength={2000}
                  className="resize-none"
                />
                <Button type="submit" variant="hero" size="icon" disabled={sending || !input.trim()} aria-label="Send">
                  <Send className="h-4 w-4" />
                </Button>
              </form>
              <p className="mt-3 text-xs text-muted-foreground">
                AI answers can be wrong. Check dates, fees and rules on the official KEA website.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>
    </Layout>
  );
};

export default Counsellor;
