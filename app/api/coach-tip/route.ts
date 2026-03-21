import { NextRequest, NextResponse } from "next/server";

interface CoachBody {
  topCategory: string;
  stressSpending: number;
  totalSpend: number;
  transactionCount: number;
}

export async function POST(req: NextRequest) {
  try {
    const body: CoachBody = await req.json();
    const { topCategory, stressSpending, totalSpend, transactionCount } = body;

    const prompt = `You are a friendly financial coach. Give ONE short, specific, actionable tip (max 2 sentences) for someone whose top spending category is ${topCategory}, who spent $${stressSpending} while stressed, with total spend of $${totalSpend} across ${transactionCount} transactions. Be encouraging but honest. Start with an emoji.`;

    const ollamaRes = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "qwen2.5-coder",
        prompt,
        stream: false,
      }),
    });

    if (!ollamaRes.ok) {
      throw new Error("Ollama unavailable");
    }

    const data = await ollamaRes.json();
    const tipText = (data.response || "").trim();

    const lower = tipText.toLowerCase();
    let tipType: "warning" | "praise" | "challenge" = "challenge";
    if (lower.includes("great") || lower.includes("well") || lower.includes("nice") || lower.includes("keep")) {
      tipType = "praise";
    } else if (lower.includes("cut") || lower.includes("reduce") || lower.includes("watch") || lower.includes("avoid")) {
      tipType = "warning";
    }

    return NextResponse.json({ tip: tipText, type: tipType });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
