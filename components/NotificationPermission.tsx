"use client";
import { useEffect, useState } from "react";

export default function NotificationPermission() {
  const [status, setStatus] = useState<NotificationPermission | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if ("Notification" in window) {
      setStatus(Notification.permission);
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.register("/sw.js").catch(console.error);
      }
    }
  }, []);

  async function request() {
    const result = await Notification.requestPermission();
    setStatus(result);
  }

  if (!status || status === "granted" || status === "denied" || dismissed) return null;

  return (
    <div className="bg-zinc-900 border border-orange-500/30 rounded-2xl p-4
      flex items-center gap-3">
      <span className="text-2xl shrink-0">🔔</span>
      <div className="flex-1 min-w-0">
        <p className="text-white text-sm font-bold">Enable notifications</p>
        <p className="text-zinc-500 text-xs">Get roasted instantly when transactions are detected</p>
      </div>
      <div className="flex gap-2 shrink-0">
        <button
          onClick={() => setDismissed(true)}
          className="text-zinc-600 hover:text-zinc-400 text-xs px-2 py-1 transition-colors cursor-pointer">
          Later
        </button>
        <button
          onClick={request}
          className="bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold
            px-3 py-2 rounded-xl transition-all active:scale-95 cursor-pointer min-h-[36px]">
          Allow
        </button>
      </div>
    </div>
  );
}
