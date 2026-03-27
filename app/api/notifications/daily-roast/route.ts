import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import webpush from "web-push";

webpush.setVapidDetails(
  process.env.VAPID_SUBJECT!,
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!
);

// Called by cron job (Supabase Edge Function or external scheduler) — protected by secret header
export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-cron-secret");
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Use service role to read all subscriptions
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data: subs } = await supabase
    .from("push_subscriptions")
    .select("*")
    .eq("notify_daily", true);

  if (!subs?.length) return NextResponse.json({ sent: 0 });

  const messages = [
    "Your spending habits are calling. Time to face them.",
    "9am check-in: how's your budget holding up?",
    "Your wallet wants a word with you.",
    "Daily roast loading... are you ready?",
    "Budget update: let's see what you've been up to.",
  ];
  const body = messages[Math.floor(Math.random() * messages.length)];
  const payload = JSON.stringify({ title: "Roast My Budget", body, url: "/" });

  let sent = 0;
  const stale: string[] = [];

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          payload
        );
        sent++;
      } catch {
        stale.push(sub.endpoint);
      }
    })
  );

  if (stale.length) {
    await supabase.from("push_subscriptions").delete().in("endpoint", stale);
  }

  return NextResponse.json({ sent, stale: stale.length });
}
