"use client";
import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";

interface Challenge {
  id: string;
  creator_id: string;
  creator_score: number;
  creator_roast: string | null;
  challenger_id: string | null;
  challenger_score: number | null;
  challenger_roast: string | null;
  status: string;
  created_at: string;
}

interface Props {
  userId: string;
}

function getScoreFromSpend(totalSpend: number): number {
  return Math.max(0, Math.min(100, Math.round(100 - totalSpend / 5)));
}

export default function FriendChallenge({ userId }: Props) {
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [creating, setCreating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [creatorScore, setCreatorScore] = useState(0);
  const [creatorRoast, setCreatorRoast] = useState("");
  const supabase = createClient();

  useEffect(() => {
    fetchLatestRoast();
    fetchMyChallenge();
  }, [userId]);

  async function fetchLatestRoast() {
    const { data } = await supabase
      .from("roast_history")
      .select("total_spend, roast_text")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();
    if (data) {
      setCreatorScore(getScoreFromSpend(Number(data.total_spend)));
      setCreatorRoast(data.roast_text || "");
    }
  }

  async function fetchMyChallenge() {
    const { data } = await supabase
      .from("challenges")
      .select("*")
      .or(`creator_id.eq.${userId},challenger_id.eq.${userId}`)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (data) setChallenge(data as Challenge);
  }

  async function createChallenge() {
    setCreating(true);
    try {
      const { data: latest } = await supabase
        .from("roast_history")
        .select("total_spend, roast_text")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

      const score = latest ? getScoreFromSpend(Number(latest.total_spend)) : 0;
      const roast = latest?.roast_text || "";

      const { data: inserted } = await supabase
        .from("challenges")
        .insert({
          creator_id: userId,
          creator_score: score,
          creator_roast: roast,
          status: "pending",
        })
        .select()
        .single();

      if (inserted) {
        setChallenge(inserted as Challenge);
        const url = `${typeof window !== "undefined" ? window.location.origin : "https://roastmybudget.app"}/challenge/${inserted.id}`;
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 3000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setCreating(false);
    }
  }

  async function copyLink() {
    if (!challenge) return;
    const url = `${typeof window !== "undefined" ? window.location.origin : ""}/challenge/${challenge.id}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  }

  const isCreator = challenge?.creator_id === userId;
  const isComplete = challenge?.status === "complete" || (challenge?.challenger_id && challenge?.challenger_score != null);

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4 mt-4">
      <h3 className="font-bold text-white text-sm">👥 Challenge a Friend</h3>
      <p className="text-zinc-400 text-xs">
        Share your roast score and challenge a friend to beat it!
      </p>

      {!challenge ? (
        <button
          type="button"
          onClick={createChallenge}
          disabled={creating}
          className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-xl text-sm transition-colors cursor-pointer min-h-[44px] disabled:opacity-50"
        >
          {creating ? "Creating..." : "🎯 Create Challenge"}
        </button>
      ) : isComplete ? (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-zinc-800 rounded-xl p-3 text-center">
              <p className="text-zinc-500 text-xs">You</p>
              <p className="text-white font-black">
                {isCreator ? challenge.creator_score : challenge.challenger_score ?? 0}/100
              </p>
              <p className="text-zinc-400 text-xs truncate">
                {isCreator ? "Creator" : "Challenger"}
              </p>
            </div>
            <div className="bg-zinc-800 rounded-xl p-3 text-center">
              <p className="text-zinc-500 text-xs">Friend</p>
              <p className="text-white font-black">
                {isCreator ? challenge.challenger_score ?? 0 : challenge.creator_score}/100
              </p>
              <p className="text-zinc-400 text-xs truncate">
                {isCreator ? "Challenger" : "Creator"}
              </p>
            </div>
          </div>
          <div className="text-center py-2">
            {(isCreator && (challenge.creator_score ?? 0) >= (challenge.challenger_score ?? 0)) ||
            (!isCreator && (challenge.challenger_score ?? 0) >= (challenge.creator_score ?? 0)) ? (
              <p className="text-orange-400 font-bold">🏆 You Win!</p>
            ) : (
              <p className="text-zinc-400 font-bold">😅 They Beat You!</p>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="bg-zinc-800 rounded-xl p-3">
            <p className="text-zinc-500 text-xs">YOUR SCORE</p>
            <p className="text-white font-black text-xl">{challenge.creator_score}/100</p>
          </div>
          <p className="text-zinc-500 text-xs">STATUS: Waiting for friend...</p>
          <button
            type="button"
            onClick={copyLink}
            className="w-full bg-zinc-700 hover:bg-zinc-600 text-white text-sm py-2 rounded-xl transition-colors cursor-pointer min-h-[44px]"
          >
            {copied ? "🔗 Link copied! Send to a friend" : "📤 Copy link again"}
          </button>
        </div>
      )}
    </div>
  );
}
