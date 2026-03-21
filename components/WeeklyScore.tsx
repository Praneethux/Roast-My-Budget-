"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import { Transaction } from "@/lib/types";
import { calculateWeeklyScore, getScoreLabel } from "@/lib/gamification";

const NEGATIVE_MOODS = ["sad", "stressed", "anxious", "bored"];

interface Props {
  userId: string;
  transactions: Transaction[];
}

interface WeeklyScoreRecord {
  score: number;
  total_spend: number;
  top_mood: string;
  week_start: string;
}

export default function WeeklyScore({ userId, transactions }: Props) {
  const [savedScores, setSavedScores] = useState<WeeklyScoreRecord[]>([]);
  const supabase = createClient();

  useEffect(() => {
    supabase.from("weekly_scores").select("*")
      .eq("user_id", userId)
      .order("week_start", { ascending: false })
      .limit(4)
      .then(({ data }) => { if (data) setSavedScores(data); });
  }, [userId]);

  // Calculate live score from current transactions
  const totalSpend = transactions.reduce((s, t) => s + t.amount, 0);
  const moodCounts: Record<string, number> = {};
  transactions.forEach(t => { moodCounts[t.mood] = (moodCounts[t.mood] || 0) + 1; });
  const topMood = Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "happy";
  const isNegativeMood = NEGATIVE_MOODS.includes(topMood);
  const liveScore = transactions.length > 0 ? calculateWeeklyScore(totalSpend, transactions.length, isNegativeMood) : 0;
  const { label, color, emoji } = getScoreLabel(liveScore);

  async function saveScore() {
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    await supabase.from("weekly_scores").upsert({
      user_id: userId,
      week_start: weekStart.toISOString().split("T")[0],
      score: liveScore,
      total_spend: totalSpend,
      top_mood: topMood,
    }, { onConflict: "user_id,week_start" });
    const { data } = await supabase.from("weekly_scores").select("*")
      .eq("user_id", userId).order("week_start", { ascending: false }).limit(4);
    if (data) setSavedScores(data);
  }

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDash = ((100 - liveScore) / 100) * circumference;

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4">
      <h2 className="font-bold text-white">📊 Weekly Damage Score</h2>

      <div className="flex items-center gap-6">
        {/* Circular gauge */}
        <div className="relative w-32 h-32 shrink-0">
          <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r={radius} fill="none" stroke="#27272a" strokeWidth="10" />
            <circle cx="60" cy="60" r={radius} fill="none"
              stroke={liveScore >= 60 ? "#f97316" : liveScore >= 30 ? "#eab308" : "#22c55e"}
              strokeWidth="10"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDash}
              strokeLinecap="round"
              className="transition-all duration-700"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-black text-white">{liveScore}</span>
            <span className="text-xs text-zinc-500">/100</span>
          </div>
        </div>

        <div className="space-y-2 flex-1">
          <div className={`text-lg font-bold ${color}`}>{emoji} {label}</div>
          <p className="text-zinc-400 text-xs">Total: ${totalSpend.toFixed(2)} · Top mood: {topMood}</p>
          {transactions.length > 0 && (
            <button onClick={saveScore}
              className="text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-3 py-1.5 rounded-lg transition-colors">
              💾 Save this week's score
            </button>
          )}
        </div>
      </div>

      {/* Past weeks */}
      {savedScores.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-zinc-500 font-medium uppercase tracking-wider">Past Weeks</p>
          <div className="grid grid-cols-2 gap-2">
            {savedScores.map(s => {
              const { emoji: e, color: c } = getScoreLabel(s.score);
              return (
                <div key={s.week_start} className="bg-zinc-800 rounded-xl px-3 py-2 flex justify-between items-center">
                  <div>
                    <p className="text-xs text-zinc-400">{new Date(s.week_start).toLocaleDateString("en", { month: "short", day: "numeric" })}</p>
                    <p className={`text-sm font-bold ${c}`}>{e} {s.score}/100</p>
                  </div>
                  <p className="text-xs text-zinc-500">${s.total_spend}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
