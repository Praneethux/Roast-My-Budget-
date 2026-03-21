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
      case "spin_wheel": return <SpinWheel userId={userId} onClose={close} />;
      case "swipe_save": return <SwipeToSave onClose={close} />;
      case "spend_or_save": return <SpendOrSave onClose={close} />;
      case "budget_memory": return <BudgetMemory onClose={close} />;
      case "budget_puzzle": return <BudgetPuzzle onClose={close} />;
      case "budget_blaster": return <BudgetBlaster onClose={close} />;
      default: return null;
    }
  }

  if (activeGame) {
    const game = GAMES.find(g => g.key === activeGame);
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveGame(null)}
            className="text-zinc-400 hover:text-white text-xl transition-all duration-150 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-zinc-800 active:scale-90 cursor-pointer"
          >
            ←
          </button>
          <h2 className="font-black text-white text-lg">{game?.emoji} {game?.name}</h2>
        </div>
        {renderGame()}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {showBanner && (
        <div className="bg-gradient-to-r from-orange-500/10 to-pink-500/10 border border-orange-500/30 rounded-2xl p-3 flex justify-between items-start gap-2">
          <p className="text-sm text-zinc-300">
            🎯 <span className="font-bold text-orange-400">Daily Challenge:</span> Complete a savings goal to unlock today's game reward
          </p>
          <button
            type="button"
            onClick={() => setShowBanner(false)}
            className="text-zinc-600 hover:text-zinc-400 shrink-0 text-xs"
          >
            ✕
          </button>
        </div>
      )}

      <div className="flex justify-between items-center">
        <h2 className="font-black text-white text-lg">🎮 Game Pack</h2>
        <span className="text-xs text-zinc-500">{unlocked.length}/{GAMES.length} unlocked</span>
      </div>

      {/* Progress + milestones */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
        <div className="flex justify-between items-center text-xs">
          <span className="text-zinc-400">Savings challenges completed</span>
          <span className="text-orange-400 font-bold">{completedChallenges}/5</span>
        </div>
        <div className="flex items-center gap-1 w-full">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="flex-1 flex flex-col items-center gap-1">
              <div
                className={`w-3 h-3 rounded-full border-2 transition-all ${
                  completedChallenges >= n
                    ? "bg-orange-500 border-orange-500"
                    : "bg-zinc-800 border-zinc-600"
                }`}
              />
              <div
                className={`h-1 w-full rounded-full ${
                  completedChallenges >= n ? "bg-orange-500" : "bg-zinc-800"
                }`}
              />
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="text-xl">🔥</span>
          {completedChallenges > 0 ? (
            <span className="text-zinc-300 font-medium">
              {completedChallenges} challenge{completedChallenges > 1 ? "s" : ""} completed
            </span>
          ) : (
            <span className="text-zinc-500">Start your streak today!</span>
          )}
        </div>
        <p className="text-xs text-zinc-500">
          {5 - Math.min(completedChallenges, 5) > 0
            ? `🔓 ${5 - Math.min(completedChallenges, 5)} more challenge${
                5 - Math.min(completedChallenges, 5) > 1 ? "s" : ""
              } to unlock all games`
            : "🎉 All games unlocked!"
          }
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
              className={`relative rounded-2xl p-4 text-left space-y-2 border transition-all duration-200 ease-expo-out ${
                isUnlocked
                  ? "bg-zinc-900 border-zinc-700 hover:border-orange-500/50 hover:bg-zinc-800 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-orange-500/10 active:translate-y-0 active:shadow-none active:scale-[0.98] cursor-pointer"
                  : "bg-zinc-900/50 border-zinc-800 cursor-not-allowed opacity-50"
              }`}>
              {isUnlocked ? (
                <span className="absolute top-2 right-2 text-xs bg-green-500/20 text-green-400 border border-green-600/30 px-1.5 py-0.5 rounded-full">
                  PLAY →
                </span>
              ) : (
                <span className="absolute top-2 right-2 text-xs bg-red-500/20 text-red-400 border border-red-600/30 px-1.5 py-0.5 rounded-full">
                  LOCKED
                </span>
              )}
              {!isUnlocked && (
                <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-zinc-950/60 backdrop-blur-sm">
                  <div className="text-center space-y-1">
                    <span className="text-2xl">🔒</span>
                    <p className="text-zinc-400 text-xs px-2">{game.unlockRequirement}</p>
                  </div>
                </div>
              )}
              <span className="text-3xl">{game.emoji}</span>
              <div>
                <p className={`font-bold text-sm ${isUnlocked ? "text-white" : "text-zinc-500"}`}>{game.name}</p>
                <p className="text-zinc-500 text-xs mt-0.5 leading-tight">{game.description}</p>
              </div>
              {isUnlocked && (
                <span className="inline-block text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full">
                  ✅ Unlocked
                </span>
              )}
            </button>
          );
        })}
      </div>

      {completedChallenges === 0 && (
        <div className="bg-orange-500/10 border border-orange-500/30 rounded-2xl p-4 text-center space-y-1">
          <p className="text-orange-400 font-bold text-sm">🎯 How to unlock games</p>
          <p className="text-zinc-400 text-xs">Go to the 💰 Savings tab → Create a challenge → Complete it → Come back here!</p>
        </div>
      )}
    </div>
  );
}
