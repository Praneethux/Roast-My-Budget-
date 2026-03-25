import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

interface CoachBody {
  topCategory: string;
  stressSpending: number;
  totalSpend: number;
  transactionCount: number;
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const { ok } = checkRateLimit(ip, 15, 60_000);
  if (!ok) return NextResponse.json({ error: "Too many requests." }, { status: 429 });

  try {
    const body = await req.json() as Partial<CoachBody>;
    const topCategory  = String(body.topCategory  ?? "Other").slice(0, 50);
    const stressSpend  = Math.max(0, Math.min(Number(body.stressSpending  ?? 0), 1_000_000));
    const totalSpend   = Math.max(0, Math.min(Number(body.totalSpend      ?? 0), 1_000_000));
    const txCount      = Math.max(0, Math.min(Number(body.transactionCount ?? 0), 10_000));

    if (totalSpend === 0 && txCount === 0) {
      return NextResponse.json({ error: "No spending data provided." }, { status: 400 });
    }

    const prompt = `SYSTEM: You are a friendly, evidence-based financial wellness coach. Give ONE specific, actionable tip — no generic advice like "save more money".

User data:
- Top spending category: ${topCategory}
- Emotional/stress spending: $${stressSpend.toFixed(2)}
- Total spend: $${totalSpend.toFixed(2)} across ${txCount} transactions

Rules:
- Max 2 sentences
- Start with a relevant emoji
- Reference their actual category or stress spend amount
- Be encouraging but honest`;

    const ollamaRes = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: "qwen2.5-coder", prompt, stream: false }),
      signal: AbortSignal.timeout(20_000),
    });

    if (!ollamaRes.ok) throw new Error("AI service unavailable.");
    const data = await ollamaRes.json();
    const tipText = (data.response ?? "").trim().slice(0, 400);
    if (!tipText) throw new Error("AI returned empty response.");

    const lower = tipText.toLowerCase();
    let tipType: "warning" | "praise" | "challenge" = "challenge";
    if (lower.includes("great") || lower.includes("well done") || lower.includes("keep it up")) tipType = "praise";
    else if (lower.includes("cut") || lower.includes("reduce") || lower.includes("avoid") || lower.includes("watch")) tipType = "warning";

    return NextResponse.json({ tip: tipText, type: tipType });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Could not load tip.";
    return NextResponse.json({ error: msg.includes("AI") ? msg : "Could not load coach tip." }, { status: 500 });
  }
}
