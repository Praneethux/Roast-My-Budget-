"use client";
import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import { GAMES, getUnlockedGames } from "@/lib/games";
import SpinWheel from "./games/SpinWheel";
import SwipeToSave from "./games/SwipeToSave";
import SpendOrSave from "./games/MindGame1";
import BudgetMemory from "./games/MindGame2";
import BudgetPuzzle from "./games/BudgetPuzzle";
import BudgetBlaster from "./games/BudgetBlaster";

/* SVG icons — no emoji as UI chrome (ui-ux-pro-max rule) */
function IconArrowLeft({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 12H5M12 19l-7-7 7-7"/>
    </svg>
  );
}
function IconLock({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="11" width="18" height="11" rx="2"/>
      <path d="M7 11V7a5 5 0 0110 0v4"/>
    </svg>
  );
}
function IconCheck({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  );
}
function IconPlay({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <polygon points="5 3 19 12 5 21 5 3"/>
    </svg>
  );
}
function IconTarget({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
    </svg>
  );
}

interface Props { userId: string; }

export default function GamesHub({ userId }: Props) {
  const [completedChallenges, setCompletedChallenges] = useState(0);
  const [activeGame, setActiveGame] = useState<string | null>(null);
  const [showBanner, setShowBanner] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    supabase.from("savings_challenges")
      .select("id", { count: "exact" })
      .eq("user_id", userId)
      .eq("completed", true)
      .then(({ count }) => setCompletedChallenges(count || 0));
  }, [userId]);

  const unlocked = getUnlockedGames(completedChallenges);

  function renderGame() {
    const close = () => setActiveGame(null);
    switch (activeGame) {
      case "spin_wheel":    return <SpinWheel userId={userId} onClose={close} />;
      case "swipe_save":    return <SwipeToSave onClose={close} />;
      case "spend_or_save": return <SpendOrSave onClose={close} />;
      case "budget_memory": return <BudgetMemory onClose={close} />;
      case "budget_puzzle": return <BudgetPuzzle onClose={close} />;
      case "budget_blaster":return <BudgetBlaster onClose={close} />;
      default: return null;
    }
  }

  /* ── Active game view ── */
  if (activeGame) {
    const game = GAMES.find(g => g.key === activeGame);
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveGame(null)}
            aria-label="Back to games"
            className="flex items-center justify-center rounded-xl transition-all duration-150 min-w-[44px] min-h-[44px] cursor-pointer text-[#94A3B8] hover:text-white"
            style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)" }}>
            <IconArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="font-black text-white text-base">{game?.name}</h2>
            <p className="text-[#475569] text-xs">{game?.description}</p>
          </div>
        </div>
        {renderGame()}
      </div>
    );
  }

  const progressPct = Math.min((completedChallenges / 5) * 100, 100);

  return (
    <div className="space-y-4">
      {/* Daily challenge banner */}
      {showBanner && (
        <div className="rounded-2xl p-4 flex justify-between items-start gap-3"
          style={{ background: "rgba(249,115,22,0.06)", border: "1px solid rgba(249,115,22,0.18)" }}>
          <div className="flex items-start gap-2.5">
            <IconTarget className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-orange-400 font-bold text-xs tracking-wide uppercase mb-0.5">Daily Challenge</p>
              <p className="text-[#94A3B8] text-sm leading-snug">
                Complete a savings goal to unlock today's game reward
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowBanner(false)}
            aria-label="Dismiss"
            className="text-[#475569] hover:text-[#94A3B8] shrink-0 cursor-pointer min-w-[24px] min-h-[24px] flex items-center justify-center transition-colors">
            <svg className="w-3.5 h-3.5" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth={1.5}>
              <path d="M1 1l10 10M11 1L1 11"/>
            </svg>
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="font-black text-white text-lg tracking-tight">Game Pack</h2>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full"
          style={{ background: "var(--color-surface-2)", color: "#94A3B8", border: "1px solid var(--color-border)" }}>
          {unlocked.length}/{GAMES.length} unlocked
        </span>
      </div>

      {/* Progress card — fintech style */}
      <div className="rounded-2xl p-5 space-y-4"
        style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", boxShadow: "var(--shadow-card)" }}>
        <div className="flex justify-between items-center">
          <p className="text-[#94A3B8] text-xs font-medium">Savings challenges completed</p>
          <span className="num-tick font-black text-sm" style={{ color: "var(--color-accent)" }}>
            {completedChallenges}/5
          </span>
        </div>

        {/* Progress track */}
        <div className="space-y-2">
          <div className="h-2 rounded-full overflow-hidden" style={{ background: "var(--color-surface-2)" }}>
            <div className="h-full rounded-full transition-all duration-700"
              style={{ width: `${progressPct}%`, background: "linear-gradient(90deg, #f97316, #ec4899)" }} />
          </div>
          {/* Milestone dots */}
          <div className="flex justify-between px-0.5">
            {[1, 2, 3, 4, 5].map(n => (
              <div key={n} className="flex flex-col items-center gap-1">
                <div className={`w-2.5 h-2.5 rounded-full border-2 transition-all duration-300 ${
                  completedChallenges >= n
                    ? "bg-orange-500 border-orange-500 shadow-sm shadow-orange-500/40"
                    : "border-[#334155]"
                }`} style={completedChallenges < n ? { background: "var(--color-surface-2)" } : {}} />
              </div>
            ))}
          </div>
        </div>

        {/* Status line */}
        <p className="text-xs" style={{ color: "#475569" }}>
          {completedChallenges >= 5
            ? "🎉 All games unlocked!"
            : `${5 - Math.min(completedChallenges, 5)} more challenge${5 - completedChallenges > 1 ? "s" : ""} to unlock all games`}
        </p>
      </div>

      {/* Games grid */}
      <div className="grid grid-cols-2 gap-3">
        {GAMES.map(game => {
          const isUnlocked = unlocked.includes(game.key);
          return (
            <button key={game.key}
              onClick={() => isUnlocked && setActiveGame(game.key)}
              disabled={!isUnlocked}
              className={`relative rounded-2xl p-4 text-left space-y-3 transition-all duration-200 ${
                isUnlocked
                  ? "hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] cursor-pointer"
                  : "cursor-not-allowed"
              }`}
              style={{
                background: "var(--color-surface)",
                border: `1px solid ${isUnlocked ? "var(--color-border-mid)" : "var(--color-border)"}`,
                boxShadow: "var(--shadow-card)",
                opacity: isUnlocked ? 1 : 0.45,
              }}>

              {/* Status badge */}
              <div className={`absolute top-3 right-3 flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                isUnlocked
                  ? "text-emerald-400"
                  : "text-[#475569]"
              }`}
                style={{
                  background: isUnlocked ? "rgba(34,197,94,0.1)" : "var(--color-surface-2)",
                  border: `1px solid ${isUnlocked ? "rgba(34,197,94,0.2)" : "var(--color-border)"}`,
                }}>
                {isUnlocked
                  ? <><IconPlay className="w-2.5 h-2.5" /> Play</>
                  : <><IconLock className="w-2.5 h-2.5" /> Locked</>}
              </div>

              {/* Lock overlay */}
              {!isUnlocked && (
                <div className="absolute inset-0 flex items-center justify-center rounded-2xl"
                  style={{ background: "rgba(2,6,23,0.5)", backdropFilter: "blur(3px)" }}>
                  <div className="text-center space-y-1 px-3">
                    <IconLock className="w-6 h-6 mx-auto text-[#475569]" />
                    <p className="text-[#475569] text-xs leading-tight">{game.unlockRequirement}</p>
                  </div>
                </div>
              )}

              {/* Game emoji (data content — emoji OK) */}
              <span className="text-3xl">{game.emoji}</span>

              <div>
                <p className="font-bold text-sm text-[#F8FAFC]">{game.name}</p>
                <p className="text-[#475569] text-xs mt-0.5 leading-tight">{game.description}</p>
              </div>

              {isUnlocked && (
                <div className="flex items-center gap-1">
                  <IconCheck className="w-3 h-3 text-emerald-400" />
                  <span className="text-emerald-400 text-[10px] font-semibold">Unlocked</span>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* How-to-unlock tip */}
      {completedChallenges === 0 && (
        <div className="rounded-2xl p-4 text-center space-y-1"
          style={{ background: "rgba(249,115,22,0.06)", border: "1px solid rgba(249,115,22,0.15)" }}>
          <p className="text-orange-400 font-bold text-sm">How to unlock games</p>
          <p className="text-[#94A3B8] text-xs leading-relaxed">
            Go to the Savings tab → Create a challenge → Complete it → Come back here!
          </p>
        </div>
      )}
    </div>
  );
}
