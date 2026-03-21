"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import { Transaction } from "@/lib/types";
import { BADGE_DEFINITIONS, getEarnedBadges, BadgeDef } from "@/lib/gamification";

interface StoredBadge {
  badge_key: string;
  badge_name: string;
  badge_emoji: string;
  earned_at: string;
}

interface Props {
  userId: string;
  transactions: Transaction[];
  roastCount: number;
}

export default function BadgesPanel({ userId, transactions, roastCount }: Props) {
  const [earnedKeys, setEarnedKeys] = useState<Set<string>>(new Set());
  const [newBadge, setNewBadge] = useState<BadgeDef | null>(null);
  const supabase = createClient();

  useEffect(() => {
    fetchEarnedBadges();
  }, [userId]);

  useEffect(() => {
    if (transactions.length > 0) checkAndAwardBadges();
  }, [transactions.length]);

  useEffect(() => {
    if (roastCount > 0) awardBadge("first_roast");
  }, [roastCount]);

  async function fetchEarnedBadges() {
    const { data } = await supabase.from("badges").select("badge_key").eq("user_id", userId);
    if (data) setEarnedKeys(new Set(data.map((b: { badge_key: string }) => b.badge_key)));
  }

  async function awardBadge(key: string) {
    if (earnedKeys.has(key)) return;
    const def = BADGE_DEFINITIONS.find(b => b.key === key);
    if (!def) return;
    const { error } = await supabase.from("badges").insert({
      user_id: userId,
      badge_key: def.key,
      badge_name: def.name,
      badge_emoji: def.emoji,
    });
    if (!error) {
      setEarnedKeys(prev => new Set([...prev, key]));
      setNewBadge(def);
      setTimeout(() => setNewBadge(null), 3000);
    }
  }

  async function checkAndAwardBadges() {
    const earned = getEarnedBadges(transactions);
    for (const badge of earned) {
      await awardBadge(badge.key);
    }
  }

  const allBadges = BADGE_DEFINITIONS;

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="font-bold text-white">🎖️ Badges</h2>
        <span className="text-xs text-zinc-500">{earnedKeys.size}/{allBadges.length} earned</span>
      </div>

      {/* New badge toast */}
      {newBadge && (
        <div className="bg-orange-500/20 border border-orange-500 rounded-xl p-3 flex items-center gap-3 animate-pulse">
          <span className="text-2xl">{newBadge.emoji}</span>
          <div>
            <p className="text-orange-400 font-bold text-sm">New Badge Unlocked!</p>
            <p className="text-white text-sm">{newBadge.name}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-4 gap-2">
        {allBadges.map(badge => {
          const earned = earnedKeys.has(badge.key);
          return (
            <div key={badge.key}
              title={`${badge.name}: ${badge.description}`}
              className={`flex flex-col items-center gap-1 p-2 rounded-xl border transition-all cursor-default ${
                earned
                  ? "bg-zinc-800 border-orange-500/50"
                  : "bg-zinc-900 border-zinc-800 opacity-40 grayscale"
              }`}>
              <span className="text-2xl">{badge.emoji}</span>
              <span className="text-xs text-center text-zinc-400 leading-tight">{badge.name}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
