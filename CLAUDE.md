# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start dev server (localhost:3000)
npm run build    # Production build
npm run start    # Run production build locally
```

**Ollama must be running locally for AI features:**
```bash
ollama serve
ollama run qwen2.5-coder
```

## Architecture

**Stack:** Next.js 14 (App Router) + TypeScript + Tailwind CSS + Supabase + Ollama (local LLM)

### Single-Page App Pattern

`app/page.tsx` is the entire frontend — a single `"use client"` component that manages auth state and renders tabs (`roast`, `stats`, `savings`, `games`) via conditional rendering. There is no Next.js file-based routing for the main UI. The only dynamic route is `/challenge/[id]` for friend battles.

### AI Layer

All AI calls go to `http://localhost:11434/api/generate` using the `qwen2.5-coder` model. This is hardcoded in the API routes and **breaks on Vercel** since Vercel can't reach localhost. To deploy to Vercel, switch API routes to a cloud provider (Groq key is already expected as `GROQ_API_KEY`).

Prompt construction lives in `lib/roastPrompt.ts`. The `roast`, `auto-roast`, `coach-tip`, `scan-receipt`, and `scan-email` API routes all call Ollama directly.

### Supabase Setup

- Browser client: `lib/supabase.ts`
- Server client: created inline with `createServerClient` in each API route
- Auth: email/password via Supabase; OAuth callback at `/auth/callback`
- All tables use RLS tied to `auth.uid()`

**Tables:** `transactions`, `roast_history`, `notifications`, `savings_challenges`, `badges`, `weekly_scores`, `challenges`

Run `supabase_schema.sql`, `supabase-challenges-table.sql`, and `gamification_schema.sql` in the Supabase SQL Editor to set up the database. The `roast_history` table has a trigger that auto-creates a notification on insert.

### Key Libraries

- `@supabase/ssr` — server-side Supabase client
- `html2canvas` — screenshot capture for sharing roast cards
- `react-icons` — icons throughout UI
- Custom Tailwind animations: `fade-in`, `slide-up`, `scale-in`, `pulse-glow` (defined in `tailwind.config.js`)

### PWA

`public/manifest.json` configures standalone mode. `public/sw.js` handles push notifications. Weekly roast emails use a Supabase Edge Function — see `WEEKLY_EMAIL_SETUP.md` for setup.

## Required Environment Variables

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
GROQ_API_KEY=
```

## Path Alias

`@/*` maps to the root directory (configured in `tsconfig.json`).
