import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { callGroq } from "@/lib/groq";

const VALID_CATEGORIES = ["Food", "Coffee", "Shopping", "Entertainment", "Transport", "Subscriptions", "Health", "Other"];

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const { ok } = checkRateLimit(ip, 20, 60_000);
  if (!ok) return NextResponse.json({ error: "Too many requests." }, { status: 429 });

  try {
    const body = await req.json();
    const emailBody    = String(body.emailBody    ?? "").slice(0, 5000);
    const emailSubject = String(body.emailSubject ?? "").slice(0, 500);

    if (!emailBody.trim()) {
      return NextResponse.json({ error: "Email body is required." }, { status: 400 });
    }

    const prompt = `SYSTEM: You are a bank email parser. Extract card payment details from this email. Return ONLY valid JSON, no explanation.

Subject: ${emailSubject}
Body: ${emailBody}

Extract ONLY if this is a card payment confirmation, debit alert, or transaction notification.
Response format (valid JSON only):
{"amount": 25.99, "category": "Shopping", "note": "Amazon purchase", "merchant": "Amazon", "currency": "GBP", "isTransaction": true}

Categories (pick the closest): ${VALID_CATEGORIES.join(", ")}
If NOT a payment email: {"isTransaction": false}
If currency unclear, default to GBP. Amount must be a positive number.`;

    const raw = await callGroq(prompt, "llama-3.1-8b-instant", 300);
    const jsonMatch = raw.trim().match(/\{[\s\S]*?\}/);
    if (!jsonMatch) throw new Error("Could not parse response.");

    const parsed = JSON.parse(jsonMatch[0]);
    // Validate and sanitise
    if (typeof parsed.amount === "number" && parsed.amount < 0) parsed.amount = 0;
    if (parsed.category && !VALID_CATEGORIES.includes(parsed.category)) parsed.category = "Other";

    return NextResponse.json(parsed);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Parse failed.";
    return NextResponse.json({ error: msg.includes("AI") ? msg : "Could not parse email." }, { status: 500 });
  }
}
