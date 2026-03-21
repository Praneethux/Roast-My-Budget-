"use client";
import { useState } from "react";

const SUBSCRIPTIONS = [
  { name: "Netflix", price: 15.99, emoji: "🎬", category: "Entertainment", keepReason: "Movies & shows", cutReason: "You have Disney+ too" },
  { name: "Spotify", price: 9.99, emoji: "🎵", category: "Music", keepReason: "Daily use", cutReason: "YouTube Music is free" },
  { name: "Gym", price: 49.99, emoji: "💪", category: "Health", keepReason: "Go 3x/week", cutReason: "You went twice last month" },
  { name: "Adobe CC", price: 54.99, emoji: "🎨", category: "Tools", keepReason: "Need for work", cutReason: "Canva does 80% of it free" },
  { name: "Disney+", price: 10.99, emoji: "🏰", category: "Entertainment", keepReason: "Kids love it", cutReason: "Watch 1 show/month" },
  { name: "iCloud", price: 2.99, emoji: "☁️", category: "Storage", keepReason: "Phone backup", cutReason: "Google Photos is free" },
  { name: "Duolingo+", price: 6.99, emoji: "🦜", category: "Learning", keepReason: "Learning Spanish", cutReason: "Free version works fine" },
  { name: "LinkedIn Premium", price: 39.99, emoji: "💼", category: "Career", keepReason: "Job hunting", cutReason: "Been 6 months, any results?" },
];

interface Props { onClose: () => void; }

export default function SwipeToSave({ onClose }: Props) {
  const [index, setIndex] = useState(0);
  const [decisions, setDecisions] = useState<{ name: string; keep: boolean; price: number }[]>([]);
  const [swipeDir, setSwipeDir] = useState<"left" | "right" | null>(null);
  const [done, setDone] = useState(false);

  const current = SUBSCRIPTIONS[index];
  const totalSaved = decisions.filter(d => !d.keep).reduce((s, d) => s + d.price, 0);
  const totalKept = decisions.filter(d => d.keep).reduce((s, d) => s + d.price, 0);

  function decide(keep: boolean) {
    setSwipeDir(keep ? "right" : "left");
    setTimeout(() => {
      setDecisions(prev => [...prev, { name: current.name, keep, price: current.price }]);
      setSwipeDir(null);
      if (index + 1 >= SUBSCRIPTIONS.length) setDone(true);
      else setIndex(prev => prev + 1);
    }, 300);
  }

  if (done) {
    return (
      <div className="space-y-4">
        <div className="text-center space-y-2">
          <div className="text-5xl">🎉</div>
          <h3 className="text-white font-black text-xl">Subscription Audit Done!</h3>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-red-950/50 border border-red-800 rounded-2xl p-4 text-center">
            <p className="text-red-400 text-xs mb-1">CUTTING 🗑️</p>
            <p className="text-white font-black text-xl">${totalSaved.toFixed(2)}/mo</p>
            <p className="text-zinc-400 text-xs">${(totalSaved * 12).toFixed(0)}/year saved</p>
          </div>
          <div className="bg-green-950/50 border border-green-800 rounded-2xl p-4 text-center">
            <p className="text-green-400 text-xs mb-1">KEEPING ✅</p>
            <p className="text-white font-black text-xl">${totalKept.toFixed(2)}/mo</p>
            <p className="text-zinc-400 text-xs">{decisions.filter(d => d.keep).length} subscriptions</p>
          </div>
        </div>
        <div className="space-y-2 max-h-40 overflow-y-auto">
          {decisions.map(d => (
            <div key={d.name} className={`flex justify-between items-center px-3 py-2 rounded-xl text-sm ${d.keep ? "bg-green-950/30 text-green-400" : "bg-red-950/30 text-red-400"}`}>
              <span>{d.keep ? "✅" : "🗑️"} {d.name}</span>
              <span>${d.price}/mo</span>
            </div>
          ))}
        </div>
        <button onClick={onClose}
          className="w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white font-bold py-3 rounded-2xl">
          Add savings to challenges! 💰
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="text-center text-zinc-400 text-sm">{index + 1} of {SUBSCRIPTIONS.length}</div>

      {/* Card */}
      <div className={`transition-all duration-300 ${swipeDir === "left" ? "-translate-x-20 opacity-0 rotate-12" : swipeDir === "right" ? "translate-x-20 opacity-0 -rotate-12" : ""}`}>
        <div className="bg-zinc-800 border border-zinc-700 rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-4xl">{current.emoji}</span>
              <div>
                <h3 className="text-white font-black text-xl">{current.name}</h3>
                <span className="text-xs bg-zinc-700 px-2 py-0.5 rounded-full text-zinc-400">{current.category}</span>
              </div>
            </div>
            <div className="text-right">
              <p className="text-white font-black text-2xl">${current.price}</p>
              <p className="text-zinc-500 text-xs">/month</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-green-950/30 border border-green-800/50 rounded-xl p-3">
              <p className="text-green-400 text-xs font-bold mb-1">KEEP IF</p>
              <p className="text-zinc-300 text-sm">{current.keepReason}</p>
            </div>
            <div className="bg-red-950/30 border border-red-800/50 rounded-xl p-3">
              <p className="text-red-400 text-xs font-bold mb-1">CUT IF</p>
              <p className="text-zinc-300 text-sm">{current.cutReason}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => decide(false)}
          className="bg-red-500/20 hover:bg-red-500/40 border border-red-500 text-red-400 font-black py-4 rounded-2xl text-lg transition-all active:scale-95">
          🗑️ CUT IT
        </button>
        <button onClick={() => decide(true)}
          className="bg-green-500/20 hover:bg-green-500/40 border border-green-500 text-green-400 font-black py-4 rounded-2xl text-lg transition-all active:scale-95">
          ✅ KEEP IT
        </button>
      </div>

      <p className="text-center text-zinc-600 text-xs">
        {decisions.filter(d => !d.keep).length} cut · ${totalSaved.toFixed(2)} saved so far
      </p>
    </div>
  );
}
