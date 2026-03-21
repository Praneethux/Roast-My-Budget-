"use client";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase";
import { Transaction } from "@/lib/types";
import {
  BADGE_DEFINITIONS,
  getEarnedBadges,
  BadgeDef,
  calculateWeeklyScore,
  getScoreLabel,
} from "@/lib/gamification";

interface Props {
  userId: string;
  transactions: Transaction[];
  roastCount: number;
}

interface StoredBadge {
  badge_key: string;
  badge_name: string;
  badge_emoji: string;
  earned_at: string;
}

interface WeeklyScoreRecord {
  score: number;
  total_spend: number;
  top_mood: string;
  week_start: string;
}

const NEGATIVE_MOODS: Array<Transaction["mood"]> = [
  "sad",
  "stressed",
  "anxious",
  "bored",
];

type View = "badges" | "score";

export default function StatsTab({ userId, transactions, roastCount }: Props) {
  const [earnedKeys, setEarnedKeys] = useState<Set<string>>(new Set());
  const [badgeRecords, setBadgeRecords] = useState<StoredBadge[]>([]);
  const [newBadge, setNewBadge] = useState<BadgeDef | null>(null);
  const [activeView, setActiveView] = useState<View>("badges");
  const [savedScores, setSavedScores] = useState<WeeklyScoreRecord[]>([]);

  const supabase = createClient();

  useEffect(() => {
    void fetchEarnedBadges();
    void fetchSavedScores();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  useEffect(() => {
    if (transactions.length > 0) {
      void checkAndAwardBadges();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transactions.length]);

  useEffect(() => {
    if (roastCount > 0) {
      void awardBadge("first_roast");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roastCount]);

  async function fetchEarnedBadges() {
    const { data } = await supabase
      .from("badges")
      .select("*")
      .eq("user_id", userId);
    if (data) {
      const typed = data as StoredBadge[];
      setBadgeRecords(typed);
      setEarnedKeys(new Set(typed.map((b) => b.badge_key)));
    }
  }

  async function awardBadge(key: string) {
    if (earnedKeys.has(key)) return;
    const def = BADGE_DEFINITIONS.find((b) => b.key === key);
    if (!def) return;
    const { error } = await supabase.from("badges").insert({
      user_id: userId,
      badge_key: def.key,
      badge_name: def.name,
      badge_emoji: def.emoji,
    });
    if (!error) {
      setEarnedKeys((prev) => new Set([...prev, key]));
      setNewBadge(def);
      void fetchEarnedBadges();
      setTimeout(() => setNewBadge(null), 3000);
    }
  }

  async function checkAndAwardBadges() {
    const earned = getEarnedBadges(transactions);
    // Award sequentially to preserve potential toast ordering
    // eslint-disable-next-line no-restricted-syntax
    for (const badge of earned) {
      // eslint-disable-next-line no-await-in-loop
      await awardBadge(badge.key);
    }
  }

  async function fetchSavedScores() {
    const { data } = await supabase
      .from("weekly_scores")
      .select("*")
      .eq("user_id", userId)
      .order("week_start", { ascending: false })
      .limit(4);
    if (data) {
      setSavedScores(data as WeeklyScoreRecord[]);
    }
  }

  const totalSpend = useMemo(
    () => transactions.reduce((sum, t) => sum + t.amount, 0),
    [transactions]
  );

  const { liveScore, topMood } = useMemo(() => {
    const moodCounts: Record<string, number> = {};
    transactions.forEach((t) => {
      moodCounts[t.mood] = (moodCounts[t.mood] || 0) + 1;
    });
    const top =
      Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ||
      "happy";
    const isNegativeMood = NEGATIVE_MOODS.includes(top as Transaction["mood"]);
    const score =
      transactions.length > 0
        ? calculateWeeklyScore(totalSpend, transactions.length, isNegativeMood)
        : 0;
    return { liveScore: score, topMood: top };
  }, [transactions, totalSpend]);

  const { label: scoreLabel, color: scoreColor, emoji: scoreEmoji } =
    getScoreLabel(liveScore);

  async function saveScore() {
    if (transactions.length === 0) return;
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    await supabase
      .from("weekly_scores")
      .upsert(
        {
          user_id: userId,
          week_start: weekStart.toISOString().split("T")[0],
          score: liveScore,
          total_spend: totalSpend,
          top_mood: topMood,
        },
        { onConflict: "user_id,week_start" }
      );
    await fetchSavedScores();
  }

  const level = useMemo(() => Math.floor(earnedKeys.size / 2) + 1, [earnedKeys]);
  const xp = useMemo(
    () => earnedKeys.size * 10 + roastCount * 5,
    [earnedKeys.size, roastCount]
  );
  const nextLevelXp = useMemo(() => level * 30, [level]);
  const xpToNext = Math.max(nextLevelXp - xp, 0);
  const xpProgress = nextLevelXp > 0 ? Math.min((xp / nextLevelXp) * 100, 100) : 0;

  const levelTitle = useMemo(() => {
    if (level <= 1) return "Budget Rookie";
    if (level === 2) return "Spend Watcher";
    if (level === 3) return "Savings Starter";
    if (level === 4) return "Roast Veteran";
    return "Budget Master 🏆";
  }, [level]);

  const allBadges = BADGE_DEFINITIONS;
  const badgeDateMap = useMemo(() => {
    const map: Record<string, string> = {};
    badgeRecords.forEach((b) => {
      map[b.badge_key] = b.earned_at;
    });
    return map;
  }, [badgeRecords]);

  const sortedBadges = useMemo(() => {
    return [...allBadges].sort((a, b) => {
      const aEarned = earnedKeys.has(a.key);
      const bEarned = earnedKeys.has(b.key);
      if (aEarned === bEarned) return a.name.localeCompare(b.name);
      return aEarned ? -1 : 1;
    });
  }, [allBadges, earnedKeys]);

  const bestWeekScore =
    savedScores.length > 0
      ? savedScores.reduce(
          (min, s) => (s.score < min ? s.score : min),
          savedScores[0]?.score ?? 0
        )
      : null;

  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const strokeDash = ((100 - liveScore) / 100) * circumference;

  return (
    <div className="space-y-4">
      {/* Level header */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs text-zinc-500 uppercase tracking-wide">
              Player Progress
            </p>
            <p className="text-lg font-black bg-gradient-to-r from-orange-400 to-pink-500 bg-clip-text text-transparent">
              Level {level} · {levelTitle}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-zinc-500">XP</p>
            <p className="text-sm font-semibold text-white">{xp} XP</p>
          </div>
        </div>
        <div className="mt-1">
          <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-orange-500 to-pink-500 rounded-full transition-all duration-700"
              style={{ width: `${xpProgress}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-zinc-500 mt-1">
            <span>{earnedKeys.size} / {allBadges.length} badges</span>
            <span>{xpToNext} XP to next level</span>
          </div>
        </div>
      </div>

      {/* Toggle */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-2">
        <div className="flex bg-zinc-950 rounded-2xl p-1">
          <button
            type="button"
            onClick={() => setActiveView("badges")}
            className={`flex-1 flex flex-col items-center gap-0.5 py-2 rounded-2xl text-xs font-medium transition-all ${
              activeView === "badges"
                ? "bg-orange-500 text-white"
                : "text-zinc-400"
            }`}
          >
            <span className="text-sm">🎖️ Badges · {earnedKeys.size}/8</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveView("score")}
            className={`flex-1 flex flex-col items-center gap-0.5 py-2 rounded-2xl text-xs font-medium transition-all ${
              activeView === "score"
                ? "bg-orange-500 text-white"
                : "text-zinc-400"
            }`}
          >
            <span className="text-sm">📊 Weekly Score</span>
          </button>
        </div>
      </div>

      {/* Content */}
      {activeView === "badges" && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-white text-sm">Badge Collection</h2>
            <span className="text-xs text-zinc-500">
              {earnedKeys.size}/{allBadges.length} earned
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {sortedBadges.map((badge) => {
              const earned = earnedKeys.has(badge.key);
              const earnedAt = badgeDateMap[badge.key];
              return (
                <div
                  key={badge.key}
                  className={`rounded-xl p-3 flex items-center gap-3 border transition-all ${
                    earned
                      ? "bg-zinc-800 border-orange-500/40"
                      : "bg-zinc-900 border-zinc-800 opacity-50 grayscale"
                  }`}
                >
                  <div className="text-2xl">
                    <span>{badge.emoji}</span>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-white leading-tight">
                      {badge.name}
                    </p>
                    <p className="text-[11px] text-zinc-500 leading-snug">
                      {earned ? badge.description : `Unlock: ${badge.description}`}
                    </p>
                    {earned && earnedAt && (
                      <p className="text-[10px] text-zinc-600">
                        Earned{" "}
                        {new Date(earnedAt).toLocaleDateString("en", {
                          month: "short",
                          day: "numeric",
                        })}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeView === "score" && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-4">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
            {/* Circular gauge */}
            <div className="relative w-32 h-32 shrink-0">
              <svg
                className="w-32 h-32 -rotate-90"
                viewBox="0 0 120 120"
              >
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="#27272a"
                  strokeWidth="10"
                />
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke={
                    liveScore >= 60
                      ? "#ef4444"
                      : liveScore >= 30
                      ? "#eab308"
                      : "#22c55e"
                  }
                  strokeWidth="10"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDash}
                  strokeLinecap="round"
                  className="transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-black text-white">
                  {liveScore}
                </span>
                <span className="text-xs text-zinc-500">/100</span>
              </div>
            </div>
            <div className="space-y-2 flex-1 text-center sm:text-left">
              <div className={`text-sm font-bold ${scoreColor}`}>
                {scoreEmoji} {scoreLabel}
              </div>
              <p className="text-xs text-zinc-400">
                Total: ${totalSpend.toFixed(2)} · Top mood: {topMood}
              </p>
              {transactions.length > 0 && (
                <button
                  type="button"
                  onClick={saveScore}
                  className="inline-flex items-center justify-center text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-3 py-1.5 rounded-lg transition-colors"
                >
                  💾 Save this week
                </button>
              )}
            </div>
          </div>

          {savedScores.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs text-zinc-500 font-medium uppercase tracking-wider">
                Past 4 weeks
              </p>
              <div className="grid grid-cols-2 gap-2">
                {savedScores.map((s) => {
                  const { emoji: pastEmoji } = getScoreLabel(s.score);
                  return (
                    <div
                      key={s.week_start}
                      className="bg-zinc-800 rounded-xl px-3 py-2 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-[11px] text-zinc-400">
                          {new Date(s.week_start).toLocaleDateString("en", {
                            month: "short",
                            day: "numeric",
                          })}
                        </p>
                        <p className="text-xs font-semibold text-white">
                          {pastEmoji} {s.score}/100
                        </p>
                      </div>
                      <p className="text-[11px] text-zinc-500">
                        ${s.total_spend.toFixed(2)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {bestWeekScore !== null && (
            <div className="bg-emerald-500/15 border border-emerald-500/40 rounded-xl px-3 py-2 text-xs text-emerald-300 text-center">
              🏅 Best week: {bestWeekScore}/100
            </div>
          )}
        </div>
      )}

      {/* New badge toast */}
      {newBadge && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-40">
          <div className="bg-zinc-900 border border-orange-500/60 rounded-2xl px-4 py-3 shadow-lg shadow-orange-500/30 flex items-center gap-3 transform transition-all">
            <span className="text-2xl">{newBadge.emoji}</span>
            <div className="space-y-0.5">
              <p className="text-xs font-bold text-orange-400">
                New badge unlocked!
              </p>
              <p className="text-sm text-white">{newBadge.name}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

