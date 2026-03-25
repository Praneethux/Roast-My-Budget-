import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

const VALID_CATEGORIES = ["Food", "Coffee", "Shopping", "Entertainment", "Transport", "Subscriptions", "Health", "Other"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB base64 limit

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const { ok } = checkRateLimit(ip, 10, 60_000);
  if (!ok) return NextResponse.json({ error: "Too many requests." }, { status: 429 });

  try {
    const body = await req.json();
    const image = String(body.image ?? "");

    if (!image) return NextResponse.json({ error: "No image provided." }, { status: 400 });
    if (image.length > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: "Image is too large. Max 5 MB." }, { status: 413 });
    }

    const prompt = `SYSTEM: You are a receipt scanner. Extract the total amount and merchant from this receipt image. Return ONLY valid JSON.

Response format:
{"amount": 12.50, "category": "Food", "note": "McDonald's lunch", "merchant": "McDonald's"}

Categories (pick the closest): ${VALID_CATEGORIES.join(", ")}
Rules:
- amount must be a positive number (the total paid)
- merchant is the business name
- note is a brief description of the purchase
- If you cannot read the receipt: {"error": "Cannot read receipt"}`;

    const ollamaRes = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: "qwen2.5-coder", prompt, images: [image], stream: false }),
      signal: AbortSignal.timeout(30_000),
    });

    if (!ollamaRes.ok) throw new Error("AI service unavailable. Run: ollama serve");
    const data = await ollamaRes.json();
    const jsonMatch = (data.response ?? "").trim().match(/\{[\s\S]*?\}/);
    if (!jsonMatch) throw new Error("Could not parse receipt.");

    const parsed = JSON.parse(jsonMatch[0]);
    if (parsed.error) return NextResponse.json({ error: parsed.error }, { status: 422 });
    if (typeof parsed.amount !== "number" || parsed.amount <= 0) {
      return NextResponse.json({ error: "Could not extract a valid amount." }, { status: 422 });
    }
    if (parsed.category && !VALID_CATEGORIES.includes(parsed.category)) parsed.category = "Other";
    parsed.note = String(parsed.note ?? "").slice(0, 200);
    parsed.merchant = String(parsed.merchant ?? "Unknown").slice(0, 100);

    return NextResponse.json(parsed);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Scan failed.";
    return NextResponse.json({ error: msg.includes("AI") || msg.includes("Ollama") ? msg : "Could not read receipt." }, { status: 500 });
  }
}
