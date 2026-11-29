# CET Navigator

A free KCET (Karnataka CET) counselling companion for engineering aspirants:

- **College predictor**: enter your rank and category and see *safe / likely / reach* college + branch options, using KEA's published closing ranks for every reservation column you're eligible for (your category, its general column, GM-with-quota, and GM).
- **College explorer**: every college with branch-wise General Merit closing ranks.
- **AI counsellor**: a Gemini-powered chat that answers counselling questions using *your* predicted options. The key stays on the server.
- **Student accounts**: register, log in, reset password, save rank/category/branches, keep a shortlist for option entry.
- **Admin import**: upload KEA cutoff sheets as CSV; no code changes needed each year.

Built with React 18, Vite, TypeScript, Tailwind + shadcn/ui, TanStack Query and Supabase (Postgres, Auth, Edge Functions).

## Run locally

```sh
npm install
npm run dev                  # http://localhost:8080
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Production build to `dist/` |
| `npm test` | Unit tests (predictor rules, category codes, CSV import) |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |

## Set up Supabase (one time)

1. Create a project at [supabase.com](https://supabase.com).
2. **SQL editor** → run `supabase/migrations/20261127000001_init.sql`. It creates the tables and the row-level security rules, and it's safe to run again.
3. The project URL and publishable key are built into `src/lib/supabase.ts` (both are public by design). To use a different project, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Vite only reads `VITE_` variables, not `NEXT_PUBLIC_` ones.
4. **Authentication → URL Configuration** → set the Site URL to your deployed address and add `https://your-site/reset-password` and `https://your-site/dashboard` to the redirect URLs.
5. Register on the site, then make yourself admin (SQL editor):
   ```sql
   update public.profiles set is_admin = true
   where id = (select id from auth.users where email = 'you@example.com');
   ```

### AI counsellor (Groq Llama 3.3 / OpenAI)

The AI Counsellor supports high-speed, real-time AI providers:
- **Groq (Meta Llama 3.3 70B)**: Ultra-fast real-time inference (300-500 tokens/sec) and a 100% free API key tier at [console.groq.com](https://console.groq.com).
- **OpenAI (GPT-4o-mini / GPT-4o)**: Standard industry model from [platform.openai.com](https://platform.openai.com).

```sh
# 1. Link your Supabase project (project-ref is hegludkglgmoecphzkur)
npx supabase link --project-ref hegludkglgmoecphzkur

# 2. Set your API key secret (choose Groq or OpenAI):
# Option A - Groq (Recommended: Fast & Free):
npx supabase secrets set GROQ_API_KEY=<your-key-from-console.groq.com>

# Option B - OpenAI:
npx supabase secrets set OPENAI_API_KEY=<your-key-from-platform.openai.com>

# 3. Deploy the counsellor Edge Function
npx supabase functions deploy counsellor
```

## Bundled data

`data/kea/` has KEA's official **2025** engineering closing ranks for Rounds 1, 2 and 3 (229 colleges, 118 courses, 44,412 closing ranks), converted from KEA's PDFs with `scripts/kea/`. Load them on the Admin page, one file per round.

## Importing cutoff data

Sign in as admin → **Dashboard → Admin: import cutoff data**, choose the year and round, and upload a CSV.

**Wide layout** (same shape as KEA's cutoff PDFs): one row per college + branch, one column per category. Start from [`docs/cutoff-template.csv`](docs/cutoff-template.csv):

```
college_code,college_name,city,type,branch_code,branch_name,GM,GMK,GMR,1G,...,STR
```

**Long layout**: one row per closing rank:

```
year,round,college_code,college_name,city,type,branch_code,branch_name,category,closing_rank
```

Notes: headers are case-insensitive ("College Code", "Course Name" also work); empty cells and `--` mean "no allotment" and are skipped; `type` is one of Government, Aided, Private, University, Autonomous. Every row is validated before anything is saved, and errors are listed with line numbers.

## How predictions work

For each college + branch, the predictor takes the highest closing rank among the columns you're eligible for, then compares it to your rank:

- **Safe**: your rank ≤ 85% of the closing rank
- **Likely**: your rank ≤ the closing rank
- **Reach**: up to 15% past the closing rank

Closing ranks change every year, so these are estimates, not guarantees. The site says so next to every result.

## Project structure

```
src/lib/predictor.ts    prediction rules (unit-tested)
src/lib/kcet.ts         KEA category codes and eligibility
src/lib/cutoffCsv.ts    CSV import parser (unit-tested)
src/lib/data.ts         Supabase queries
src/pages/              Home, Predictor, Colleges, Counsellor, Dashboard, Admin, Auth, ...
supabase/migrations/    database schema + row-level security
supabase/functions/     counsellor edge function (Gemini)
```

CET Navigator is an independent student project and is not affiliated with KEA.
