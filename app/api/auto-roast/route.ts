import { NextRequest, NextResponse } from "next/server";
import { buildRoastPrompt } from "@/lib/roastPrompt";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const { ok } = checkRateLimit(ip, 10, 60_000);
  if (!ok) return NextResponse.json({ error: "Too many requests. Wait a minute." }, { status: 429 });

  try {
    const body = await req.json();
    const { userId, transactions, currency = "USD" } = body ?? {};

    if (!Array.isArray(transactions) || transactions.length === 0) {
      return NextResponse.json({ error: "No transactions provided." }, { status: 400 });
    }
    if (transactions.length > 500) {
      return NextResponse.json({ error: "Too many transactions." }, { status: 400 });
    }

    const total = transactions.reduce((s: number, t: { amount: number }) => s + (Number(t.amount) || 0), 0);
    const categoryMap: Record<string, number> = {};
    transactions.forEach((t: { category?: string; amount: number }) => {
      const cat = String(t.category ?? "Other").slice(0, 50);
      categoryMap[cat] = (categoryMap[cat] || 0) + (Number(t.amount) || 0);
    });
    const top_categories = Object.entries(categoryMap)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount).slice(0, 4);
    const moodMap: Record<string, number> = {};
    transactions.forEach((t: { mood?: string; amount: number }) => {
      const mood = String(t.mood ?? "happy").slice(0, 30);
      moodMap[mood] = (moodMap[mood] || 0) + (Number(t.amount) || 0);
    });

    const roastInput = {
      total_spend: Math.round(total * 100) / 100,
      top_categories,
      mood_spending: Object.entries(moodMap).map(([mood, amount]) => ({ mood, amount })),
      biggest_waste_category: top_categories[0]?.name ?? "Unknown",
      weekly_trend: "up" as const,
      notes_summary: transactions
        .filter((t: { note?: string }) => t.note)
        .map((t: { note?: string }) => String(t.note).slice(0, 100))
        .slice(0, 10)
        .join("; ") || "No notes",
      tone_mode: "MOTIVATIONAL" as const,
      currency: String(currency).slice(0, 10),
    };

    const prompt = buildRoastPrompt(roastInput);
    const ollamaRes = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: "qwen2.5-coder", prompt, stream: false }),
      signal: AbortSignal.timeout(30_000),
    });

    if (!ollamaRes.ok) throw new Error("AI service unavailable. Run: ollama serve");
    const data = await ollamaRes.json();
    const roastText: string = data.response ?? "";
    if (!roastText.trim()) throw new Error("AI returned an empty response.");

    const cookieStore = cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { cookies: { get: (n: string) => cookieStore.get(n)?.value, set: () => {}, remove: () => {} } },
    );

    if (userId && typeof userId === "string" && userId.length < 200) {
      await supabase.from("roast_history").insert({
        user_id: userId,
        roast_text: roastText,
        tone_mode: "MOTIVATIONAL",
        total_spend: total,
      });
    }

    return NextResponse.json({ roast: roastText, total, topCategory: top_categories[0]?.name });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Something went wrong.";
    return NextResponse.json({ error: msg.includes("Ollama") || msg.includes("AI") ? msg : "Something went wrong." }, { status: 500 });
  }
}
