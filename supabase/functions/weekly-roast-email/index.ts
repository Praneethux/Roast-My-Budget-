// supabase/functions/weekly-roast-email/index.ts
// Deploy with: supabase functions deploy weekly-roast-email
// Schedule with: supabase functions schedule weekly-roast-email --cron "0 9 * * 1"

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const OLLAMA_URL = Deno.env.get("OLLAMA_URL") || "http://localhost:11434";

Deno.serve(async () => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

  // Get all users
  const { data: users } = await supabase.auth.admin.listUsers();
  if (!users?.users?.length) return new Response("No users", { status: 200 });

  const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  for (const user of users.users) {
    if (!user.email) continue;

    // Get this week's transactions
    const { data: transactions } = await supabase
      .from("transactions")
      .select("*")
      .eq("user_id", user.id)
      .gte("created_at", oneWeekAgo);

    if (!transactions || transactions.length === 0) continue;

    const total = transactions.reduce((s: number, t: { amount: number }) => s + t.amount, 0);
    const categoryMap: Record<string, number> = {};
    transactions.forEach((t: { category: string; amount: number }) => {
      categoryMap[t.category] = (categoryMap[t.category] || 0) + t.amount;
    });
    const topCategory = Object.entries(categoryMap).sort((a, b) => b[1] - a[1])[0]?.[0] || "misc";

    // Generate roast via Ollama
    let roastText = "You had another interesting week financially. Let's see if we can do better!";
    try {
      const ollamaRes = await fetch(`${OLLAMA_URL}/api/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "qwen2.5-coder",
          prompt: `You are a funny but motivating financial coach. Write a SHORT weekly email roast (max 100 words) for someone who spent ${total.toFixed(2)} this week. Top category: ${topCategory}. ${transactions.length} transactions. Be encouraging but call out the waste. No markdown.`,
          stream: false,
        }),
      });
      const ollamaData = await ollamaRes.json();
      roastText = ollamaData.response || roastText;
    } catch (e) {
      console.error("Ollama error:", e);
    }

    // Send email via Resend
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Roast My Budget <roast@roastmybudget.app>",
        to: user.email,
        subject: `🔥 Your Weekly Budget Roast — ${total.toFixed(2)} spent`,
        html: `
          <div style="background:#09090b;color:#fff;padding:32px;font-family:system-ui,sans-serif;max-width:500px;margin:0 auto;border-radius:16px;">
            <h1 style="font-size:24px;margin:0 0 8px;">🔥 Your Weekly Roast</h1>
            <p style="color:#71717a;font-size:14px;margin:0 0 24px;">Week ending ${new Date().toLocaleDateString()}</p>

            <div style="background:#18181b;border:1px solid #f97316;border-radius:12px;padding:20px;margin-bottom:20px;">
              <p style="color:#e4e4e7;line-height:1.6;margin:0;">${roastText}</p>
            </div>

            <div style="display:flex;gap:12px;margin-bottom:24px;">
              <div style="background:#1c1917;border-radius:10px;padding:12px;flex:1;text-align:center;">
                <p style="color:#71717a;font-size:12px;margin:0 0 4px;">Total Spent</p>
                <p style="color:#f97316;font-weight:900;font-size:18px;margin:0;">${total.toFixed(2)}</p>
              </div>
              <div style="background:#1c1917;border-radius:10px;padding:12px;flex:1;text-align:center;">
                <p style="color:#71717a;font-size:12px;margin:0 0 4px;">Transactions</p>
                <p style="color:#fff;font-weight:900;font-size:18px;margin:0;">${transactions.length}</p>
              </div>
              <div style="background:#1c1917;border-radius:10px;padding:12px;flex:1;text-align:center;">
                <p style="color:#71717a;font-size:12px;margin:0 0 4px;">Top Category</p>
                <p style="color:#fff;font-weight:900;font-size:14px;margin:0;">${topCategory}</p>
              </div>
            </div>

            <a href="https://roastmybudget.app" style="display:block;background:#f97316;color:#fff;text-align:center;padding:14px;border-radius:12px;font-weight:900;text-decoration:none;font-size:16px;">
              💪 View Full Roast
            </a>

            <p style="color:#3f3f46;font-size:12px;text-align:center;margin:20px 0 0;">
              Roast My Budget · <a href="#" style="color:#3f3f46;">Unsubscribe</a>
            </p>
          </div>
        `,
      }),
    });
  }

  return new Response("Weekly roasts sent!", { status: 200 });
});
