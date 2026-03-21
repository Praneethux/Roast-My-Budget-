import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { emailBody, emailSubject } = await req.json();

    const prompt = `You are a bank email parser. Extract card payment transaction details from this email.

Subject: ${emailSubject}
Body: ${emailBody}

Extract ONLY if this is a card payment confirmation or debit alert.
Respond ONLY in this exact JSON format, no other text:
{"amount": 25.99, "category": "Shopping", "note": "Amazon purchase", "merchant": "Amazon", "currency": "USD", "isTransaction": true}

Categories: Food, Coffee, Shopping, Entertainment, Transport, Subscriptions, Health, Other
If NOT a payment email: {"isTransaction": false}
If currency unclear, default to USD.`;

    const ollamaRes = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "qwen2.5-coder",
        prompt,
        stream: false,
      }),
    });

    if (!ollamaRes.ok) throw new Error("Ollama not available");
    const data = await ollamaRes.json();
    const jsonMatch = data.response.trim().match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("Could not parse email");
    return NextResponse.json(JSON.parse(jsonMatch[0]));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Parse failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
