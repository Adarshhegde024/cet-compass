// Supabase Edge Function: Real-Time AI Counsellor
//
// Supports high-speed, real-time AI providers:
// 1. Groq (Meta Llama 3.3 70B Versatile - ultra-fast real-time responses & free tier at console.groq.com)
// 2. OpenAI (GPT-4o-mini / GPT-4o - standard industry model)
// 3. DeepSeek / OpenRouter / Custom OpenAI-compatible endpoint
//
// Deploy:  npx supabase functions deploy counsellor
// Secrets: npx supabase secrets set GROQ_API_KEY=gsk_...
//      OR: npx supabase secrets set OPENAI_API_KEY=sk-...

const GROQ_API_KEY = Deno.env.get("GROQ_API_KEY") ?? "";
const GROQ_MODEL = Deno.env.get("GROQ_MODEL") ?? "llama-3.3-70b-versatile";

const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY") ?? "";
const OPENAI_MODEL = Deno.env.get("OPENAI_MODEL") ?? "gpt-4o-mini";

const DEEPSEEK_API_KEY = Deno.env.get("DEEPSEEK_API_KEY") ?? "";
const DEEPSEEK_MODEL = Deno.env.get("DEEPSEEK_MODEL") ?? "deepseek-chat";

const AI_API_KEY = Deno.env.get("AI_API_KEY") ?? "";
const AI_BASE_URL = Deno.env.get("AI_BASE_URL") ?? "https://api.groq.com/openai/v1";
const AI_MODEL = Deno.env.get("AI_MODEL") ?? "llama-3.3-70b-versatile";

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
  role: "user" | "assistant" | "system";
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

const SYSTEM_PROMPT = `You are CET Navigator's friendly and professional counselling assistant for Karnataka Common Entrance Test (KCET) engineering admissions.
Help students and parents navigate KEA counselling:
- Document verification procedures, study certificates, income/caste certificates, Kannada medium, rural, and HK quota.
- Online option entry priority strategy (order colleges by preference, not by cutoff).
- Seat allotment rounds (Round 1, Round 2, Round 3 / Mop-up) and the 4 choice options (Choice 1: Accept & Join, Choice 2: Accept & Upgrade, Choice 3: Reject & Upgrade, Choice 4: Quit).
- Government vs. private engineering college fee structures and quotas.

Rules:
1. Always base college cutoff suggestions on the provided "Student data" section. Never invent closing ranks or seat counts.
2. If cutoff data is not present for a specific college/branch, politely say so and recommend checking the official KEA website (cetonline.karnataka.gov.in/kea).
3. Be warm, empathetic, and encouraging. Use concise paragraphs or bullet points.
4. You can answer in English or Kannada if the student asks in Kannada.
5. Remind students that cutoffs change annually and official dates must always be verified on KEA's notification board.`;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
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

  let body: { messages?: ChatMessage[]; context?: StudentContext };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON body." }, 400);
  }

  const rawMessages = (body.messages ?? [])
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-MAX_MESSAGES)
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));

  if (!rawMessages.length || rawMessages[rawMessages.length - 1].role !== "user") {
    return json({ error: "Send at least one question." }, 400);
  }

  const systemInstruction = `${SYSTEM_PROMPT}\n\nStudent data:\n${describeContext(body.context)}`;

  // 1. Check for Groq (Fastest real-time inference with Meta Llama 3.3 70B)
  if (GROQ_API_KEY) {
    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: GROQ_MODEL,
          messages: [{ role: "system", content: systemInstruction }, ...rawMessages],
          max_tokens: 1024,
          temperature: 0.4,
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        console.error("Groq API error", res.status, errText);
        return json({ error: res.status === 429 ? "The counsellor is busy right now. Please try again in a moment." : "The counsellor could not answer right now." }, 502);
      }

      const data = await res.json();
      const reply = data?.choices?.[0]?.message?.content?.trim();
      return json({ reply: reply || "I couldn't generate a reply. Please try rephrasing your question." });
    } catch (e) {
      console.error("Groq fetch error:", e);
      return json({ error: "Failed to connect to the AI service." }, 502);
    }
  }

  // 2. Check for OpenAI (GPT-4o-mini / GPT-4o)
  if (OPENAI_API_KEY) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: OPENAI_MODEL,
          messages: [{ role: "system", content: systemInstruction }, ...rawMessages],
          max_tokens: 1024,
          temperature: 0.4,
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        console.error("OpenAI error", res.status, errText);
        return json({ error: res.status === 429 ? "The counsellor is busy right now. Please try again in a moment." : "The counsellor could not answer right now." }, 502);
      }

      const data = await res.json();
      const reply = data?.choices?.[0]?.message?.content?.trim();
      return json({ reply: reply || "I couldn't generate a reply. Please try rephrasing your question." });
    } catch (e) {
      console.error("OpenAI fetch error:", e);
      return json({ error: "Failed to connect to OpenAI service." }, 502);
    }
  }

  // 3. Check for DeepSeek
  if (DEEPSEEK_API_KEY) {
    try {
      const res = await fetch("https://api.deepseek.com/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${DEEPSEEK_API_KEY}`,
        },
        body: JSON.stringify({
          model: DEEPSEEK_MODEL,
          messages: [{ role: "system", content: systemInstruction }, ...rawMessages],
          max_tokens: 1024,
          temperature: 0.4,
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        console.error("DeepSeek error", res.status, errText);
        return json({ error: "The counsellor could not answer right now." }, 502);
      }

      const data = await res.json();
      const reply = data?.choices?.[0]?.message?.content?.trim();
      return json({ reply: reply || "I couldn't generate a reply. Please try rephrasing your question." });
    } catch (e) {
      console.error("DeepSeek fetch error:", e);
      return json({ error: "Failed to connect to DeepSeek service." }, 502);
    }
  }

  // 4. Check for Generic OpenAI-Compatible API (e.g. OpenRouter)
  if (AI_API_KEY) {
    try {
      const endpoint = AI_BASE_URL.endsWith("/chat/completions") ? AI_BASE_URL : `${AI_BASE_URL}/chat/completions`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${AI_API_KEY}`,
        },
        body: JSON.stringify({
          model: AI_MODEL,
          messages: [{ role: "system", content: systemInstruction }, ...rawMessages],
          max_tokens: 1024,
          temperature: 0.4,
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        console.error("AI Provider error", res.status, errText);
        return json({ error: "The counsellor could not answer right now." }, 502);
      }

      const data = await res.json();
      const reply = data?.choices?.[0]?.message?.content?.trim();
      return json({ reply: reply || "I couldn't generate a reply. Please try rephrasing your question." });
    } catch (e) {
      console.error("Custom AI fetch error:", e);
      return json({ error: "Failed to connect to AI service." }, 502);
    }
  }

  // 5. Fallback to Gemini if legacy key is present
  if (GEMINI_API_KEY) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_API_KEY },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: rawMessages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
          generationConfig: { maxOutputTokens: 1024 },
        }),
      });

      if (!res.ok) {
        console.error("Gemini error", res.status, await res.text());
        return json({ error: "The counsellor couldn't answer right now." }, 502);
      }

      const data = await res.json();
      const reply = (data?.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? "").join("").trim();
      return json({ reply: reply || "Sorry, I couldn't come up with an answer. Try rephrasing your question." });
    } catch (e) {
      console.error("Gemini fetch error:", e);
      return json({ error: "Failed to connect to Gemini service." }, 502);
    }
  }

  // No key configured
  return json(
    {
      error:
        "The AI counsellor is not configured yet. Please set GROQ_API_KEY (from console.groq.com) or OPENAI_API_KEY in your Supabase secrets.",
    },
    503,
  );
});
