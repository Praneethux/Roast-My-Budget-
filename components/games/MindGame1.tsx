"use client";
import { useState, useEffect, useCallback, useRef } from "react";

const ITEMS = [
  { name: "Morning Coffee", price: 5, shouldSave: true, emoji: "☕", reason: "Make it at home!" },
  { name: "Emergency Medicine", price: 15, shouldSave: false, emoji: "💊", reason: "Health comes first" },
  { name: "Netflix Subscription", price: 16, shouldSave: true, emoji: "🎬", reason: "You have 3 already!" },
  { name: "Groceries for week", price: 80, shouldSave: false, emoji: "🛒", reason: "Essential spending" },
  { name: "New Shoes (3rd pair)", price: 120, shouldSave: true, emoji: "👟", reason: "You don't need them" },
  { name: "Electricity Bill", price: 60, shouldSave: false, emoji: "⚡", reason: "Non-negotiable" },
  { name: "Random Amazon item", price: 35, shouldSave: true, emoji: "📦", reason: "Impulse buy alert!" },
  { name: "Gym Membership", price: 50, shouldSave: false, emoji: "💪", reason: "Invest in health" },
  { name: "5th Food Delivery Today", price: 25, shouldSave: true, emoji: "🍕", reason: "Cook at home!" },
  { name: "Rent Payment", price: 800, shouldSave: false, emoji: "🏠", reason: "Always pay rent" },
  { name: "Luxury Handbag", price: 400, shouldSave: true, emoji: "👜", reason: "Want vs need!" },
  { name: "Internet Bill", price: 45, shouldSave: false, emoji: "🌐", reason: "Essential service" },
  { name: "Designer Coffee Cup", price: 65, shouldSave: true, emoji: "☕", reason: "Just use a mug!" },
  { name: "Bus Pass Monthly", price: 30, shouldSave: false, emoji: "🚌", reason: "Smart commuting" },
  { name: "Gaming DLC Pack", price: 20, shouldSave: true, emoji: "🎮", reason: "Not essential" },
  { name: "Doctor Appointment", price: 40, shouldSave: false, emoji: "🏥", reason: "Health first" },
  { name: "Takeaway every day", price: 15, shouldSave: true, emoji: "🥡", reason: "Meal prep instead!" },
  { name: "Car Insurance", price: 100, shouldSave: false, emoji: "🚗", reason: "Legal requirement" },
  { name: "Impulse Clothing", price: 70, shouldSave: true, emoji: "👕", reason: "Check your wardrobe!" },
  { name: "Phone Bill", price: 35, shouldSave: false, emoji: "📱", reason: "Stay connected" },
];

type Item = (typeof ITEMS)[number];

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

interface Props {
  onClose: () => void;
}

export default function MindGame1({ onClose }: Props) {
  const [phase, setPhase] = useState<"playing" | "results">("playing");
  const [roundItems, setRoundItems] = useState<Item[]>([]);
  const [index, setIndex] = useState(0);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [timer, setTimer] = useState(3);
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);
  const [wrongAnswers, setWrongAnswers] = useState<{ item: Item; userChoice: "save" | "spend" }[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef(0);

  const startRound = useCallback(() => {
    const shuffled = shuffle(ITEMS).slice(0, 10);
    setRoundItems(shuffled);
    setIndex(0);
    setLives(3);
    setScore(0);
    setWrongAnswers([]);
    setPhase("playing");
    setFeedback(null);
    setTimer(3);
  }, []);

  useEffect(() => {
    if (phase !== "playing" || roundItems.length === 0) return;
    const item = roundItems[index];
    if (!item) return;

    startTimeRef.current = Date.now();
    setTimer(3);
    setFeedback(null);

    timerRef.current = setInterval(() => {
      setTimer((t) => {
        if (t <= 0.1) {
          if (timerRef.current) clearInterval(timerRef.current);
          timerRef.current = null;
          setLives((l) => {
            const next = l - 1;
            setWrongAnswers((w) => [...w, { item, userChoice: "save" }]);
            setFeedback("wrong");
            setTimeout(() => {
              if (next <= 0) {
                setPhase("results");
              } else if (index >= roundItems.length - 1) {
                setPhase("results");
              } else {
                setIndex((i) => i + 1);
              }
            }, 1200);
            return next;
          });
          return 0;
        }
        return t - 0.1;
      });
    }, 100);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [phase, roundItems, index]);

  function answer(choice: "save" | "spend") {
    if (feedback !== null || roundItems.length === 0) return;
    const item = roundItems[index];
    if (!item) return;

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    const correct = (choice === "save" && item.shouldSave) || (choice === "spend" && !item.shouldSave);
    const elapsed = (Date.now() - startTimeRef.current) / 1000;
    const timeLeft = 3 - elapsed;

    if (correct) {
      setFeedback("correct");
      const pts = timeLeft > 2 ? 15 : timeLeft > 1 ? 10 : 5;
      setScore((s) => s + pts);
    } else {
      setFeedback("wrong");
      setWrongAnswers((w) => [...w, { item, userChoice: choice }]);
      setLives((l) => {
        const next = l - 1;
        setTimeout(() => {
          if (next <= 0 || index >= roundItems.length - 1) {
            setPhase("results");
          } else {
            setIndex((i) => i + 1);
          }
        }, 1200);
        return next;
      });
      return;
    }

    setTimeout(() => {
      if (index >= roundItems.length - 1) {
        setPhase("results");
      } else {
        setIndex((i) => i + 1);
      }
    }, 1200);
  }

  if (phase === "results") {
    const totalPossible = roundItems.length * 15;
    const financialIQ = totalPossible > 0 ? Math.min(100, Math.round((score / totalPossible) * 100)) : 0;
    const rank = financialIQ > 80 ? "🧠 Expert Saver" : financialIQ > 50 ? "📊 Getting Better" : "💸 Needs Work";

    return (
      <div className="space-y-4">
        <div className="text-center space-y-2 bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
          <p className="text-2xl font-black text-white">Financial IQ: {financialIQ}/100</p>
          <p className="text-orange-400 font-bold">{rank}</p>
          <p className="text-zinc-400 text-sm">Score: {score} pts</p>
        </div>
        {wrongAnswers.length > 0 && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-2">
            <p className="text-sm font-bold text-zinc-300">Items you got wrong:</p>
            {wrongAnswers.map((wa, i) => (
              <div key={i} className="text-xs text-zinc-400 flex justify-between items-center">
                <span>{wa.item.emoji} {wa.item.name} (${wa.item.price})</span>
                <span className="text-orange-400">→ {wa.item.reason}</span>
              </div>
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={startRound}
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

  if (roundItems.length === 0) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={startRound}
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

  const item = roundItems[index];
  if (!item) return null;

  return (
    <div className="space-y-4">
      <div className="flex justify-between text-sm">
        <span className="text-zinc-400">❤️ {lives}</span>
        <span className="text-orange-400 font-bold">{index + 1}/10</span>
      </div>

      <div
        className={`rounded-2xl border-2 p-6 text-center transition-colors duration-200 ${
          feedback === "correct"
            ? "bg-green-500/20 border-green-500"
            : feedback === "wrong"
            ? "bg-red-500/20 border-red-500"
            : "bg-zinc-900 border-zinc-700"
        }`}
      >
        <p className="text-5xl mb-2">{item.emoji}</p>
        <p className="font-bold text-white text-lg">{item.name}</p>
        <p className="text-orange-400 font-black text-xl">${item.price}</p>
        {feedback && <p className="text-sm text-zinc-300 mt-2">{item.reason}</p>}
      </div>

      <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
        <div
          className="h-full bg-orange-500 transition-all duration-100"
          style={{ width: `${(timer / 3) * 100}%` }}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => answer("save")}
          disabled={feedback !== null}
          className="flex flex-col items-center justify-center gap-1 bg-green-500/20 border-2 border-green-500 text-green-400 hover:bg-green-500/40 active:scale-95 font-black text-lg py-5 rounded-2xl min-h-[64px] cursor-pointer transition-all disabled:opacity-50"
        >
          💾 SAVE IT
        </button>
        <button
          type="button"
          onClick={() => answer("spend")}
          disabled={feedback !== null}
          className="flex flex-col items-center justify-center gap-1 bg-red-500/20 border-2 border-red-500 text-red-400 hover:bg-red-500/40 active:scale-95 font-black text-lg py-5 rounded-2xl min-h-[64px] cursor-pointer transition-all disabled:opacity-50"
        >
          💸 SPEND IT
        </button>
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
