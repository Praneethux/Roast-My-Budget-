import { NextRequest, NextResponse } from "next/server";
import { buildRoastPrompt } from "@/lib/roastPrompt";
import { RoastInput } from "@/lib/types";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

const ALLOWED_TONES = ["SOFT", "SAVAGE", "MOTIVATIONAL"] as const;
const VALID_CATEGORIES = ["Food", "Coffee", "Shopping", "Entertainment", "Transport", "Subscriptions", "Health", "Other"];

function isValidRoastInput(body: unknown): body is RoastInput {
  if (!body || typeof body !== "object") return false;
  const b = body as Record<string, unknown>;
  if (typeof b.total_spend !== "number" || b.total_spend < 0 || b.total_spend > 1_000_000) return false;
  if (!Array.isArray(b.top_categories) || b.top_categories.length > 20) return false;
  if (!ALLOWED_TONES.includes(b.tone_mode as typeof ALLOWED_TONES[number])) return false;
  return true;
}

export async function POST(req: NextRequest) {
  // Rate limit
  const ip = getClientIp(req);
  const { ok } = checkRateLimit(ip, 12, 60_000);
  if (!ok) {
    return NextResponse.json({ error: "Too many requests. Please wait a minute." }, { status: 429 });
  }

  try {
    const body: unknown = await req.json();
    if (!isValidRoastInput(body)) {
      return NextResponse.json({ error: "Invalid request data." }, { status: 400 });
    }

    // Sanitise categories
    body.top_categories = body.top_categories
      .filter(c => typeof c === "object" && c !== null && "name" in c && "amount" in c)
      .map(c => ({ name: String((c as { name: unknown }).name).slice(0, 50), amount: Number((c as { amount: unknown }).amount) || 0 }))
      .slice(0, 10);

    const prompt = buildRoastPrompt(body);

    const ollamaRes = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: "qwen2.5-coder", prompt, stream: false }),
      signal: AbortSignal.timeout(30_000),
    });

    if (!ollamaRes.ok) {
      throw new Error("AI service unavailable. Make sure Ollama is running: ollama serve");
    }

    const data = await ollamaRes.json();
    const roastText: string = data.response ?? "";
    if (!roastText.trim()) throw new Error("AI returned an empty response. Try again.");

    // Save to Supabase if authenticated
    const cookieStore = cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { cookies: { get: (name: string) => cookieStore.get(name)?.value, set: () => {}, remove: () => {} } },
    );
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase.from("roast_history").insert({
        user_id: user.id,
        roast_text: roastText,
        tone_mode: body.tone_mode,
        total_spend: body.total_spend,
      });
    }

    return NextResponse.json({ roast: roastText });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Something went wrong.";
    // Don't expose internal stack traces
    const safe = msg.includes("Ollama") || msg.includes("AI") || msg.includes("Supabase")
      ? msg
      : "Something went wrong. Please try again.";
    return NextResponse.json({ error: safe }, { status: 500 });
  }
}
