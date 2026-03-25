"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";

interface Challenge {
  id: string;
  title: string;
  goal_amount: number;
  saved_amount: number;
  deadline: string | null;
  completed: boolean;
  created_at: string;
}

export default function SavingsChallenge({ userId }: { userId: string }) {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [goal, setGoal] = useState("");
  const [deadline, setDeadline] = useState("");
  const [adding, setAdding] = useState(false);
  // Inline save input state
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savingVal, setSavingVal] = useState("");
  const supabase = createClient();

  useEffect(() => { fetchChallenges(); }, [userId]);

  async function fetchChallenges() {
    setLoading(true);
    const { data } = await supabase.from("savings_challenges")
      .select("*").eq("user_id", userId).order("created_at", { ascending: false });
    if (data) setChallenges(data);
    setLoading(false);
  }

  async function addChallenge(e: React.FormEvent) {
    e.preventDefault();
    if (!title || !goal) return;
    setAdding(true);
    await supabase.from("savings_challenges").insert({
      user_id: userId,
      title,
      goal_amount: parseFloat(goal),
      deadline: deadline || null,
    });
    setTitle(""); setGoal(""); setDeadline("");
    setShowForm(false);
    setAdding(false);
    fetchChallenges();
  }

  async function commitSaving(id: string, current: number, goalAmt: number) {
    const amount = parseFloat(savingVal);
    if (!amount || isNaN(amount) || amount <= 0) return;
    const newAmount = Math.min(current + amount, goalAmt);
    const completed = newAmount >= goalAmt;
    await supabase.from("savings_challenges").update({ saved_amount: newAmount, completed }).eq("id", id);
    setSavingId(null);
    setSavingVal("");
    fetchChallenges();
  }

  async function deleteChallenge(id: string) {
    await supabase.from("savings_challenges").delete().eq("id", id);
    setChallenges(prev => prev.filter(c => c.id !== id));
  }

  // Skeleton cards during load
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

  return (
    <div className="bg-[#141414] border border-white/[0.06] rounded-2xl p-5 space-y-4 shadow-lg shadow-black/30">
      <div className="flex justify-between items-center">
        <h2 className="font-bold text-white">💰 Savings Challenges</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="text-xs bg-orange-500 hover:bg-orange-600 text-white px-3 py-1.5 rounded-lg font-medium transition-all duration-200 hover:scale-105 hover:shadow-lg hover:shadow-orange-500/30 active:scale-95 cursor-pointer"
        >
          {showForm ? "Cancel" : "+ New"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={addChallenge} className="bg-[#1c1c1c] border border-white/[0.06] rounded-xl p-4 space-y-3 animate-slide-up">
          <input value={title} onChange={e => setTitle(e.target.value)}
            placeholder="e.g. No coffee for a month"
            className="w-full bg-[#141414] border border-white/[0.08] focus:border-orange-500 text-white rounded-xl px-3 py-2.5 text-sm outline-none min-h-[44px] transition-all"
            required />
          <div className="grid grid-cols-2 gap-2">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 text-sm pointer-events-none">$</span>
              <input type="text" inputMode="decimal" value={goal} onChange={e => setGoal(e.target.value.replace(/[^0-9.]/g, ""))}
                placeholder="Goal amount" min="1"
                className="w-full bg-[#141414] border border-white/[0.08] focus:border-orange-500 text-white rounded-xl pl-7 pr-3 py-2.5 text-sm outline-none min-h-[44px] transition-all"
                required />
            </div>
            <input type="date" value={deadline} onChange={e => setDeadline(e.target.value)}
              className="bg-[#141414] border border-white/[0.08] focus:border-orange-500 text-white rounded-xl px-3 py-2.5 text-sm outline-none min-h-[44px] transition-all" />
          </div>
          <button type="submit" disabled={adding}
            className={`w-full bg-orange-500 text-white font-bold py-2.5 rounded-xl text-sm transition-all duration-200 ${
              adding ? "opacity-60 cursor-not-allowed" : "cursor-pointer hover:bg-orange-600 hover:scale-[1.02] active:scale-95"
            }`}>
            {adding ? "Adding..." : "Start Challenge 🎯"}
          </button>
        </form>
      )}

      {/* Empty state */}
      {challenges.length === 0 && !showForm && (
        <div className="flex flex-col items-center py-10 space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-white/[0.04] border border-white/[0.06] flex items-center justify-center text-3xl">
            🐷
          </div>
          <p className="text-zinc-200 font-semibold">No savings goals yet</p>
          <p className="text-zinc-600 text-sm text-center max-w-[200px] leading-relaxed">
            Create your first challenge and start building healthy habits
          </p>
          <button onClick={() => setShowForm(true)}
            className="mt-1 bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold px-5 py-2.5 rounded-xl transition-all hover:scale-105 active:scale-95 cursor-pointer">
            Start Saving 🎯
          </button>
        </div>
      )}

      <div className="space-y-3">
        {challenges.map(c => {
          const pct = Math.min((c.saved_amount / c.goal_amount) * 100, 100);
          const daysLeft = c.deadline
            ? Math.ceil((new Date(c.deadline).getTime() - Date.now()) / 86400000)
            : null;

          return (
            <div key={c.id}
              className={`rounded-xl p-4 space-y-3 border transition-all duration-200 ${
                c.completed
                  ? "bg-green-950/20 border-green-700/30"
                  : "bg-[#1c1c1c] border-white/[0.06] hover:border-white/[0.10]"
              }`}>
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
                <button onClick={() => deleteChallenge(c.id)}
                  className="text-zinc-600 hover:text-red-400 text-xs rounded-lg min-w-[32px] min-h-[32px] flex items-center justify-center transition-all hover:bg-red-900/20 cursor-pointer shrink-0">
                  ✕
                </button>
              </div>

              {/* Progress */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-400">${c.saved_amount.toFixed(2)} saved</span>
                  <span className="text-zinc-500">Goal: ${c.goal_amount.toFixed(2)}</span>
                </div>
                <div className="h-2 bg-white/[0.06] rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${pct}%`,
                      background: c.completed ? "#22c55e" : pct > 60 ? "#f97316" : "#3b82f6",
                    }} />
                </div>
                <p className="text-xs text-right text-zinc-600">{pct.toFixed(0)}%</p>
              </div>

              {/* Add savings — inline input replaces browser prompt() */}
              {!c.completed && (
                savingId === c.id ? (
                  <div className="flex gap-2 animate-slide-up">
                    <div className="relative flex-1">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 text-xs pointer-events-none">$</span>
                      <input
                        // eslint-disable-next-line jsx-a11y/no-autofocus
                        autoFocus
                        type="text"
                        inputMode="decimal"
                        value={savingVal}
                        onChange={e => setSavingVal(e.target.value.replace(/[^0-9.]/g, ""))}
                        onKeyDown={e => e.key === "Enter" && commitSaving(c.id, c.saved_amount, c.goal_amount)}
                        placeholder="0.00"
                        className="w-full bg-[#141414] border border-white/[0.10] focus:border-green-500 text-white rounded-xl pl-7 pr-3 py-2 text-xs outline-none min-h-[38px] transition-all"
                      />
                    </div>
                    <button onClick={() => commitSaving(c.id, c.saved_amount, c.goal_amount)}
                      className="bg-green-500 hover:bg-green-600 text-white text-xs font-bold px-3 rounded-xl min-h-[38px] transition-colors cursor-pointer">
                      ✓
                    </button>
                    <button onClick={() => { setSavingId(null); setSavingVal(""); }}
                      className="bg-white/[0.06] text-zinc-400 text-xs px-3 rounded-xl min-h-[38px] transition-colors hover:bg-white/[0.10] cursor-pointer">
                      ✕
                    </button>
                  </div>
                ) : (
                  <button onClick={() => { setSavingId(c.id); setSavingVal(""); }}
                    className="w-full text-xs bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] text-zinc-400 hover:text-white py-2 rounded-lg transition-all duration-200 cursor-pointer">
                    + Add savings
                  </button>
                )
              )}

              {c.completed && (
                <p className="text-center text-green-400 text-sm font-bold">🏆 Challenge Complete!</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
