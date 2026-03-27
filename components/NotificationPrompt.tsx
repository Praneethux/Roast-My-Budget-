"use client";
import { useState } from "react";

interface Props {
  onDismiss: () => void;
}

export default function NotificationPrompt({ onDismiss }: Props) {
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function enable() {
    setLoading(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") { onDismiss(); return; }

      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(
          process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!
        ),
      });

      await fetch("/api/notifications/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: sub.toJSON() }),
      });

      setDone(true);
      setTimeout(onDismiss, 1800);
    } catch {
      onDismiss();
    }
  }

  if (done) {
    return (
      <div className="rounded-2xl p-4 text-center" style={{ background: "var(--color-surface-2)" }}>
        <svg className="w-8 h-8 mx-auto mb-2 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
        <p className="text-white font-semibold text-sm">Notifications on</p>
        <p className="text-zinc-400 text-xs mt-1">We'll roast you daily at 9am.</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl p-4" style={{ background: "var(--color-surface-2)", border: "1px solid #1E293B" }}>
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-orange-500/20 flex items-center justify-center flex-shrink-0">
          <svg className="w-5 h-5 text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-white font-semibold text-sm leading-tight">Daily budget roasts</p>
          <p className="text-zinc-400 text-xs mt-0.5 leading-snug">
            Get your daily 9am reality check + alerts when friends accept challenges.
          </p>
        </div>
        <button onClick={onDismiss} className="text-zinc-600 hover:text-zinc-400 flex-shrink-0 p-0.5">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      <div className="flex gap-2 mt-3">
        <button
          onClick={enable}
          disabled={loading}
          className="flex-1 py-2 rounded-xl text-xs font-bold bg-orange-500 hover:bg-orange-400 text-white transition-colors disabled:opacity-50"
        >
          {loading ? "Enabling…" : "Turn on"}
        </button>
        <button
          onClick={onDismiss}
          className="px-3 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-zinc-200 transition-colors"
          style={{ background: "var(--color-surface)" }}
        >
          Not now
        </button>
      </div>
    </div>
  );
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}
