import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

// Everything under src/ ships to the browser. AI provider keys must live only in
// Supabase Edge Function secrets, and the browser must never call providers directly.
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    return statSync(p).isDirectory() ? (f === "__tests__" ? [] : files(p)) : /\.(ts|tsx)$/.test(f) ? [p] : [];
  });
}

const SRC = path.resolve(__dirname, "../..");
const PATTERNS: [string, RegExp][] = [
  ["Groq key", /gsk_[A-Za-z0-9]{20,}/],
  ["OpenAI key", /sk-[A-Za-z0-9_-]{20,}/],
  ["Google API key", /AIza[0-9A-Za-z_-]{30,}/],
  ["base64 of a gsk_ key", /Z3NrX[A-Za-z0-9+/=]{20,}/],
  ["direct AI provider call", /api\.groq\.com|api\.openai\.com|api\.deepseek\.com|generativelanguage\.googleapis\.com/],
  ["VITE_ AI key", /VITE_(GROQ|OPENAI|GEMINI|DEEPSEEK)_API_KEY/],
];

describe("front-end code has no AI secrets", () => {
  for (const file of files(SRC)) {
    it(path.relative(SRC, file), () => {
      const text = readFileSync(file, "utf8");
      for (const [label, re] of PATTERNS) expect(re.test(text), `${label} found in ${file}`).toBe(false);
    });
  }
});
