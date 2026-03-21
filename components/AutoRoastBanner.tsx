"use client";
import { useEffect, useState, useCallback } from "react";
import { Transaction } from "@/lib/types";
import { formatAmount } from "@/lib/currencies";

interface Props {
  userId: string;
  transactions: Transaction[];
  currency: string;
  onRoastReady: (roast: string) => void;
}

export default function AutoRoastBanner({ userId, transactions, currency, onRoastReady }: Props) {
  const [loading, setLoading] = useState(false);
  const [lastRoastedCount, setLastRoastedCount] = useState(0);
  const [banner, setBanner] = useState<{ roast: string; total: string; topCategory: string } | null>(null);
  const [dismissed, setDismissed] = useState(false);

  const triggerAutoRoast = useCallback(async () => {
    if (loading || transactions.length === 0) return;
    setLoading(true);
    setDismissed(false);

    try {
      const res = await fetch("/api/auto-roast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, transactions, currency }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      // Extract roast first section only for banner
      const match = data.roast.match(/🔥[^\n]*\n([\s\S]*?)(?=\n[🧠⚡📊🏁]|$)/);
      const shortRoast = match ? match[1].trim().slice(0, 120) : data.roast.slice(0, 120);

      setBanner({
        roast: shortRoast,
        total: formatAmount(data.total, currency),
        topCategory: data.topCategory || "misc",
      });

      setLastRoastedCount(transactions.length);
      onRoastReady(data.roast);

      // Push notification
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification("🔥 Fresh Roast Ready!", {
          body: shortRoast.slice(0, 100),
          icon: "/icon-192.png",
          badge: "/icon-192.png",
          tag: "auto-roast",
        });
      }
    } catch (e) {
      console.error("Auto-roast failed:", e);
    } finally {
      setLoading(false);
    }
  }, [transactions, userId, currency, loading]);

  // Trigger on every new transaction
  useEffect(() => {
    if (transactions.length > 0 && transactions.length !== lastRoastedCount) {
      const timer = setTimeout(() => {
        triggerAutoRoast();
      }, 1500); // 1.5s delay so UI settles first
      return () => clearTimeout(timer);
    }
  }, [transactions.length]);

  // Request push notification permission on mount
  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  if (!banner || dismissed) {
    return loading ? (
      <div className="flex items-center gap-3 bg-zinc-900 border border-zinc-800 rounded-2xl px-4 py-3 animate-pulse">
        <div className="w-5 h-5 border-2 border-orange-500 border-t-transparent rounded-full animate-spin shrink-0" />
        <p className="text-zinc-400 text-sm">🔥 AI is analyzing your transaction...</p>
      </div>
    ) : null;
  }

  return (
    <div className="bg-gradient-to-r from-orange-500/10 to-pink-500/10 border border-orange-500/40 rounded-2xl p-4 space-y-2 animate-in slide-in-from-top-2 duration-300">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-lg">🔥</span>
          <span className="text-orange-400 font-bold text-sm">Auto-Roast</span>
          <span className="text-xs bg-orange-500/20 text-orange-400 border border-orange-500/30 px-2 py-0.5 rounded-full">
            {transactions.length} transactions · {banner.total}
          </span>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="text-zinc-600 hover:text-zinc-400 transition-colors shrink-0 text-xs">
          ✕
        </button>
      </div>
      <p className="text-zinc-300 text-sm leading-relaxed italic">"{banner.roast}..."</p>
      <div className="flex gap-2">
        <button
          onClick={() => { onRoastReady(banner.roast); setDismissed(true); }}
          className="flex-1 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold py-2 rounded-xl transition-all active:scale-95">
          View Full Roast 🔥
        </button>
        <button
          onClick={triggerAutoRoast}
          className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs rounded-xl transition-all active:scale-95">
          Refresh
        </button>
      </div>
    </div>
  );
}
