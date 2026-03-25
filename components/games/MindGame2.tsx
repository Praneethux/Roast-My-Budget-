"use client";
import { useState, useEffect, useCallback } from "react";

const CARD_PAIRS = [
  { id: "food",          emoji: "🍕", label: "Food" },
  { id: "coffee",        emoji: "☕", label: "Coffee" },
  { id: "shopping",      emoji: "🛍️", label: "Shopping" },
  { id: "transport",     emoji: "🚗", label: "Transport" },
  { id: "health",        emoji: "💊", label: "Health" },
  { id: "entertainment", emoji: "🎬", label: "Fun" },
  { id: "savings",       emoji: "💰", label: "Savings" },
  { id: "bills",         emoji: "📄", label: "Bills" },
];

type Card = (typeof CARD_PAIRS)[number] & { uuid: string };

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function createDeck(): Card[] {
  return shuffle(CARD_PAIRS.flatMap(p => [
    { ...p, uuid: p.id + "-a" },
    { ...p, uuid: p.id + "-b" },
  ]));
}

interface Props { onClose: () => void; }

export default function MindGame2({ onClose }: Props) {
  const [cards, setCards] = useState<Card[]>([]);
  const [flipped, setFlipped] = useState<Set<string>>(new Set());
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [moves, setMoves] = useState(0);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [phase, setPhase] = useState<"idle" | "playing" | "results">("idle");
  const [finalMoves, setFinalMoves] = useState(0);
  const [finalTime, setFinalTime] = useState(0);
  const [finalScore, setFinalScore] = useState(0);

  useEffect(() => {
    if (phase !== "playing" || startTime === null) return;
    const iv = setInterval(() => setElapsed(Math.floor((Date.now() - startTime) / 1000)), 1000);
    return () => clearInterval(iv);
  }, [phase, startTime]);

  const startGame = useCallback(() => {
    setCards(createDeck());
    setFlipped(new Set());
    setMatched(new Set());
    setMoves(0);
    setStartTime(Date.now());
    setElapsed(0);
    setPhase("playing");
  }, []);

  function flip(uuid: string) {
    if (flipped.has(uuid) || matched.has(uuid) || flipped.size >= 2) return;
    const next = new Set(flipped);
    next.add(uuid);
    setFlipped(next);
    if (next.size === 2) {
      setMoves(m => m + 1);
      const [a, b] = Array.from(next);
      const cA = cards.find(c => c.uuid === a);
      const cB = cards.find(c => c.uuid === b);
      if (cA && cB && cA.id === cB.id) {
        setMatched(m => new Set([...m, a, b]));
        setFlipped(new Set());
      } else {
        setTimeout(() => setFlipped(new Set()), 900);
      }
    }
  }

  useEffect(() => {
    if (phase !== "playing" || cards.length === 0 || matched.size !== 16) return;
    const timeSec = Math.floor((Date.now() - (startTime ?? 0)) / 1000);
    const score = Math.max(0, 100 - moves + Math.max(0, 30 - Math.floor(timeSec / 5)));
    setFinalMoves(moves); setFinalTime(timeSec); setFinalScore(score);
    setPhase("results");
  }, [matched.size, phase, cards.length, moves, startTime]);

  if (phase === "idle") {
    return (
      <div className="space-y-4">
        <div className="bg-[#141414] border border-white/[0.06] rounded-2xl p-5 text-center space-y-3">
          <div className="text-4xl">🧠</div>
          <p className="text-white font-bold">Budget Memory</p>
          <p className="text-zinc-500 text-sm">Match 8 pairs of spending categories before time runs out.</p>
        </div>
        <button type="button" onClick={startGame}
          className="w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white font-bold py-4 rounded-2xl min-h-[52px] cursor-pointer hover:scale-[1.02] transition-all">
          🚀 Start Game
        </button>
        <button type="button" onClick={onClose}
          className="w-full text-zinc-500 text-sm py-2.5 hover:text-white min-h-[44px] cursor-pointer transition-colors">
          ← Back
        </button>
      </div>
    );
  }

  if (phase === "results") {
    const rank = finalMoves < 16 ? "🧠 Memory Master!" : finalMoves < 24 ? "👍 Good Memory!" : "🤔 Keep Practicing!";
    return (
      <div className="space-y-4">
        <div className="text-center space-y-3 bg-[#141414] border border-white/[0.06] rounded-2xl p-6">
          <p className="text-2xl font-black text-white">{rank}</p>
          <div className="flex justify-center gap-6 text-sm text-zinc-400">
            <div className="text-center"><p className="font-bold text-white text-lg">{finalMoves}</p><p>Moves</p></div>
            <div className="text-center"><p className="font-bold text-white text-lg">{Math.floor(finalTime/60)}:{String(finalTime%60).padStart(2,"0")}</p><p>Time</p></div>
            <div className="text-center"><p className="font-bold text-orange-400 text-lg">{finalScore}</p><p>Score</p></div>
          </div>
        </div>
        <button type="button" onClick={startGame}
          className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-2xl min-h-[44px] cursor-pointer transition-colors">
          🔄 Play Again
        </button>
        <button type="button" onClick={onClose}
          className="w-full text-zinc-500 text-sm py-2 hover:text-white min-h-[44px] cursor-pointer transition-colors">
          ← Back
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* HUD */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: "Moves", value: moves, icon: "🎯" },
          { label: "Time", value: `${Math.floor(elapsed/60)}:${String(elapsed%60).padStart(2,"0")}`, icon: "⏱️" },
          { label: "Pairs", value: `${matched.size/2}/8`, icon: "✅" },
        ].map(s => (
          <div key={s.label} className="bg-[#141414] border border-white/[0.06] rounded-xl px-3 py-2 text-center">
            <p className="text-xs text-zinc-500">{s.icon} {s.label}</p>
            <p className="text-white font-bold text-sm">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-4 gap-2">
        {cards.map(card => {
          const isFlipped = flipped.has(card.uuid) || matched.has(card.uuid);
          const isMatched = matched.has(card.uuid);
          return (
            <button
              key={card.uuid}
              type="button"
              onClick={() => flip(card.uuid)}
              style={{ perspective: "900px" }}
              className={`card-scene aspect-square rounded-xl min-h-[64px] cursor-pointer relative overflow-hidden transition-all duration-200 ${
                isFlipped ? "ring-2 " + (isMatched ? "ring-green-500/60" : "ring-orange-500/60") : "ring-1 ring-white/[0.06] hover:ring-white/[0.16]"
              } ${isFlipped ? "card-flipped" : ""}`}
            >
              <div className="card-inner w-full h-full">
                {/* Card BACK (face-down state) — shown when NOT flipped */}
                <div className="card-front bg-gradient-to-br from-[#1e1e1e] to-[#141414]">
                  <div className="flex flex-col items-center gap-1">
                    <div className="w-6 h-6 rounded-full bg-orange-500/15 border border-orange-500/25 flex items-center justify-center">
                      <span className="text-[10px]">🔥</span>
                    </div>
                    <div className="grid grid-cols-3 gap-0.5 opacity-20">
                      {Array.from({length: 9}).map((_, i) => (
                        <div key={i} className="w-1 h-1 rounded-full bg-orange-400" />
                      ))}
                    </div>
                  </div>
                </div>
                {/* Card FACE (shown when flipped) */}
                <div className={`card-back ${isMatched ? "bg-green-500/15" : "bg-orange-500/15"}`}>
                  <span className="text-2xl">{card.emoji}</span>
                  <span className="text-[10px] font-semibold text-zinc-300 mt-0.5">{card.label}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <button type="button" onClick={onClose}
        className="w-full text-zinc-600 text-sm py-2 hover:text-white min-h-[44px] cursor-pointer transition-colors">
        ← Back to Games
      </button>
    </div>
  );
}
