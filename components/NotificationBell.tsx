"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import type { Notification as AppNotification } from "@/lib/types";

export default function NotificationBell({ userId }: { userId: string }) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [open, setOpen] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const supabase = createClient();

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setPermission(window.Notification.permission);
    }
  }, []);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  const unread = notifications.filter(n => !n.read).length;

  useEffect(() => {
    fetchNotifications();
    const channel = supabase
      .channel("notifications")
      .on("postgres_changes", {
        event: "INSERT", schema: "public", table: "notifications",
        filter: `user_id=eq.${userId}`,
      }, payload => {
        const n = payload.new as AppNotification;
        setNotifications(prev => [n, ...prev]);
        if (typeof window !== "undefined" && "Notification" in window && window.Notification.permission === "granted") {
          new window.Notification("🔥 Roast My Budget", {
            body: n.message, icon: "/icon-192.png", tag: "roast-" + Date.now(),
          });
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [userId]);

  async function fetchNotifications() {
    const { data } = await supabase.from("notifications").select("*")
      .eq("user_id", userId).order("created_at", { ascending: false }).limit(10);
    if (data) setNotifications(data);
  }

  async function markAllRead() {
    await supabase.from("notifications").update({ read: true })
      .eq("user_id", userId).eq("read", false);
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }

  function requestPermission() {
    if ("Notification" in window) {
      window.Notification.requestPermission().then(p => setPermission(p));
    }
  }

  function handleBellClick() {
    setOpen(o => !o);
    if (!open && permission === "default") requestPermission();
    if (unread > 0) markAllRead();
  }

  return (
    <div className="relative">
      {/* Bell button */}
      <button
        onClick={handleBellClick}
        aria-label="Notifications"
        className="relative p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.06] transition-all duration-150 cursor-pointer min-w-[44px] min-h-[44px] flex items-center justify-center"
      >
        {/* SVG Bell */}
        <svg className="w-5 h-5 text-zinc-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>

        {/* Unread badge */}
        {permission === "granted" && unread > 0 && (
          <span className="absolute -top-1 -right-1 bg-orange-500 text-white text-[10px] font-black rounded-full w-4 h-4 flex items-center justify-center leading-none">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
        {/* Pulsing dot: permission not yet asked */}
        {permission === "default" && (
          <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-orange-500 rounded-full animate-pulse" />
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-12 w-80 max-w-[calc(100vw-1rem)] bg-[#141414] border border-white/[0.08] rounded-2xl shadow-2xl shadow-black/60 z-50 overflow-hidden animate-slide-up origin-top-right">

          <div className="px-4 py-3 border-b border-white/[0.06] flex items-center justify-between">
            <span className="font-bold text-white text-sm">Notifications</span>
            {permission === "granted" && (
              <span className="text-[10px] text-green-400 bg-green-500/10 border border-green-500/20 px-2 py-0.5 rounded-full">● Live</span>
            )}
          </div>

          {/* Permission: default → ask */}
          {permission === "default" && (
            <div className="px-4 py-3 border-b border-white/[0.06] space-y-2">
              <p className="text-zinc-400 text-xs">Enable push notifications to get roasted the moment your AI report is ready 🔥</p>
              <button type="button" onClick={requestPermission}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold py-2.5 rounded-xl transition-colors cursor-pointer min-h-[44px]">
                🔔 Enable Notifications
              </button>
            </div>
          )}

          {/* Permission: denied → help text */}
          {permission === "denied" && (
            <div className="px-4 py-3 border-b border-white/[0.06] space-y-3">
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center shrink-0 mt-0.5">
                  <svg className="w-4 h-4 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                  </svg>
                </div>
                <div>
                  <p className="text-white text-xs font-semibold">Notifications are blocked</p>
                  <p className="text-zinc-500 text-xs mt-0.5">Enable them in your browser settings to get real-time roast alerts.</p>
                </div>
              </div>
              <div className="bg-[#1c1c1c] rounded-xl p-3 space-y-2 text-xs">
                <p className="text-zinc-300 font-medium">Chrome / Android</p>
                <p className="text-zinc-500">Settings → Site Settings → Notifications → find this site → Allow</p>
                <div className="h-px bg-white/[0.04]" />
                <p className="text-zinc-300 font-medium">Safari / iOS</p>
                <p className="text-zinc-500">Settings → Apps → Safari → Notifications → Allow</p>
              </div>
            </div>
          )}

          {/* Notifications list */}
          {notifications.length === 0 ? (
            <div className="py-8 flex flex-col items-center gap-2">
              <div className="w-10 h-10 rounded-2xl bg-white/[0.04] flex items-center justify-center text-lg">🔕</div>
              <p className="text-zinc-500 text-sm">No notifications yet</p>
              <p className="text-zinc-700 text-xs">They'll appear here when your roasts are ready</p>
            </div>
          ) : (
            <div className="max-h-64 overflow-y-auto">
              {notifications.map(n => (
                <div key={n.id}
                  className={`px-4 py-3 border-b border-white/[0.04] text-sm hover:bg-white/[0.03] transition-colors ${n.read ? "text-zinc-500" : "text-white"}`}>
                  <p className="leading-snug">{n.message}</p>
                  <p className="text-xs text-zinc-600 mt-1">{new Date(n.created_at).toLocaleString()}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
