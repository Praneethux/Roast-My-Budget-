# Weekly Email Roast Setup Guide

## What this does
Every Monday at 9am, Supabase automatically emails every user
a personalized AI-generated roast of their week's spending.

## Setup Steps

### 1. Install Supabase CLI
```bash
brew install supabase/tap/supabase
supabase login
```

### 2. Get a free Resend API key
Go to https://resend.com → Sign up free → Create API key
Free tier: 3,000 emails/month

### 3. Set environment secrets in Supabase
Go to Supabase Dashboard → Settings → Edge Functions → Add secrets:
- RESEND_API_KEY = your_resend_key
- OLLAMA_URL = http://your-server-ip:11434  (if deploying to cloud)

### 4. Deploy the edge function
```bash
supabase functions deploy weekly-roast-email --project-ref nytdsxjekalpzmfwlivi
```

### 5. Schedule it (runs every Monday 9am UTC)
Go to Supabase Dashboard → Database → Scheduled Functions:
- Function: weekly-roast-email
- Cron: 0 9 * * 1

## Revenue Note
When you add Stripe later, check subscription status here before
sending premium features in the email (weekly score, all badges etc.)
Free users get basic roast only.
