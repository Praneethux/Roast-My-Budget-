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
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [goal, setGoal] = useState("");
  const [deadline, setDeadline] = useState("");
  const [adding, setAdding] = useState(false);
  const supabase = createClient();

  useEffect(() => { fetchChallenges(); }, [userId]);

  async function fetchChallenges() {
    const { data } = await supabase.from("savings_challenges")
      .select("*").eq("user_id", userId).order("created_at", { ascending: false });
    if (data) setChallenges(data);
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

  async function addToSavings(id: string, current: number, goal: number) {
    const amount = parseFloat(prompt("How much did you save? $") || "0");
    if (!amount || isNaN(amount)) return;
    const newAmount = Math.min(current + amount, goal);
    const completed = newAmount >= goal;
    await supabase.from("savings_challenges").update({
      saved_amount: newAmount,
      completed,
    }).eq("id", id);
    fetchChallenges();
  }

  async function deleteChallenge(id: string) {
    await supabase.from("savings_challenges").delete().eq("id", id);
    setChallenges(prev => prev.filter(c => c.id !== id));
  }

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4">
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
        <form onSubmit={addChallenge} className="bg-zinc-800 rounded-xl p-4 space-y-3">
          <input value={title} onChange={e => setTitle(e.target.value)}
            placeholder="Challenge name (e.g. No coffee for a month)"
            className="w-full bg-zinc-700 border border-zinc-600 text-white rounded-lg px-3 py-2 text-sm"
            required />
          <div className="grid grid-cols-2 gap-2">
            <input type="number" value={goal} onChange={e => setGoal(e.target.value)}
              placeholder="Goal ($)" min="1" step="0.01"
              className="bg-zinc-700 border border-zinc-600 text-white rounded-lg px-3 py-2 text-sm"
              required />
            <input type="date" value={deadline} onChange={e => setDeadline(e.target.value)}
              className="bg-zinc-700 border border-zinc-600 text-white rounded-lg px-3 py-2 text-sm" />
          </div>
          <button
            type="submit"
            disabled={adding}
            className={`w-full bg-orange-500 text-white font-bold py-2 rounded-lg text-sm transition-all duration-200 ${
              adding
                ? "opacity-60 cursor-not-allowed"
                : "cursor-pointer hover:bg-orange-600 hover:scale-105 hover:shadow-lg hover:shadow-orange-500/30 active:scale-95"
            }`}
          >
            {adding ? "Adding..." : "Start Challenge 🎯"}
          </button>
        </form>
      )}

      {challenges.length === 0 && !showForm && (
        <p className="text-zinc-500 text-sm text-center py-2">No challenges yet. Start saving! 💪</p>
      )}

      <div className="space-y-3">
        {challenges.map(c => {
          const pct = Math.min((c.saved_amount / c.goal_amount) * 100, 100);
          const daysLeft = c.deadline
            ? Math.ceil((new Date(c.deadline).getTime() - Date.now()) / 86400000)
            : null;

          return (
            <div
              key={c.id}
              className={`rounded-xl p-4 space-y-3 border transition-all duration-200 ease-expo-out ${
                c.completed ? "bg-green-950/30 border-green-800 animate-scale-in" : "bg-zinc-800 border-zinc-700 hover:border-zinc-600 hover:shadow-lg hover:shadow-black/40"
              }`}
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-white font-medium text-sm">{c.completed ? "✅ " : ""}{c.title}</p>
                  {daysLeft !== null && !c.completed && (
                    <p className={`text-xs mt-0.5 ${daysLeft < 7 ? "text-red-400" : "text-zinc-500"}`}>
                      {daysLeft > 0 ? `${daysLeft} days left` : "Deadline passed!"}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => deleteChallenge(c.id)}
                  className="text-zinc-600 hover:text-red-400 text-xs rounded-lg min-w-[32px] min-h-[32px] flex items-center justify-center transition-all duration-150 hover:bg-red-900/30 hover:scale-110 active:scale-90 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Progress bar */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-zinc-400">
                  <span>${c.saved_amount.toFixed(2)} saved</span>
                  <span>Goal: ${c.goal_amount.toFixed(2)}</span>
                </div>
                <div className="h-2.5 bg-zinc-700 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${pct}%`,
                      background: c.completed ? "#22c55e" : pct > 60 ? "#f97316" : "#3b82f6",
                      transition: "width 600ms cubic-bezier(0.16, 1, 0.3, 1)",
                    }}
                  />
                </div>
                <p className="text-xs text-right text-zinc-500">{pct.toFixed(0)}%</p>
              </div>

              {!c.completed && (
                <button
                  onClick={() => addToSavings(c.id, c.saved_amount, c.goal_amount)}
                  className="w-full text-xs bg-zinc-700 hover:bg-zinc-600 text-zinc-300 py-1.5 rounded-lg transition-all duration-200 hover:scale-105 hover:shadow-md hover:shadow-orange-500/20 active:scale-95 cursor-pointer"
                >
                  + Add savings
                </button>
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
