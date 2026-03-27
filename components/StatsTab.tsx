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
import { useCurrency } from "@/context/CurrencyContext";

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
  const { formatAmount } = useCurrency();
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

  // Fintech palette vars
  const S = {
    bg:       "var(--color-bg)",
    surface:  "var(--color-surface)",
    surface2: "var(--color-surface-2)",
    border:   "var(--color-border)",
    borderMid:"var(--color-border-mid)",
    gain:     "var(--color-gain)",
    loss:     "var(--color-loss)",
    accent:   "var(--color-accent)",
    text:     "var(--color-text)",
    muted:    "var(--color-text-2)",
    subtle:   "var(--color-text-3)",
    card:     "var(--shadow-card)",
  };

  return (
    <div className="space-y-4">
      {/* ── Level / XP header ─────────────────────────────────────────── */}
      <div className="gcard p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest mb-1" style={{ color: S.subtle }}>
              Player Progress
            </p>
            <p className="text-lg font-black bg-gradient-to-r from-orange-400 to-pink-500 bg-clip-text text-transparent">
              Level {level} · {levelTitle}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-wide" style={{ color: S.subtle }}>XP</p>
            <p className="text-base font-black num-tick" style={{ color: S.accent }}>{xp}</p>
          </div>
        </div>
        <div>
          <div className="h-2 rounded-full overflow-hidden" style={{ background: S.surface2 }}>
            <div className="h-full rounded-full transition-all duration-700"
              style={{ width: `${xpProgress}%`, background: "linear-gradient(90deg,#f97316,#ec4899)" }} />
          </div>
          <div className="flex justify-between text-[11px] mt-1.5" style={{ color: S.subtle }}>
            <span>{earnedKeys.size} / {allBadges.length} badges</span>
            <span>{xpToNext} XP to next level</span>
          </div>
        </div>
      </div>

      {/* ── Toggle ────────────────────────────────────────────────────── */}
      <div className="rounded-2xl p-1.5" style={{ background: S.surface, border: `1px solid ${S.border}` }}>
        <div className="flex rounded-xl overflow-hidden" style={{ background: S.bg }}>
          {[
            { key: "badges" as View, label: `Badges · ${earnedKeys.size}/${allBadges.length}` },
            { key: "score"  as View, label: "Weekly Score" },
          ].map(v => (
            <button key={v.key} type="button" onClick={() => setActiveView(v.key)}
              className={`flex-1 py-2.5 text-xs font-semibold rounded-xl transition-all duration-200 cursor-pointer ${
                activeView === v.key ? "text-white" : "text-[#475569] hover:text-[#94A3B8]"
              }`}
              style={activeView === v.key ? { background: "linear-gradient(135deg,#f97316,#ec4899)" } : {}}>
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Badges ────────────────────────────────────────────────────── */}
      {activeView === "badges" && (
        <div className="gcard p-4 space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-white text-sm tracking-tight">Badge Collection</h2>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
              style={{ background: S.surface2, color: S.muted, border: `1px solid ${S.border}` }}>
              {earnedKeys.size}/{allBadges.length} earned
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {sortedBadges.map((badge) => {
              const earned = earnedKeys.has(badge.key);
              const earnedAt = badgeDateMap[badge.key];
              return (
                <div key={badge.key}
                  className={`rounded-xl p-3 flex items-center gap-2.5 transition-all duration-200 ${earned ? "animate-slide-up" : ""}`}
                  style={{
                    background: earned ? "linear-gradient(135deg, rgba(249,115,22,0.08), rgba(236,72,153,0.04))" : "rgba(255,255,255,0.02)",
                    border: `1px solid ${earned ? "rgba(249,115,22,0.22)" : "rgba(255,255,255,0.05)"}`,
                    opacity: earned ? 1 : 0.4,
                    filter: earned ? "none" : "grayscale(1)",
                    boxShadow: earned ? "0 0 16px rgba(249,115,22,0.06)" : "none"
                  }}>
                  <div className={`text-2xl shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${earned ? "" : ""}`}
                    style={{ background: earned ? "rgba(249,115,22,0.10)" : "rgba(255,255,255,0.03)" }}>
                    {badge.emoji}
                  </div>
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-xs font-bold leading-tight truncate" style={{ color: S.text }}>{badge.name}</p>
                    <p className="text-[10px] leading-snug line-clamp-2" style={{ color: S.subtle }}>
                      {earned ? badge.description : `Unlock: ${badge.description}`}
                    </p>
                    {earned && earnedAt && (
                      <p className="text-[10px]" style={{ color: "#334155" }}>
                        {new Date(earnedAt).toLocaleDateString("en", { month: "short", day: "numeric" })}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Weekly Score ──────────────────────────────────────────────── */}
      {activeView === "score" && (
        <div className="gcard p-5 space-y-5">
          <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
            {/* Circular gauge — fintech style */}
            <div className="relative w-32 h-32 shrink-0">
              <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r={radius} fill="none" stroke="var(--color-surface-2)" strokeWidth="10"/>
                <circle cx="60" cy="60" r={radius} fill="none"
                  stroke={liveScore >= 60 ? "#ef4444" : liveScore >= 30 ? "#f59e0b" : "#22c55e"}
                  strokeWidth="10"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDash}
                  strokeLinecap="round"
                  className="transition-all duration-700"/>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-black num-tick" style={{ color: S.text }}>{liveScore}</span>
                <span className="text-[11px]" style={{ color: S.subtle }}>/100</span>
              </div>
            </div>
            <div className="space-y-2.5 flex-1 text-center sm:text-left">
              <p className={`text-sm font-bold ${scoreColor}`}>{scoreEmoji} {scoreLabel}</p>
              <div className="space-y-1">
                <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                  <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
                    style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.2)" }}>
                    {formatAmount(totalSpend)} spent
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full"
                    style={{ background: S.surface2, color: S.muted, border: `1px solid ${S.border}` }}>
                    mood: {topMood}
                  </span>
                </div>
              </div>
              {transactions.length > 0 && (
                <button type="button" onClick={saveScore}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition-all duration-200 cursor-pointer hover:scale-105 active:scale-95"
                  style={{ background: S.surface2, color: S.muted, border: `1px solid ${S.border}` }}>
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
                  Save this week
                </button>
              )}
            </div>
          </div>

          {savedScores.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: S.subtle }}>Past 4 weeks</p>
              <div className="grid grid-cols-2 gap-2">
                {savedScores.map((s) => {
                  const { emoji: pastEmoji } = getScoreLabel(s.score);
                  const scoreIsGood = s.score < 30;
                  return (
                    <div key={s.week_start} className="rounded-xl px-3 py-2.5 flex items-center justify-between"
                      style={{ background: S.surface2, border: `1px solid ${S.border}` }}>
                      <div>
                        <p className="text-[10px] mb-0.5" style={{ color: S.subtle }}>
                          {new Date(s.week_start).toLocaleDateString("en", { month: "short", day: "numeric" })}
                        </p>
                        <p className="text-xs font-bold" style={{ color: scoreIsGood ? "#22c55e" : "#ef4444" }}>
                          {pastEmoji} {s.score}/100
                        </p>
                      </div>
                      <p className="text-[11px] tabular-nums" style={{ color: S.muted }}>{formatAmount(s.total_spend)}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {bestWeekScore !== null && (
            <div className="rounded-xl px-4 py-2.5 text-xs text-center font-semibold"
              style={{ background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.2)", color: "#22c55e" }}>
              Best week: {bestWeekScore}/100
            </div>
          )}
        </div>
      )}

      {/* ── New badge toast ────────────────────────────────────────────── */}
      {newBadge && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-40 animate-slide-up">
          <div className="rounded-2xl px-4 py-3 flex items-center gap-3"
            style={{ background: S.surface, border: "1px solid rgba(249,115,22,0.4)", boxShadow: "0 8px 32px rgba(249,115,22,0.2)" }}>
            <span className="text-2xl">{newBadge.emoji}</span>
            <div>
              <p className="text-xs font-bold text-orange-400">New badge unlocked!</p>
              <p className="text-sm font-semibold" style={{ color: S.text }}>{newBadge.name}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

