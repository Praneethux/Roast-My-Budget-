"use client";
import { useState, useEffect, useCallback } from "react";

const CARD_PAIRS = [
  { id: "food", emoji: "🍕", label: "Food" },
  { id: "coffee", emoji: "☕", label: "Coffee" },
  { id: "shopping", emoji: "🛍️", label: "Shopping" },
  { id: "transport", emoji: "🚗", label: "Transport" },
  { id: "health", emoji: "💊", label: "Health" },
  { id: "entertainment", emoji: "🎬", label: "Fun" },
  { id: "savings", emoji: "💰", label: "Savings" },
  { id: "bills", emoji: "📄", label: "Bills" },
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
  const doubled = CARD_PAIRS.flatMap((p) => [
    { ...p, uuid: p.id + "-a" },
    { ...p, uuid: p.id + "-b" },
  ]);
  return shuffle(doubled);
}

interface Props {
  onClose: () => void;
}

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
    const iv = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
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
      setMoves((m) => m + 1);
      const [a, b] = Array.from(next);
      const cardA = cards.find((c) => c.uuid === a);
      const cardB = cards.find((c) => c.uuid === b);
      if (cardA && cardB && cardA.id === cardB.id) {
        setMatched((m) => new Set([...m, a, b]));
        setFlipped(new Set());
      } else {
        setTimeout(() => setFlipped(new Set()), 1000);
      }
    }
  }

  useEffect(() => {
    if (phase !== "playing" || cards.length === 0) return;
    if (matched.size === 16) {
      const timeSec = Math.floor((Date.now() - (startTime ?? 0)) / 1000);
      const score = Math.max(0, 100 - moves + Math.max(0, 30 - Math.floor(timeSec / 5)));
      setFinalMoves(moves);
      setFinalTime(timeSec);
      setFinalScore(score);
      setPhase("results");
    }
  }, [matched.size, phase, cards.length, moves, startTime]);

  if (phase === "idle") {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={startGame}
          className="w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white font-bold py-4 rounded-2xl min-h-[44px] cursor-pointer"
        >
          🚀 Start Game
        </button>
        <button
          type="button"
          onClick={onClose}
          className="w-full text-zinc-500 text-sm py-2 hover:text-white min-h-[44px] cursor-pointer"
        >
          ← Back
        </button>
      </div>
    );
  }

  if (phase === "results") {
    const rank =
      finalMoves < 16 ? "🧠 Memory Master!" : finalMoves < 24 ? "👍 Good Memory!" : "🤔 Keep Practicing!";
    return (
      <div className="space-y-4">
        <div className="text-center space-y-2 bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
          <p className="text-xl font-black text-white">{rank}</p>
          <p className="text-zinc-400 text-sm">Moves: {finalMoves}</p>
          <p className="text-zinc-400 text-sm">Time: {Math.floor(finalTime / 60)}:{String(finalTime % 60).padStart(2, "0")}</p>
          <p className="text-orange-400 font-bold">Score: {finalScore}</p>
        </div>
        <button
          type="button"
          onClick={startGame}
          className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-2xl min-h-[44px] cursor-pointer transition-colors"
        >
          🔄 Play Again
        </button>
        <button
          type="button"
          onClick={onClose}
          className="w-full text-zinc-500 text-sm py-2 hover:text-white min-h-[44px] cursor-pointer"
        >
          ← Back
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between text-sm">
        <span className="text-zinc-400">🎯 Moves: {moves}</span>
        <span className="text-zinc-400">
          ⏱️ {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")}
        </span>
        <span className="text-zinc-400">✅ {matched.size / 2}/8 pairs</span>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {cards.map((card) => {
          const isFlipped = flipped.has(card.uuid) || matched.has(card.uuid);
          return (
            <button
              key={card.uuid}
              type="button"
              onClick={() => flip(card.uuid)}
              className={`aspect-square rounded-xl border-2 min-h-[60px] cursor-pointer relative overflow-hidden ${
                matched.has(card.uuid)
                  ? "bg-green-500/20 border-green-500"
                  : isFlipped
                  ? "bg-orange-500/20 border-orange-500"
                  : "bg-zinc-800 border-zinc-700 hover:border-zinc-600"
              } ${isFlipped ? "card-flipped" : ""}`}
            >
              <div className="card-inner w-full h-full relative">
                <div className="card-front absolute inset-0 flex flex-col items-center justify-center bg-zinc-800 border-zinc-700 rounded-xl w-full h-full">
                  <span className="text-xl">?</span>
                </div>
                <div className="card-back absolute inset-0 flex flex-col items-center justify-center bg-orange-500/20 border-orange-500 rounded-xl w-full h-full">
                  <span className="text-2xl">{card.emoji}</span>
                  <span className="text-xs font-medium text-zinc-300">{card.label}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onClose}
        className="w-full text-zinc-500 text-sm py-2 hover:text-white min-h-[44px] cursor-pointer"
      >
        ← Back
      </button>
    </div>
  );
}
