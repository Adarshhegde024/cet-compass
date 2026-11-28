// Supabase Edge Function: AI counsellor backed by Google Gemini.
//
// Deploy:   supabase functions deploy counsellor
// Secrets:  supabase secrets set GEMINI_API_KEY=...  [GEMINI_MODEL=gemini-flash-latest]
//
// Only signed-in users can call it (Supabase verifies the JWT before this code runs).
// The API key never reaches the browser.

const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY") ?? "";
const GEMINI_MODEL = Deno.env.get("GEMINI_MODEL") ?? "gemini-flash-latest";
const ALLOWED_ORIGIN = Deno.env.get("ALLOWED_ORIGIN") ?? "*";

const MAX_MESSAGES = 20;
const MAX_CHARS = 2000;

const corsHeaders = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface PredictionSummary {
  college: string;
  branch: string;
  category: string;
  closing_rank: number;
  chance: string;
}

interface StudentContext {
  rank?: number | null;
  category?: string | null;
  branches?: string[];
  data_round?: string | null;
  predictions?: PredictionSummary[];
}

const SYSTEM_PROMPT = `You are CET Navigator's counselling assistant for Karnataka CET (KCET) engineering admissions.
Help students understand KEA counselling: document verification, option entry, seat allotment rounds,
choices (accept/upgrade/reject), fees, reservation categories (GM, 1, 2A, 2B, 3A, 3B, SC, ST with G/K/R/H quotas)
and how to order options.

Rules:
- Use ONLY the cutoff numbers given in the "Student data" section. Never invent closing ranks, fees,
  dates, seat counts or placement figures. If you don't have a number, say so and point to the official
  KEA website (cetonline.karnataka.gov.in/kea).
- Dates and rules change every year; tell students to confirm deadlines on the KEA website.
- Be concise and practical. Use short paragraphs or bullet lists. Answer in the student's language
  (English or Kannada) if they write in it.
- Stay on admissions and college choice. Politely decline unrelated requests.`;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

function describeContext(ctx: StudentContext | undefined): string {
  if (!ctx) return "No student data provided.";
  const lines: string[] = [];
  if (ctx.rank) lines.push(`KCET rank: ${ctx.rank}`);
  if (ctx.category) lines.push(`Category: ${ctx.category}`);
  if (ctx.branches?.length) lines.push(`Preferred branches: ${ctx.branches.slice(0, 10).join(", ")}`);
  if (ctx.predictions?.length) {
    lines.push(`Matching options from ${ctx.data_round ?? "the latest round"} (college | branch | category | closing rank | chance):`);
    for (const p of ctx.predictions.slice(0, 40)) {
      lines.push(`- ${p.college} | ${p.branch} | ${p.category} | ${p.closing_rank} | ${p.chance}`);
    }
  }
  return lines.length ? lines.join("\n").slice(0, 8000) : "No student data provided.";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!GEMINI_API_KEY) return json({ error: "The AI counsellor isn't configured yet (missing GEMINI_API_KEY)." }, 503);

  let body: { messages?: ChatMessage[]; context?: StudentContext };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON body." }, 400);
  }

  const messages = (body.messages ?? [])
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-MAX_MESSAGES)
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));
  if (!messages.length || messages[messages.length - 1].role !== "user") {
    return json({ error: "Send at least one question." }, 400);
  }

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: `${SYSTEM_PROMPT}\n\nStudent data:\n${describeContext(body.context)}` }] },
      contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
      generationConfig: { maxOutputTokens: 1024 },
    }),
  });

  if (!res.ok) {
    console.error("Gemini error", res.status, await res.text());
    return json({ error: res.status === 429 ? "The counsellor is busy right now. Please try again in a minute." : "The counsellor couldn't answer right now." }, 502);
  }

  const data = await res.json();
  const reply: string = (data?.candidates?.[0]?.content?.parts ?? [])
    .map((p: { text?: string }) => p.text ?? "")
    .join("")
    .trim();

  return json({ reply: reply || "Sorry, I couldn't come up with an answer. Try rephrasing your question." });
});
