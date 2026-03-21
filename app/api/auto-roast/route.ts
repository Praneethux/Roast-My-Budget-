import { NextRequest, NextResponse } from "next/server";
import { buildRoastPrompt } from "@/lib/roastPrompt";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, transactions, currency = "USD" } = body;

    if (!transactions || transactions.length === 0) {
      return NextResponse.json({ error: "No transactions" }, { status: 400 });
    }

    const total = transactions.reduce((s: number, t: {amount: number}) => s + t.amount, 0);
    const categoryMap: Record<string, number> = {};
    transactions.forEach((t: {category: string; amount: number}) => {
      categoryMap[t.category] = (categoryMap[t.category] || 0) + t.amount;
    });
    const top_categories = Object.entries(categoryMap)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 4);
    const moodMap: Record<string, number> = {};
    transactions.forEach((t: {mood: string; amount: number}) => {
      moodMap[t.mood] = (moodMap[t.mood] || 0) + t.amount;
    });

    const roastInput = {
      total_spend: Math.round(total * 100) / 100,
      top_categories,
      mood_spending: Object.entries(moodMap).map(([mood, amount]) => ({ mood, amount })),
      biggest_waste_category: top_categories[0]?.name || "Unknown",
      weekly_trend: "up" as const,
      notes_summary: transactions.filter((t: {note?: string}) => t.note).map((t: {note?: string}) => t.note).join("; ") || "No notes",
      tone_mode: "MOTIVATIONAL" as const,
      currency,
    };

    const prompt = buildRoastPrompt(roastInput);

    const ollamaRes = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: "qwen2.5-coder", prompt, stream: false }),
    });

    if (!ollamaRes.ok) throw new Error("Ollama not running");

    const data = await ollamaRes.json();
    const roastText = data.response;

    // Save to Supabase
    const cookieStore = cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) { return cookieStore.get(name)?.value; },
          set() {},
          remove() {},
        },
      }
    );

    if (userId) {
      await supabase.from("roast_history").insert({
        user_id: userId,
        roast_text: roastText,
        tone_mode: "MOTIVATIONAL",
        total_spend: total,
      });

      await supabase.from("notifications").insert({
        user_id: userId,
        message: "🔥 Auto-roast ready! " + roastText.slice(0, 80) + "...",
        type: "auto_roast",
      });
    }

    return NextResponse.json({ roast: roastText, total, topCategory: top_categories[0]?.name });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
