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
    if ("serviceWorker" in navigator && "Notification" in window) {
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => console.log("SW registered", reg))
        .catch((err) => console.log("SW failed", err));
    }
  }, []);

  const unread = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    fetchNotifications();

    const channel = supabase
      .channel("notifications")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const n = payload.new as AppNotification;
          setNotifications((prev) => [n, ...prev]);
          if (
            typeof window !== "undefined" &&
            "Notification" in window &&
            window.Notification.permission === "granted"
          ) {
            new window.Notification("🔥 Roast My Budget", {
              body: n.message,
              icon: "/icon-192.png",
              tag: "roast-" + Date.now(),
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  async function fetchNotifications() {
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(10);
    if (data) setNotifications(data);
  }

  async function markAllRead() {
    await supabase
      .from("notifications")
      .update({ read: true })
      .eq("user_id", userId)
      .eq("read", false);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }

  function requestPermission() {
    if ("Notification" in window) {
      window.Notification.requestPermission().then((p) => setPermission(p));
    }
  }

  function handleBellClick() {
    setOpen(!open);
    if (open === false && permission === "default") {
      requestPermission();
    }
    if (unread > 0) markAllRead();
  }

  return (
    <div className="relative">
      <button
        onClick={handleBellClick}
        aria-label="Notifications"
        className="relative p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 transition-colors duration-150 cursor-pointer min-w-[44px] min-h-[44px] flex items-center justify-center"
      >
        🔔
        {permission === "denied" && (
          <span className="absolute -top-0.5 -right-0.5 text-[10px]" title="Notifications blocked">
            🚫
          </span>
        )}
        {permission === "default" && (
          <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-orange-500 rounded-full animate-pulse" />
        )}
        {permission === "granted" && unread > 0 && (
          <span className="absolute -top-1 -right-1 bg-orange-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
            {unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-12 w-80 max-w-[calc(100vw-1rem)] bg-zinc-900 border border-zinc-700 rounded-2xl shadow-xl z-50 overflow-hidden animate-slide-up origin-top-right">
          <div className="px-4 py-3 border-b border-zinc-800 font-bold text-white text-sm">
            Notifications
          </div>
          {typeof window !== "undefined" && "Notification" in window && window.Notification.permission === "default" && (
            <div className="px-4 py-3 border-b border-zinc-800">
              <p className="text-zinc-400 text-xs mb-2">
                Enable push notifications to get roasted instantly!
              </p>
              <button
                type="button"
                onClick={requestPermission}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold py-2 rounded-xl transition-colors cursor-pointer min-h-[44px]"
              >
                🔔 Enable Notifications
              </button>
            </div>
          )}
          {notifications.length === 0 ? (
            <p className="p-4 text-zinc-500 text-sm text-center">
              No notifications yet
            </p>
          ) : (
            <div className="max-h-64 overflow-y-auto">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`px-4 py-3 border-b border-zinc-800 text-sm transition-colors duration-150 hover:bg-zinc-800 ${
                    n.read ? "text-zinc-500" : "text-white"
                  }`}
                >
                  <p>{n.message}</p>
                  <p className="text-xs text-zinc-600 mt-1">
                    {new Date(n.created_at).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
