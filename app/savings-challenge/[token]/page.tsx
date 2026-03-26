"use client";
import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase";
import Link from "next/link";

interface FriendChallenge {
  id: string;
  share_token: string;
  creator_id: string;
  challenger_id: string | null;
  goal_name: string;
  target_amount: number;
  deadline: string;
  creator_saved: number;
  challenger_saved: number;
  status: string;
  created_at: string;
}

function ProgressBar({ pct, color, label, amount, target }: {
  pct: number; color: string; label: string; amount: number; target: number;
}) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <span className="text-xs font-semibold text-zinc-400">{label}</span>
        <span className="text-xs font-bold" style={{ color }}>
          ${amount.toFixed(2)} / ${target.toFixed(2)}
        </span>
      </div>
      <div className="h-3 bg-white/[0.06] rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${Math.min(pct, 100)}%`, background: color }}
        />
      </div>
      <div className="text-right text-xs text-zinc-600">{Math.round(pct)}%</div>
    </div>
  );
}

function Confetti() {
  const pieces = Array.from({ length: 18 }, (_, i) => i);
  const colors = ["#f97316", "#ec4899", "#22c55e", "#3b82f6", "#a855f7", "#f59e0b"];
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl">
      {pieces.map(i => (
        <div
          key={i}
          className="absolute w-2 h-2 rounded-sm animate-bounce"
          style={{
            left: `${(i / pieces.length) * 100}%`,
            top: `${Math.random() * 60}%`,
            background: colors[i % colors.length],
            animationDelay: `${i * 0.1}s`,
            animationDuration: `${0.8 + Math.random() * 0.6}s`,
            opacity: 0.7,
          }}
        />
      ))}
    </div>
  );
}

export default function SavingsChallengePage() {
  const params = useParams();
  const token = params?.token as string;

  const [challenge, setChallenge] = useState<FriendChallenge | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [addingProgress, setAddingProgress] = useState(false);
  const [progressVal, setProgressVal] = useState("");
  const [showInput, setShowInput] = useState(false);
  const [user, setUser] = useState<{ id: string } | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const supabase = createClient();

  const fetchChallenge = useCallback(async () => {
    if (!token) return;
    const { data } = await supabase
      .from("friend_savings_challenges")
      .select("*")
      .eq("share_token", token)
      .single();
    setChallenge(data as FriendChallenge | null);
    setLoading(false);
  }, [token]);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    fetchChallenge();
  }, [fetchChallenge]);

  async function joinChallenge() {
    if (!challenge || !user) return;
    setJoining(true);
    setError("");
    const { error: err } = await supabase
      .from("friend_savings_challenges")
      .update({ challenger_id: user.id, status: "active" })
      .eq("id", challenge.id);
    if (err) setError("Could not join. Are you already in a challenge?");
    else await fetchChallenge();
    setJoining(false);
  }

  async function addProgress() {
    const amount = parseFloat(progressVal);
    if (!challenge || !user || isNaN(amount) || amount <= 0) return;
    setAddingProgress(true);
    const isCreator = user.id === challenge.creator_id;
    const field = isCreator ? "creator_saved" : "challenger_saved";
    const current = isCreator ? challenge.creator_saved : challenge.challenger_saved;
    const newAmount = Math.min(current + amount, challenge.target_amount);

    const creatorDone = isCreator
      ? newAmount >= challenge.target_amount
      : challenge.creator_saved >= challenge.target_amount;
    const challengerDone = !isCreator
      ? newAmount >= challenge.target_amount
      : challenge.challenger_saved >= challenge.target_amount;
    const newStatus = creatorDone && challengerDone ? "complete" : "active";

    await supabase
      .from("friend_savings_challenges")
      .update({ [field]: newAmount, status: newStatus })
      .eq("id", challenge.id);

    setProgressVal("");
    setShowInput(false);
    await fetchChallenge();
    setAddingProgress(false);
  }

  function copyLink() {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function nativeShare() {
    try {
      await navigator.share({ title: `💰 ${challenge?.goal_name}`, url: window.location.href });
    } catch {
      copyLink();
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-2 border-orange-500 border-t-transparent animate-spin" />
          <p className="text-zinc-500 text-sm">Loading challenge…</p>
        </div>
      </main>
    );
  }

  if (!challenge) {
    return (
      <main className="min-h-screen bg-[#0a0a0a] text-white flex flex-col items-center justify-center px-4">
        <div className="text-5xl mb-4">🔍</div>
        <p className="text-white font-bold text-lg mb-1">Challenge not found</p>
        <p className="text-zinc-500 text-sm mb-6">This link may be invalid or expired</p>
        <Link href="/" className="bg-orange-500 hover:bg-orange-600 text-white font-bold px-6 py-3 rounded-2xl transition-all">
          ← Back to App
        </Link>
      </main>
    );
  }

  const creatorPct = (challenge.creator_saved / challenge.target_amount) * 100;
  const challengerPct = challenge.challenger_id
    ? (challenge.challenger_saved / challenge.target_amount) * 100
    : 0;

  const daysLeft = Math.ceil((new Date(challenge.deadline).getTime() - Date.now()) / 86400000);
  const isCreator = user?.id === challenge.creator_id;
  const isChallenger = user?.id === challenge.challenger_id;
  const canJoin = user && !isCreator && !challenge.challenger_id;
  const isParticipant = isCreator || isChallenger;
  const isComplete = challenge.status === "complete";
  const creatorWinning = challenge.creator_saved >= challenge.challenger_saved;

  const myPct = isCreator ? creatorPct : challengerPct;
  const theirPct = isCreator ? challengerPct : creatorPct;
  const winning = myPct >= theirPct;

  return (
    <main className="min-h-screen bg-[#0a0a0a] text-white px-4 py-8 max-w-lg mx-auto">
      {/* Header */}
      <div className="text-center mb-6 space-y-1">
        <div className="inline-flex items-center gap-2 bg-orange-500/10 border border-orange-500/20 rounded-full px-4 py-1.5 mb-2">
          <span className="text-orange-400 text-xs font-bold tracking-wider uppercase">Friend Challenge</span>
        </div>
        <h1 className="text-2xl font-black text-white">{challenge.goal_name}</h1>
        <p className="text-zinc-500 text-sm">
          {daysLeft > 0 ? `${daysLeft} days left` : daysLeft === 0 ? "Last day!" : "Challenge ended"}
          {" · "}
          Goal: <span className="text-orange-400 font-bold">${challenge.target_amount.toFixed(2)}</span>
        </p>
      </div>

      {/* Completion celebration */}
      {isComplete && (
        <div className="relative bg-gradient-to-br from-yellow-500/10 to-orange-500/10 border border-yellow-500/30 rounded-2xl p-5 text-center mb-4 overflow-hidden">
          <Confetti />
          <div className="relative z-10 space-y-2">
            <div className="text-4xl">🏆</div>
            <p className="text-white font-black text-xl">Challenge Complete!</p>
            <p className="text-yellow-400 text-sm font-semibold">
              {creatorWinning ? "Creator" : "Challenger"} reached the goal first! 🎉
            </p>
          </div>
        </div>
      )}

      {/* Progress cards */}
      <div className="bg-[#141414] border border-white/[0.06] rounded-2xl p-5 space-y-5 mb-4">
        {/* VS header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-orange-500/20 flex items-center justify-center text-sm">👤</div>
            <div>
              <p className="text-white text-xs font-bold">Creator</p>
              {isCreator && <p className="text-orange-400 text-[10px]">You</p>}
            </div>
          </div>
          <div className="bg-white/[0.04] border border-white/[0.08] rounded-full px-3 py-1">
            <span className="text-zinc-500 text-xs font-bold">VS</span>
          </div>
          <div className="flex items-center gap-2 flex-row-reverse">
            <div className="w-8 h-8 rounded-full bg-pink-500/20 flex items-center justify-center text-sm">
              {challenge.challenger_id ? "👤" : "❓"}
            </div>
            <div className="text-right">
              <p className="text-white text-xs font-bold">Challenger</p>
              {isChallenger && <p className="text-pink-400 text-[10px]">You</p>}
              {!challenge.challenger_id && <p className="text-zinc-600 text-[10px]">Waiting...</p>}
            </div>
          </div>
        </div>

        {/* Who's winning badge */}
        {challenge.challenger_id && !isComplete && (
          <div className="text-center">
            <span className={`text-xs font-bold px-3 py-1 rounded-full ${
              challenge.creator_saved > challenge.challenger_saved
                ? "bg-orange-500/15 text-orange-400 border border-orange-500/30"
                : challenge.challenger_saved > challenge.creator_saved
                ? "bg-pink-500/15 text-pink-400 border border-pink-500/30"
                : "bg-white/[0.06] text-zinc-400 border border-white/[0.08]"
            }`}>
              {challenge.creator_saved > challenge.challenger_saved
                ? "🔥 Creator is winning"
                : challenge.challenger_saved > challenge.creator_saved
                ? "🔥 Challenger is winning"
                : "⚖️ Tied!"}
            </span>
          </div>
        )}

        {/* Progress bars */}
        <ProgressBar
          pct={creatorPct}
          color="#f97316"
          label={`Creator${isCreator ? " (You)" : ""}`}
          amount={challenge.creator_saved}
          target={challenge.target_amount}
        />
        <ProgressBar
          pct={challengerPct}
          color="#ec4899"
          label={challenge.challenger_id ? `Challenger${isChallenger ? " (You)" : ""}` : "Challenger (waiting)"}
          amount={challenge.challenger_saved}
          target={challenge.target_amount}
        />
      </div>

      {/* Add progress (participants) */}
      {isParticipant && !isComplete && (
        <div className="bg-[#141414] border border-white/[0.06] rounded-2xl p-4 mb-4 space-y-3">
          <p className="text-white text-sm font-bold">
            {winning ? "🔥 You're leading!" : "💪 Close the gap!"}
          </p>
          {showInput ? (
            <div className="flex gap-2">
              <div className="relative flex-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 text-sm pointer-events-none">$</span>
                <input
                  // eslint-disable-next-line jsx-a11y/no-autofocus
                  autoFocus
                  type="text"
                  inputMode="decimal"
                  value={progressVal}
                  onChange={e => setProgressVal(e.target.value.replace(/[^0-9.]/g, ""))}
                  onKeyDown={e => e.key === "Enter" && addProgress()}
                  placeholder="0.00"
                  className="w-full bg-[#0a0a0a] border border-white/[0.10] focus:border-orange-500 text-white rounded-xl pl-8 pr-3 py-2.5 text-sm outline-none min-h-[44px] transition-all"
                />
              </div>
              <button
                onClick={addProgress}
                disabled={addingProgress}
                className="bg-green-500 hover:bg-green-600 text-white text-sm font-bold px-4 rounded-xl min-h-[44px] transition-all disabled:opacity-50 cursor-pointer"
              >
                {addingProgress ? "..." : "✓"}
              </button>
              <button
                onClick={() => { setShowInput(false); setProgressVal(""); }}
                className="bg-white/[0.06] text-zinc-400 text-sm px-3 rounded-xl min-h-[44px] hover:bg-white/[0.10] transition-all cursor-pointer"
              >
                ✕
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowInput(true)}
              className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-xl transition-all hover:scale-[1.02] active:scale-95 cursor-pointer text-sm"
            >
              + Log savings
            </button>
          )}
        </div>
      )}

      {/* Join challenge */}
      {canJoin && (
        <div className="bg-[#141414] border border-orange-500/30 rounded-2xl p-5 mb-4 text-center space-y-3">
          <div className="text-3xl">🤝</div>
          <p className="text-white font-bold">You're invited!</p>
          <p className="text-zinc-500 text-sm">Accept this challenge and compete with the creator to reach the savings goal.</p>
          {error && <p className="text-red-400 text-xs">{error}</p>}
          <button
            onClick={joinChallenge}
            disabled={joining}
            className="w-full bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-400 hover:to-pink-400 text-white font-black py-3.5 rounded-xl transition-all hover:scale-[1.02] active:scale-95 cursor-pointer disabled:opacity-50 text-sm"
          >
            {joining ? "Joining..." : "🎯 Accept Challenge"}
          </button>
        </div>
      )}

      {/* Not signed in */}
      {!user && (
        <div className="bg-[#141414] border border-white/[0.06] rounded-2xl p-5 mb-4 text-center space-y-3">
          <p className="text-zinc-400 text-sm">Sign in to accept this challenge</p>
          <Link
            href="/"
            className="inline-block bg-orange-500 hover:bg-orange-600 text-white font-bold px-6 py-2.5 rounded-xl transition-all"
          >
            Sign In
          </Link>
        </div>
      )}

      {/* Share buttons */}
      <div className="bg-[#141414] border border-white/[0.06] rounded-2xl p-4 space-y-3">
        <p className="text-zinc-500 text-xs font-semibold uppercase tracking-wider">Share this challenge</p>
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={copyLink}
            className="flex flex-col items-center gap-1.5 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] rounded-xl py-3 transition-all cursor-pointer"
          >
            <span className="text-lg">{copied ? "✅" : "🔗"}</span>
            <span className="text-zinc-400 text-xs">{copied ? "Copied!" : "Copy link"}</span>
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`💰 I challenge you to save $${challenge.target_amount} for "${challenge.goal_name}"! ${window?.location?.href || ""}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center gap-1.5 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] rounded-xl py-3 transition-all cursor-pointer"
          >
            <span className="text-lg">💬</span>
            <span className="text-zinc-400 text-xs">WhatsApp</span>
          </a>
          <button
            onClick={nativeShare}
            className="flex flex-col items-center gap-1.5 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] rounded-xl py-3 transition-all cursor-pointer"
          >
            <span className="text-lg">↗️</span>
            <span className="text-zinc-400 text-xs">Share</span>
          </button>
        </div>
      </div>

      <div className="mt-6 text-center">
        <Link href="/" className="text-zinc-600 hover:text-white text-sm transition-colors">
          ← Roast My Budget
        </Link>
      </div>
    </main>
  );
}
