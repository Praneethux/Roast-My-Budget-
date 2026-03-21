import { NextRequest, NextResponse } from "next/server";
import { buildRoastPrompt } from "@/lib/roastPrompt";
import { RoastInput } from "@/lib/types";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function POST(req: NextRequest) {
  try {
    const body: RoastInput = await req.json();
    const prompt = buildRoastPrompt(body);

    // Call Ollama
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
      throw new Error(`Ollama returned ${ollamaRes.status}. Is it running? Try: ollama serve`);
    }

    const data = await ollamaRes.json();
    const roastText = data.response;

    // Save to Supabase if user is logged in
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
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
