"use client";
import { useEffect, useState, useCallback } from "react";
import { nanoid } from "nanoid";
import { createClient } from "@/lib/supabase";
import { useCurrency } from "@/context/CurrencyContext";

interface SavingsGoal {
  id: string;
  title: string;
  goal_amount: number;
  saved_amount: number;
  deadline: string | null;
  completed: boolean;
  created_at: string;
}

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
}

type ActiveSheet = null | "new-goal" | "new-friend-challenge";

function Confetti() {
  const pieces = [0,1,2,3,4,5,6,7,8,9,10,11];
  const colors = ["#f97316","#ec4899","#22c55e","#3b82f6","#a855f7","#f59e0b"];
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-xl">
      {pieces.map(i => (
        <div key={i} className="absolute w-1.5 h-1.5 rounded-sm animate-bounce opacity-70"
          style={{
            left: `${(i / pieces.length) * 100}%`,
            top: `${10 + (i % 4) * 20}%`,
            background: colors[i % colors.length],
            animationDelay: `${i * 0.08}s`,
            animationDuration: `${0.7 + (i % 3) * 0.25}s`,
          }} />
      ))}
    </div>
  );
}

export default function SavingsChallenge({ userId }: { userId: string }) {
  const { formatAmount } = useCurrency();
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [friendChallenges, setFriendChallenges] = useState<FriendChallenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);

  // New goal form
  const [title, setTitle] = useState("");
  const [goalAmt, setGoalAmt] = useState("");
  const [deadline, setDeadline] = useState("");
  const [adding, setAdding] = useState(false);
  const [goalFormError, setGoalFormError] = useState("");

  // New friend challenge form
  const [fcGoalName, setFcGoalName] = useState("");
  const [fcTarget, setFcTarget] = useState("");
  const [fcDeadline, setFcDeadline] = useState("");
  const [creatingFC, setCreatingFC] = useState(false);
  const [fcFormError, setFcFormError] = useState("");
  const [newChallengeToken, setNewChallengeToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Inline save input
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savingVal, setSavingVal] = useState("");

  // Friend challenge progress input
  const [fcProgressId, setFcProgressId] = useState<string | null>(null);
  const [fcProgressVal, setFcProgressVal] = useState("");
  const [fcProgressSaving, setFcProgressSaving] = useState(false);

  const supabase = createClient();

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const [goalsRes, fcRes] = await Promise.all([
      supabase.from("savings_challenges")
        .select("*").eq("user_id", userId).order("created_at", { ascending: false }),
      supabase.from("friend_savings_challenges")
        .select("*")
        .or(`creator_id.eq.${userId},challenger_id.eq.${userId}`)
        .order("created_at", { ascending: false }),
    ]);
    if (goalsRes.data) setGoals(goalsRes.data);
    if (fcRes.data) setFriendChallenges(fcRes.data as FriendChallenge[]);
    setLoading(false);
  }, [userId]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // ── Personal goal CRUD ────────────────────────────────────────────────────
  async function addGoal(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) { setGoalFormError("Goal name is required"); return; }
    const amt = parseFloat(goalAmt);
    if (!goalAmt || isNaN(amt) || amt <= 0) { setGoalFormError("Enter a valid goal amount"); return; }
    setGoalFormError("");
    setAdding(true);
    await supabase.from("savings_challenges").insert({
      user_id: userId, title, goal_amount: parseFloat(goalAmt), deadline: deadline || null,
    });
    setTitle(""); setGoalAmt(""); setDeadline("");
    setActiveSheet(null);
    setAdding(false);
    fetchAll();
  }

  async function commitSaving(id: string, current: number, max: number) {
    const amount = parseFloat(savingVal);
    if (!amount || isNaN(amount) || amount <= 0) return;
    const newAmt = Math.min(current + amount, max);
    await supabase.from("savings_challenges")
      .update({ saved_amount: newAmt, completed: newAmt >= max }).eq("id", id);
    setSavingId(null); setSavingVal("");
    fetchAll();
  }

  async function deleteGoal(id: string) {
    await supabase.from("savings_challenges").delete().eq("id", id);
    setGoals(prev => prev.filter(g => g.id !== id));
  }

  // ── Friend challenge CRUD ─────────────────────────────────────────────────
  async function createFriendChallenge(e: React.FormEvent) {
    e.preventDefault();
    if (!fcGoalName.trim()) { setFcFormError("Challenge name is required"); return; }
    const amt = parseFloat(fcTarget);
    if (!fcTarget || isNaN(amt) || amt <= 0) { setFcFormError("Enter a valid target amount"); return; }
    if (!fcDeadline) { setFcFormError("Set a deadline for the challenge"); return; }
    setFcFormError("");
    setCreatingFC(true);
    const token = "SAVE-" + nanoid(8).toUpperCase();
    const { error } = await supabase.from("friend_savings_challenges").insert({
      share_token: token,
      creator_id: userId,
      goal_name: fcGoalName,
      target_amount: parseFloat(fcTarget),
      deadline: fcDeadline,
      creator_saved: 0,
      status: "pending",
    });
    if (!error) {
      setNewChallengeToken(token);
      setFcGoalName(""); setFcTarget(""); setFcDeadline("");
      fetchAll();
    }
    setCreatingFC(false);
  }

  function getShareUrl(token: string) {
    if (typeof window === "undefined") return "";
    return `${window.location.origin}/challenge/${token}`;
  }

  async function copyShareLink(token: string) {
    await navigator.clipboard.writeText(getShareUrl(token));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function nativeShare(fc: FriendChallenge) {
    const url = getShareUrl(fc.share_token);
    try {
      await navigator.share({
        title: `💰 ${fc.goal_name} Challenge`,
        text: `I challenge you to save $${fc.target_amount} for "${fc.goal_name}"!`,
        url,
      });
    } catch {
      copyShareLink(fc.share_token);
    }
  }

  async function addFcProgress(fc: FriendChallenge) {
    const amount = parseFloat(fcProgressVal);
    if (isNaN(amount) || amount <= 0) return;
    setFcProgressSaving(true);
    const isCreator = userId === fc.creator_id;
    const field = isCreator ? "creator_saved" : "challenger_saved";
    const current = isCreator ? fc.creator_saved : fc.challenger_saved;
    const newAmt = Math.min(current + amount, fc.target_amount);

    const creatorDone = isCreator
      ? newAmt >= fc.target_amount
      : fc.creator_saved >= fc.target_amount;
    const challengerDone = !isCreator
      ? newAmt >= fc.target_amount
      : fc.challenger_saved >= fc.target_amount;

    await supabase.from("friend_savings_challenges")
      .update({ [field]: newAmt, status: creatorDone && challengerDone ? "complete" : "active" })
      .eq("id", fc.id);

    setFcProgressId(null); setFcProgressVal("");
    fetchAll();
    setFcProgressSaving(false);
  }

  // ── Loading skeleton ──────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="bg-[#141414] border border-white/[0.06] rounded-2xl p-5 space-y-4">
        <div className="flex justify-between items-center">
          <div className="skeleton skeleton-text w-40 h-5" />
          <div className="skeleton w-16 h-7 rounded-lg" />
        </div>
        {[1, 2].map(i => (
          <div key={i} className="bg-[#1c1c1c] rounded-xl p-4 space-y-3">
            <div className="skeleton skeleton-text w-48 h-4" />
            <div className="skeleton w-full h-2.5 rounded-full" />
            <div className="flex justify-between">
              <div className="skeleton skeleton-text w-24 h-3" />
              <div className="skeleton skeleton-text w-20 h-3" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const shareUrl = newChallengeToken ? getShareUrl(newChallengeToken) : "";

  return (
    <div className="space-y-4">
      {/* ── Personal Goals Section ─────────────────────────────────────────── */}
      <div className="bg-[#141414] border border-white/[0.06] rounded-2xl p-5 space-y-4 shadow-lg shadow-black/30">
        <div className="flex justify-between items-center">
          <h2 className="font-bold text-white">💰 Savings Challenges</h2>
          <button
            onClick={() => setActiveSheet(activeSheet === "new-goal" ? null : "new-goal")}
            className="text-xs bg-orange-500 hover:bg-orange-600 text-white px-3 py-1.5 rounded-lg font-medium transition-all duration-200 hover:scale-105 hover:shadow-lg hover:shadow-orange-500/30 active:scale-95 cursor-pointer"
          >
            {activeSheet === "new-goal" ? "Cancel" : "+ New"}
          </button>
        </div>

        {/* New goal form */}
        {activeSheet === "new-goal" && (
          <form onSubmit={addGoal} className="bg-[#1c1c1c] border border-white/[0.06] rounded-xl p-4 space-y-3 animate-slide-up">
            <input value={title} onChange={e => setTitle(e.target.value)}
              placeholder="e.g. No coffee for a month"
              className="w-full bg-[#141414] border border-white/[0.08] focus:border-orange-500 text-white rounded-xl px-3 py-2.5 text-sm outline-none min-h-[44px] transition-all"
              required />
            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 text-sm pointer-events-none">$</span>
                <input type="text" inputMode="decimal" value={goalAmt}
                  onChange={e => setGoalAmt(e.target.value.replace(/[^0-9.]/g, ""))}
                  placeholder="Goal amount"
                  className="w-full bg-[#141414] border border-white/[0.08] focus:border-orange-500 text-white rounded-xl pl-7 pr-3 py-2.5 text-sm outline-none min-h-[44px] transition-all"
                  required />
              </div>
              <input type="date" value={deadline} onChange={e => setDeadline(e.target.value)}
                className="bg-[#141414] border border-white/[0.08] focus:border-orange-500 text-white rounded-xl px-3 py-2.5 text-sm outline-none min-h-[44px] transition-all" />
            </div>
            {goalFormError && <p className="text-red-400 text-xs -mt-1">{goalFormError}</p>}
            <button type="submit" disabled={adding}
              className={`w-full bg-orange-500 text-white font-bold py-2.5 rounded-xl text-sm transition-all duration-200 ${
                adding ? "opacity-60 cursor-not-allowed" : "cursor-pointer hover:bg-orange-600 hover:scale-[1.02] active:scale-95"
              }`}>
              {adding ? "Adding..." : "Start Challenge 🎯"}
            </button>
          </form>
        )}

        {/* Empty state */}
        {goals.length === 0 && activeSheet !== "new-goal" && (
          <div className="flex flex-col items-center py-8 space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-white/[0.04] border border-white/[0.06] flex items-center justify-center text-3xl">🐷</div>
            <p className="text-zinc-200 font-semibold">No savings goals yet</p>
            <p className="text-zinc-600 text-sm text-center max-w-[200px] leading-relaxed">Create your first challenge and start building healthy habits</p>
            <button onClick={() => setActiveSheet("new-goal")}
              className="mt-1 bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold px-5 py-2.5 rounded-xl transition-all hover:scale-105 active:scale-95 cursor-pointer">
              Start Saving 🎯
            </button>
          </div>
        )}

        {/* Goals list */}
        <div className="space-y-3">
          {goals.map(c => {
            const pct = Math.min((c.saved_amount / c.goal_amount) * 100, 100);
            const daysLeft = c.deadline ? Math.ceil((new Date(c.deadline).getTime() - Date.now()) / 86400000) : null;
            return (
              <div key={c.id} className={`relative rounded-xl p-4 space-y-3 border transition-all duration-200 ${
                c.completed ? "bg-green-950/20 border-green-700/30" : "bg-[#1c1c1c] border-white/[0.06] hover:border-white/[0.10]"
              }`}>
                {c.completed && <Confetti />}
                <div className="flex justify-between items-start">
                  <div className="flex-1 min-w-0 pr-2">
                    <p className="text-white font-medium text-sm">
                      {c.completed && <span className="text-green-400">✅ </span>}{c.title}
                    </p>
                    {daysLeft !== null && !c.completed && (
                      <p className={`text-xs mt-0.5 ${daysLeft < 7 ? "text-red-400" : "text-zinc-500"}`}>
                        {daysLeft > 0 ? `${daysLeft} days left` : "Deadline passed!"}
                      </p>
                    )}
                  </div>
                  <button onClick={() => deleteGoal(c.id)}
                    className="text-zinc-600 hover:text-red-400 text-xs rounded-lg min-w-[32px] min-h-[32px] flex items-center justify-center transition-all hover:bg-red-900/20 cursor-pointer shrink-0">
                    ✕
                  </button>
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-zinc-400">${c.saved_amount.toFixed(2)} saved</span>
                    <span className="text-zinc-500">Goal: ${c.goal_amount.toFixed(2)}</span>
                  </div>
                  <div className="h-2 bg-white/[0.06] rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${pct}%`, background: c.completed ? "#22c55e" : pct > 60 ? "#f97316" : "#3b82f6" }} />
                  </div>
                  <p className="text-xs text-right text-zinc-600">{pct.toFixed(0)}%</p>
                </div>

                {!c.completed && (
                  savingId === c.id ? (
                    <div className="flex gap-2 animate-slide-up">
                      <div className="relative flex-1">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 text-xs pointer-events-none">$</span>
                        <input
                          // eslint-disable-next-line jsx-a11y/no-autofocus
                          autoFocus type="text" inputMode="decimal" value={savingVal}
                          onChange={e => setSavingVal(e.target.value.replace(/[^0-9.]/g, ""))}
                          onKeyDown={e => e.key === "Enter" && commitSaving(c.id, c.saved_amount, c.goal_amount)}
                          placeholder="0.00"
                          className="w-full bg-[#141414] border border-white/[0.10] focus:border-green-500 text-white rounded-xl pl-7 pr-3 py-2 text-xs outline-none min-h-[38px] transition-all"
                        />
                      </div>
                      <button onClick={() => commitSaving(c.id, c.saved_amount, c.goal_amount)}
                        className="bg-green-500 hover:bg-green-600 text-white text-xs font-bold px-3 rounded-xl min-h-[38px] transition-colors cursor-pointer">✓</button>
                      <button onClick={() => { setSavingId(null); setSavingVal(""); }}
                        className="bg-white/[0.06] text-zinc-400 text-xs px-3 rounded-xl min-h-[38px] transition-colors hover:bg-white/[0.10] cursor-pointer">✕</button>
                    </div>
                  ) : (
                    <button onClick={() => { setSavingId(c.id); setSavingVal(""); }}
                      className="w-full text-xs bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] text-zinc-400 hover:text-white py-2 rounded-lg transition-all duration-200 cursor-pointer">
                      + Add savings
                    </button>
                  )
                )}
                {c.completed && <p className="text-center text-green-400 text-sm font-bold relative z-10">🏆 Challenge Complete!</p>}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Challenge a Friend Section ──────────────────────────────────────── */}
      <div className="bg-[#141414] border border-white/[0.06] rounded-2xl p-5 space-y-4 shadow-lg shadow-black/30">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="font-bold text-white">🤝 Challenge a Friend</h2>
            <p className="text-zinc-600 text-xs mt-0.5">Race to hit a savings goal together</p>
          </div>
          <button
            onClick={() => {
              setActiveSheet(activeSheet === "new-friend-challenge" ? null : "new-friend-challenge");
              setNewChallengeToken(null);
            }}
            className="text-xs bg-pink-500 hover:bg-pink-600 text-white px-3 py-1.5 rounded-lg font-medium transition-all duration-200 hover:scale-105 hover:shadow-lg hover:shadow-pink-500/30 active:scale-95 cursor-pointer"
          >
            {activeSheet === "new-friend-challenge" ? "Cancel" : "+ Challenge"}
          </button>
        </div>

        {/* New friend challenge form */}
        {activeSheet === "new-friend-challenge" && !newChallengeToken && (
          <form onSubmit={createFriendChallenge} className="bg-[#1c1c1c] border border-white/[0.06] rounded-xl p-4 space-y-3 animate-slide-up">
            <input value={fcGoalName} onChange={e => setFcGoalName(e.target.value)}
              placeholder="e.g. Save for a weekend trip 🏖️"
              className="w-full bg-[#141414] border border-white/[0.08] focus:border-pink-500 text-white rounded-xl px-3 py-2.5 text-sm outline-none min-h-[44px] transition-all"
              required />
            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 text-sm pointer-events-none">$</span>
                <input type="text" inputMode="decimal" value={fcTarget}
                  onChange={e => setFcTarget(e.target.value.replace(/[^0-9.]/g, ""))}
                  placeholder="Target"
                  className="w-full bg-[#141414] border border-white/[0.08] focus:border-pink-500 text-white rounded-xl pl-7 pr-3 py-2.5 text-sm outline-none min-h-[44px] transition-all"
                  required />
              </div>
              <input type="date" value={fcDeadline} onChange={e => setFcDeadline(e.target.value)}
                className="bg-[#141414] border border-white/[0.08] focus:border-pink-500 text-white rounded-xl px-3 py-2.5 text-sm outline-none min-h-[44px] transition-all"
                required />
            </div>
            {fcFormError && <p className="text-red-400 text-xs -mt-1">{fcFormError}</p>}
            <button type="submit" disabled={creatingFC}
              className={`w-full bg-gradient-to-r from-pink-500 to-orange-500 text-white font-bold py-2.5 rounded-xl text-sm transition-all duration-200 ${
                creatingFC ? "opacity-60 cursor-not-allowed" : "cursor-pointer hover:from-pink-400 hover:to-orange-400 hover:scale-[1.02] active:scale-95"
              }`}>
              {creatingFC ? "Creating..." : "🎯 Create Challenge"}
            </button>
          </form>
        )}

        {/* Share link after creation */}
        {newChallengeToken && (
          <div className="bg-green-950/20 border border-green-700/30 rounded-xl p-4 space-y-3 animate-slide-up">
            <p className="text-green-400 font-bold text-sm">✅ Challenge created! Share this link:</p>
            <div className="bg-[#141414] border border-white/[0.08] rounded-xl px-3 py-2.5 text-xs text-zinc-400 font-mono break-all">
              {shareUrl}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button onClick={() => copyShareLink(newChallengeToken)}
                className="flex flex-col items-center gap-1.5 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] rounded-xl py-3 transition-all cursor-pointer">
                <span className="text-lg">{copied ? "✅" : "🔗"}</span>
                <span className="text-zinc-400 text-xs">{copied ? "Copied!" : "Copy"}</span>
              </button>
              <a href={`https://wa.me/?text=${encodeURIComponent(`💰 Race me to save $${fcTarget} for "${fcGoalName}"! ${shareUrl}`)}`}
                target="_blank" rel="noopener noreferrer"
                className="flex flex-col items-center gap-1.5 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] rounded-xl py-3 transition-all cursor-pointer">
                <span className="text-lg">💬</span>
                <span className="text-zinc-400 text-xs">WhatsApp</span>
              </a>
              <button onClick={async () => {
                try {
                  await navigator.share({ title: `💰 Savings Challenge`, url: shareUrl });
                } catch { copyShareLink(newChallengeToken); }
              }}
                className="flex flex-col items-center gap-1.5 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] rounded-xl py-3 transition-all cursor-pointer">
                <span className="text-lg">↗️</span>
                <span className="text-zinc-400 text-xs">Share</span>
              </button>
            </div>
          </div>
        )}

        {/* Friend challenges empty state */}
        {friendChallenges.length === 0 && activeSheet !== "new-friend-challenge" && !newChallengeToken && (
          <div className="flex flex-col items-center py-6 space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-white/[0.04] border border-white/[0.06] flex items-center justify-center text-2xl">🤝</div>
            <p className="text-zinc-400 font-semibold text-sm">No friend challenges yet</p>
            <p className="text-zinc-600 text-xs text-center max-w-[180px]">Create a challenge and race your friends to a savings goal</p>
          </div>
        )}

        {/* Friend challenges list */}
        <div className="space-y-3">
          {friendChallenges.map(fc => {
            const isCreator = userId === fc.creator_id;
            const creatorPct = Math.min((fc.creator_saved / fc.target_amount) * 100, 100);
            const challengerPct = fc.challenger_id ? Math.min((fc.challenger_saved / fc.target_amount) * 100, 100) : 0;
            const daysLeft = Math.ceil((new Date(fc.deadline).getTime() - Date.now()) / 86400000);
            const myPct = isCreator ? creatorPct : challengerPct;
            const theirPct = isCreator ? challengerPct : creatorPct;
            const isComplete = fc.status === "complete";
            const isWinning = myPct > theirPct;
            const isTied = myPct === theirPct;
            const fcUrl = getShareUrl(fc.share_token);

            return (
              <div key={fc.id} className={`relative rounded-xl border p-4 space-y-3 transition-all duration-200 ${
                isComplete
                  ? "bg-yellow-950/20 border-yellow-700/30"
                  : "bg-[#1c1c1c] border-white/[0.06] hover:border-white/[0.10]"
              }`}>
                {isComplete && <Confetti />}

                {/* Header */}
                <div className="flex justify-between items-start relative z-10">
                  <div>
                    <p className="text-white font-semibold text-sm">{fc.goal_name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-zinc-600 text-xs">
                        {daysLeft > 0 ? `${daysLeft}d left` : "Ended"} · ${fc.target_amount.toFixed(0)} goal
                      </span>
                      {!isComplete && (
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                          isTied ? "bg-white/[0.06] text-zinc-400"
                          : isWinning ? "bg-orange-500/15 text-orange-400"
                          : "bg-red-500/15 text-red-400"
                        }`}>
                          {isTied ? "Tied" : isWinning ? "🔥 Winning" : "Behind"}
                        </span>
                      )}
                      {isComplete && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-yellow-500/15 text-yellow-400">
                          🏆 Complete
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button onClick={() => nativeShare(fc)}
                      className="text-zinc-600 hover:text-orange-400 text-xs rounded-lg min-w-[28px] min-h-[28px] flex items-center justify-center transition-all hover:bg-orange-900/20 cursor-pointer">
                      ↗
                    </button>
                  </div>
                </div>

                {/* Side-by-side progress bars */}
                <div className="space-y-2 relative z-10">
                  {/* Creator bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-zinc-400 font-medium flex items-center gap-1">
                        {isCreator ? "You" : "Creator"}
                        {fc.challenger_id && creatorPct > challengerPct && <span title="Leading">👑</span>}
                      </span>
                      <span className="text-orange-400 font-semibold">{formatAmount(fc.creator_saved)}</span>
                    </div>
                    <div className="h-2.5 bg-white/[0.06] rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-700 bg-orange-500"
                        style={{ width: `${creatorPct}%` }} />
                    </div>
                  </div>
                  {/* Challenger bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-zinc-400 font-medium flex items-center gap-1">
                        {!fc.challenger_id ? "Waiting for friend…" : (isCreator ? "Friend" : "You")}
                        {fc.challenger_id && challengerPct > creatorPct && <span title="Leading">👑</span>}
                      </span>
                      <span className="text-pink-400 font-semibold">
                        {fc.challenger_id ? formatAmount(fc.challenger_saved) : "—"}
                      </span>
                    </div>
                    <div className="h-2.5 bg-white/[0.06] rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-700 bg-pink-500"
                        style={{ width: `${challengerPct}%` }} />
                    </div>
                  </div>
                </div>

                {/* Pending share nudge — full share sheet */}
                {fc.status === "pending" && isCreator && (
                  <div className="relative z-10 bg-orange-500/10 border border-orange-500/20 rounded-xl px-3 py-3 space-y-2">
                    <p className="text-orange-400 text-xs font-semibold">Invite your friend to join</p>
                    <div className="text-center">
                      <span className="font-mono text-sm font-bold text-white tracking-widest bg-white/[0.06] px-3 py-1.5 rounded-lg inline-block">{fc.share_token}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button onClick={() => copyShareLink(fc.share_token)}
                        className="text-[11px] font-semibold py-1.5 px-2 rounded-lg bg-white/[0.06] text-zinc-300 hover:bg-white/[0.10] transition-colors">
                        {copied ? "Copied!" : "Copy link"}
                      </button>
                      <button onClick={() => {
                        const url = getShareUrl(fc.share_token);
                        const text = encodeURIComponent(`Join my savings challenge "${fc.goal_name}"! Use code ${fc.share_token} or tap: ${url}`);
                        window.open(`https://wa.me/?text=${text}`, "_blank");
                      }}
                        className="text-[11px] font-semibold py-1.5 px-2 rounded-lg bg-green-500/15 text-green-400 hover:bg-green-500/25 transition-colors">
                        WhatsApp
                      </button>
                      <button onClick={() => nativeShare(fc)}
                        className="text-[11px] font-semibold py-1.5 px-2 rounded-lg bg-orange-500 text-white hover:bg-orange-400 transition-colors">
                        Share
                      </button>
                    </div>
                  </div>
                )}

                {/* Add progress */}
                {!isComplete && fc.challenger_id && (isCreator || userId === fc.challenger_id) && (
                  <div className="relative z-10">
                    {fcProgressId === fc.id ? (
                      <div className="flex gap-2 animate-slide-up">
                        <div className="relative flex-1">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 text-xs pointer-events-none">$</span>
                          <input
                            // eslint-disable-next-line jsx-a11y/no-autofocus
                            autoFocus type="text" inputMode="decimal" value={fcProgressVal}
                            onChange={e => setFcProgressVal(e.target.value.replace(/[^0-9.]/g, ""))}
                            onKeyDown={e => e.key === "Enter" && addFcProgress(fc)}
                            placeholder="0.00"
                            className="w-full bg-[#141414] border border-white/[0.10] focus:border-pink-500 text-white rounded-xl pl-7 pr-3 py-2 text-xs outline-none min-h-[38px] transition-all"
                          />
                        </div>
                        <button onClick={() => addFcProgress(fc)} disabled={fcProgressSaving}
                          className="bg-pink-500 hover:bg-pink-600 text-white text-xs font-bold px-3 rounded-xl min-h-[38px] transition-colors cursor-pointer disabled:opacity-50">
                          {fcProgressSaving ? "…" : "✓"}
                        </button>
                        <button onClick={() => { setFcProgressId(null); setFcProgressVal(""); }}
                          className="bg-white/[0.06] text-zinc-400 text-xs px-3 rounded-xl min-h-[38px] transition-colors hover:bg-white/[0.10] cursor-pointer">
                          ✕
                        </button>
                      </div>
                    ) : (
                      <button onClick={() => { setFcProgressId(fc.id); setFcProgressVal(""); }}
                        className="w-full text-xs bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] text-zinc-400 hover:text-white py-2 rounded-lg transition-all duration-200 cursor-pointer">
                        + Log my savings
                      </button>
                    )}
                  </div>
                )}

                {isComplete && (
                  <p className="text-center text-yellow-400 text-sm font-bold relative z-10">
                    🏆 {creatorPct >= challengerPct ? (isCreator ? "You won!" : "Creator won!") : (isCreator ? "Friend won!" : "You won!")}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
