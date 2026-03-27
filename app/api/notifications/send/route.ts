import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import webpush from "web-push";

webpush.setVapidDetails(
  process.env.VAPID_SUBJECT!,
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!
);

export async function POST(req: NextRequest) {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll() } }
  );

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { title, body, url, type } = await req.json() as {
    title: string;
    body: string;
    url?: string;
    type?: "daily" | "transaction" | "challenge" | "weekly";
  };

  // Get subscriptions filtered by notification type
  const typeColumn: Record<string, string> = {
    daily: "notify_daily",
    transaction: "notify_transactions",
    challenge: "notify_challenges",
    weekly: "notify_weekly",
  };

  let query = supabase.from("push_subscriptions").select("*").eq("user_id", user.id);
  const col = type ? typeColumn[type] : null;
  if (col) query = query.eq(col, true);

  const { data: subs } = await query;
  if (!subs?.length) return NextResponse.json({ sent: 0 });

  const payload = JSON.stringify({ title, body, url: url || "/" });
  let sent = 0;

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          payload
        );
        sent++;
      } catch {
        // Remove stale subscription
        await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
      }
    })
  );

  return NextResponse.json({ sent });
}
