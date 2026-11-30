import { requireSupabase } from "./supabase";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface PredictionSummary {
  college: string;
  branch: string;
  category: string;
  closing_rank: number;
  chance: string;
}

export interface StudentContext {
  rank?: number | null;
  category?: string | null;
  branches?: string[];
  data_round?: string | null;
  predictions?: PredictionSummary[];
}

/**
 * Ask the KCET AI counsellor a question.
 *
 * Always goes through the `counsellor` Supabase Edge Function, which holds the AI
 * provider key (GROQ_API_KEY / OPENAI_API_KEY / ...) as a server-side secret.
 * Never call an AI provider from the browser: anything in front-end code or a
 * VITE_ variable is visible to every visitor.
 */
export async function askCounsellor(messages: ChatMessage[], context?: StudentContext): Promise<string> {
  const { data, error } = await requireSupabase().functions.invoke<{ reply?: string; error?: string }>("counsellor", {
    body: { messages, context },
  });

  if (error) {
    let detail = "The counsellor couldn't answer right now. Please try again.";
    try {
      const body = await (error as { context?: Response }).context?.json();
      if (body?.error) detail = body.error;
    } catch {
      /* keep the generic message */
    }
    throw new Error(detail);
  }
  if (!data?.reply) throw new Error(data?.error ?? "The counsellor didn't return an answer. Please try again.");
  return data.reply;
}
