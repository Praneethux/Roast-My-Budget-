# Security

## Required Environment Variables

Create a `.env.local` file in the project root (never commit this file):

| Variable | Description | Where to get it |
|----------|-------------|-----------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL | supabase.com → project → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon/public key | supabase.com → project → Settings → API |
| `GROQ_API_KEY` | Groq inference API key | console.groq.com → API Keys |

## What is Protected

- **`.env.local`** is listed in `.gitignore` and must never be committed
- **`*.env`** and **`.env*.local`** patterns are also blocked by `.gitignore`
- No API keys or secrets are hardcoded in source files
- The only committed env file is `.env.example` which contains placeholder values only

## Supabase Row Level Security (RLS)

RLS is enabled on all 7 tables. Every table enforces `auth.uid()` checks:

| Table | RLS | Policy |
|-------|-----|--------|
| `transactions` | ✅ | Users can only read/write their own rows |
| `roast_history` | ✅ | Users can only read/write their own rows |
| `notifications` | ✅ | Users can only read/write their own rows |
| `savings_challenges` | ✅ | Users can only read/write their own rows |
| `badges` | ✅ | Users can only read/write their own rows |
| `weekly_scores` | ✅ | Users can only read/write their own rows |
| `challenges` | ✅ | Creator/challenger policies with null-check guards |

## Reporting a Vulnerability

Open an issue at https://github.com/praneethux/Roast-My-Budget-/issues
