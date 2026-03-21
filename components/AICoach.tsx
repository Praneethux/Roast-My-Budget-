"use client";
import { useState, useEffect } from "react";
import { Transaction } from "@/lib/types";

type TipType = "warning" | "praise" | "challenge";

interface Props {
  transactions: Transaction[];
  userId: string;
}

export default function AICoach({ transactions, userId }: Props) {
  const [tip, setTip] = useState("");
  const [loading, setLoading] = useState(false);
  const [lastFetched, setLastFetched] = useState("");
  const [tipType, setTipType] = useState<TipType>("challenge");

  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = localStorage.getItem("coach_tip");
    const storedDate = localStorage.getItem("coach_tip_date");
    if (storedDate === today && stored) {
      try {
        const parsed = JSON.parse(stored) as { tip: string; type: TipType };
        setTip(parsed.tip);
        setTipType(parsed.type);
        setLastFetched(today);
      } catch {
        // ignore
      }
    }
  }, [today]);

  async function fetchTip() {
    if (lastFetched === today || loading || transactions.length === 0) return;
    setLoading(true);
    try {
      const categoryMap: Record<string, number> = {};
      transactions.forEach((t) => {
        categoryMap[t.category] = (categoryMap[t.category] || 0) + t.amount;
      });
      const topCategory =
        Object.entries(categoryMap).sort((a, b) => b[1] - a[1])[0]?.[0] || "misc";
      const stressSpending = transactions
        .filter((t) => t.mood === "stressed")
        .reduce((s, t) => s + t.amount, 0);
      const totalSpend = transactions.reduce((s, t) => s + t.amount, 0);

      const res = await fetch("/api/coach-tip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topCategory,
          stressSpending,
          totalSpend,
          transactionCount: transactions.length,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setTip(data.tip);
      setTipType(data.type || "challenge");
      setLastFetched(today);
      localStorage.setItem(
        "coach_tip",
        JSON.stringify({ tip: data.tip, type: data.type })
      );
      localStorage.setItem("coach_tip_date", today);
    } catch {
      setTip("Add more transactions to get personalized tips!");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (transactions.length === 0 || lastFetched === today) return;
    const storedDate = localStorage.getItem("coach_tip_date");
    if (storedDate !== today) {
      fetchTip();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transactions.length]);

  if (transactions.length === 0) return null;

  const bgClass =
    tipType === "warning"
      ? "bg-yellow-500/10 border-yellow-500/30"
      : tipType === "praise"
      ? "bg-green-500/10 border-green-500/30"
      : "bg-orange-500/10 border-orange-500/30";

  return (
    <div className={`rounded-2xl border p-4 space-y-3 ${bgClass}`}>
      <div className="flex justify-between items-start">
        <div>
          <h3 className="font-bold text-white text-sm">🤖 Daily Coach Tip</h3>
          <p className="text-zinc-600 text-xs">Refreshes daily</p>
        </div>
        <button
          type="button"
          onClick={fetchTip}
          disabled={lastFetched === today || loading}
          className="text-xs bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed text-zinc-300 px-3 py-1.5 rounded-lg transition-colors cursor-pointer min-h-[44px]"
        >
          {loading ? "..." : lastFetched === today ? "Today" : "New Tip"}
        </button>
      </div>
      {loading && !tip ? (
        <div className="h-12 bg-zinc-800/50 rounded-xl animate-pulse" />
      ) : (
        <p className="text-zinc-300 text-sm">{tip || "Tap New Tip to get started."}</p>
      )}
    </div>
  );
}
