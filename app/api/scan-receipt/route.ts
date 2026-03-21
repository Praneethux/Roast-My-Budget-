import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { image } = await req.json();

    const prompt = `You are a receipt scanner. Analyze this receipt image and extract the data.
Respond ONLY in this exact JSON format, no other text:
{"amount": 12.50, "category": "Food", "note": "McDonald's lunch", "merchant": "McDonald's"}

Categories must be one of: Food, Coffee, Shopping, Entertainment, Transport, Subscriptions, Health, Other
If you cannot read the receipt: {"error": "Cannot read receipt"}`;

    const ollamaRes = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "qwen2.5-coder",
        prompt,
        images: [image],
        stream: false,
      }),
    });

    if (!ollamaRes.ok) throw new Error("Ollama not available");
    const data = await ollamaRes.json();
    const jsonMatch = data.response.trim().match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("Could not parse receipt");
    return NextResponse.json(JSON.parse(jsonMatch[0]));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Scan failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
