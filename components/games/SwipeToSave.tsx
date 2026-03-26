"use client";
import { useState } from "react";

const SUBSCRIPTIONS = [
  { name: "Netflix", price: 15.99, emoji: "🎬", category: "Entertainment", color: "#ef4444", keepReason: "Movies & shows", cutReason: "You have Disney+ too" },
  { name: "Spotify", price: 9.99, emoji: "🎵", category: "Music", color: "#22c55e", keepReason: "Daily use", cutReason: "YouTube Music is free" },
  { name: "Gym", price: 49.99, emoji: "💪", category: "Health", color: "#f97316", keepReason: "Go 3x/week", cutReason: "You went twice last month" },
  { name: "Adobe CC", price: 54.99, emoji: "🎨", category: "Tools", color: "#ef4444", keepReason: "Need for work", cutReason: "Canva does 80% of it free" },
  { name: "Disney+", price: 10.99, emoji: "🏰", category: "Entertainment", color: "#06b6d4", keepReason: "Kids love it", cutReason: "Watch 1 show/month" },
  { name: "iCloud", price: 2.99, emoji: "☁️", category: "Storage", color: "#6366f1", keepReason: "Phone backup", cutReason: "Google Photos is free" },
  { name: "Duolingo+", price: 6.99, emoji: "🦜", category: "Learning", color: "#22c55e", keepReason: "Learning Spanish", cutReason: "Free version works fine" },
  { name: "LinkedIn Premium", price: 39.99, emoji: "💼", category: "Career", color: "#0ea5e9", keepReason: "Job hunting", cutReason: "Been 6 months, any results?" },
];

interface Props { onClose: () => void; }

export default function SwipeToSave({ onClose }: Props) {
  const [index, setIndex] = useState(0);
  const [decisions, setDecisions] = useState<{ name: string; keep: boolean; price: number; emoji: string }[]>([]);
  const [swipeDir, setSwipeDir] = useState<"left" | "right" | null>(null);
  const [done, setDone] = useState(false);
  const [hintDir, setHintDir] = useState<"left" | "right" | null>(null);

  const current = SUBSCRIPTIONS[index];
  const totalSaved = decisions.filter(d => !d.keep).reduce((s, d) => s + d.price, 0);
  const totalKept = decisions.filter(d => d.keep).reduce((s, d) => s + d.price, 0);
  const progress = (index / SUBSCRIPTIONS.length) * 100;

  function decide(keep: boolean) {
    setSwipeDir(keep ? "right" : "left");
    setTimeout(() => {
      setDecisions(prev => [...prev, { name: current.name, keep, price: current.price, emoji: current.emoji }]);
      setSwipeDir(null);
      setHintDir(null);
      if (index + 1 >= SUBSCRIPTIONS.length) setDone(true);
      else setIndex(prev => prev + 1);
    }, 320);
  }

  if (done) {
    const yearSaved = totalSaved * 12;
    return (
      <div className="space-y-4">
        <div className="bg-[#141414] border border-zinc-800 rounded-2xl p-5 text-center space-y-3">
          <div className="text-4xl">🎉</div>
          <h3 className="text-white font-black text-xl">Audit Complete!</h3>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="bg-red-950/40 border border-red-800/50 rounded-xl p-3 text-center">
              <p className="text-red-400 text-xs font-semibold mb-1">CUTTING 🗑️</p>
              <p className="text-white font-black text-xl">${totalSaved.toFixed(2)}</p>
              <p className="text-zinc-500 text-xs">/month</p>
              <p className="text-red-300 text-xs mt-1 font-medium">${yearSaved.toFixed(0)}/year freed</p>
            </div>
            <div className="bg-emerald-950/40 border border-emerald-800/50 rounded-xl p-3 text-center">
              <p className="text-emerald-400 text-xs font-semibold mb-1">KEEPING ✅</p>
              <p className="text-white font-black text-xl">${totalKept.toFixed(2)}</p>
              <p className="text-zinc-500 text-xs">/month</p>
              <p className="text-emerald-300 text-xs mt-1 font-medium">{decisions.filter(d => d.keep).length} subscriptions</p>
            </div>
          </div>
        </div>

        <div className="bg-[#141414] border border-zinc-800 rounded-2xl p-4 space-y-1.5 max-h-48 overflow-y-auto">
          <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Decision log</p>
          {decisions.map(d => (
            <div key={d.name} className={`flex items-center justify-between px-3 py-2 rounded-xl ${d.keep ? "bg-emerald-950/30" : "bg-red-950/30"}`}>
              <div className="flex items-center gap-2">
                <span>{d.emoji}</span>
                <span className={`text-sm font-medium ${d.keep ? "text-emerald-300" : "text-red-300"}`}>{d.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-zinc-400 text-xs">${d.price}/mo</span>
                <span>{d.keep ? "✅" : "🗑️"}</span>
              </div>
            </div>
          ))}
        </div>

        <button onClick={onClose}
          className="w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white font-bold py-3.5 rounded-2xl cursor-pointer hover:from-orange-400 hover:to-pink-400 hover:scale-[1.02] active:scale-95 transition-all duration-200">
          💰 Add savings to challenges!
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Progress */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs text-zinc-500">
          <span>{index + 1} of {SUBSCRIPTIONS.length}</span>
          <span className="text-orange-400 font-semibold">${totalSaved.toFixed(2)} saved so far</span>
        </div>
        <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-orange-500 to-pink-500 rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Swipe hint */}
      <div className="flex justify-between text-xs px-1">
        <span className={`flex items-center gap-1 transition-opacity duration-200 ${hintDir === "left" ? "text-red-400 opacity-100" : "text-zinc-700 opacity-100"}`}>
          ← CUT
        </span>
        <span className={`flex items-center gap-1 transition-opacity duration-200 ${hintDir === "right" ? "text-emerald-400 opacity-100" : "text-zinc-700 opacity-100"}`}>
          KEEP →
        </span>
      </div>

      {/* Card */}
      <div
        className={`transition-all duration-300 ${
          swipeDir === "left"
            ? "-translate-x-24 opacity-0 rotate-6 scale-95"
            : swipeDir === "right"
            ? "translate-x-24 opacity-0 -rotate-6 scale-95"
            : "translate-x-0 opacity-100 rotate-0 scale-100"
        }`}
      >
        <div
          className="rounded-2xl border p-5 space-y-4"
          style={{
            background: `linear-gradient(135deg, ${current.color}12, #141414)`,
            borderColor: `${current.color}35`,
          }}
        >
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl flex-shrink-0"
                style={{ background: `${current.color}20` }}
              >
                {current.emoji}
              </div>
              <div>
                <h3 className="text-white font-black text-xl">{current.name}</h3>
                <span
                  className="text-xs font-semibold px-2 py-0.5 rounded-full"
                  style={{ background: `${current.color}20`, color: current.color }}
                >
                  {current.category}
                </span>
              </div>
            </div>
            <div className="text-right">
              <p className="text-white font-black text-2xl">${current.price}</p>
              <p className="text-zinc-500 text-xs">/month</p>
            </div>
          </div>

          {/* Keep/Cut reasons */}
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-emerald-950/40 border border-emerald-800/40 rounded-xl p-3">
              <p className="text-emerald-400 text-xs font-bold mb-1">✅ KEEP IF</p>
              <p className="text-zinc-300 text-sm">{current.keepReason}</p>
            </div>
            <div className="bg-red-950/40 border border-red-800/40 rounded-xl p-3">
              <p className="text-red-400 text-xs font-bold mb-1">🗑️ CUT IF</p>
              <p className="text-zinc-300 text-sm">{current.cutReason}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => decide(false)}
          onMouseEnter={() => setHintDir("left")}
          onMouseLeave={() => setHintDir(null)}
          className="flex flex-col items-center justify-center gap-1.5 bg-red-500/15 hover:bg-red-500/30 border-2 border-red-500 text-red-400 font-black py-4 rounded-2xl text-base transition-all active:scale-95 cursor-pointer"
        >
          <span>🗑️</span>
          <span className="text-sm">CUT IT</span>
        </button>
        <button
          onClick={() => decide(true)}
          onMouseEnter={() => setHintDir("right")}
          onMouseLeave={() => setHintDir(null)}
          className="flex flex-col items-center justify-center gap-1.5 bg-emerald-500/15 hover:bg-emerald-500/30 border-2 border-emerald-500 text-emerald-400 font-black py-4 rounded-2xl text-base transition-all active:scale-95 cursor-pointer"
        >
          <span>✅</span>
          <span className="text-sm">KEEP IT</span>
        </button>
      </div>
    </div>
  );
}
