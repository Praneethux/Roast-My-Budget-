"use client";
import { useState, useEffect, useCallback, useRef } from "react";

const ITEMS = [
  { name: "Morning Coffee", price: 5, shouldSave: true, emoji: "☕", reason: "Make it at home!", category: "Food" },
  { name: "Emergency Medicine", price: 15, shouldSave: false, emoji: "💊", reason: "Health comes first", category: "Health" },
  { name: "Netflix Subscription", price: 16, shouldSave: true, emoji: "🎬", reason: "You have 3 already!", category: "Entertainment" },
  { name: "Groceries for week", price: 80, shouldSave: false, emoji: "🛒", reason: "Essential spending", category: "Food" },
  { name: "New Shoes (3rd pair)", price: 120, shouldSave: true, emoji: "👟", reason: "You don't need them", category: "Shopping" },
  { name: "Electricity Bill", price: 60, shouldSave: false, emoji: "⚡", reason: "Non-negotiable", category: "Bills" },
  { name: "Random Amazon item", price: 35, shouldSave: true, emoji: "📦", reason: "Impulse buy alert!", category: "Shopping" },
  { name: "Gym Membership", price: 50, shouldSave: false, emoji: "💪", reason: "Invest in health", category: "Health" },
  { name: "5th Food Delivery Today", price: 25, shouldSave: true, emoji: "🍕", reason: "Cook at home!", category: "Food" },
  { name: "Rent Payment", price: 800, shouldSave: false, emoji: "🏠", reason: "Always pay rent", category: "Housing" },
  { name: "Luxury Handbag", price: 400, shouldSave: true, emoji: "👜", reason: "Want vs need!", category: "Shopping" },
  { name: "Internet Bill", price: 45, shouldSave: false, emoji: "🌐", reason: "Essential service", category: "Bills" },
  { name: "Designer Coffee Cup", price: 65, shouldSave: true, emoji: "☕", reason: "Just use a mug!", category: "Shopping" },
  { name: "Bus Pass Monthly", price: 30, shouldSave: false, emoji: "🚌", reason: "Smart commuting", category: "Transport" },
  { name: "Gaming DLC Pack", price: 20, shouldSave: true, emoji: "🎮", reason: "Not essential", category: "Entertainment" },
  { name: "Doctor Appointment", price: 40, shouldSave: false, emoji: "🏥", reason: "Health first", category: "Health" },
  { name: "Takeaway every day", price: 15, shouldSave: true, emoji: "🥡", reason: "Meal prep instead!", category: "Food" },
  { name: "Car Insurance", price: 100, shouldSave: false, emoji: "🚗", reason: "Legal requirement", category: "Transport" },
  { name: "Impulse Clothing", price: 70, shouldSave: true, emoji: "👕", reason: "Check your wardrobe!", category: "Shopping" },
  { name: "Phone Bill", price: 35, shouldSave: false, emoji: "📱", reason: "Stay connected", category: "Bills" },
];

const CATEGORY_COLORS: Record<string, string> = {
  Food: "#f97316",
  Health: "#10b981",
  Entertainment: "#8b5cf6",
  Shopping: "#ec4899",
  Bills: "#06b6d4",
  Transport: "#f59e0b",
  Housing: "#6366f1",
};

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
  const [phase, setPhase] = useState<"intro" | "playing" | "results">("intro");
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
              if (next <= 0 || index >= roundItems.length - 1) {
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

  // Intro screen
  if (phase === "intro") {
    return (
      <div className="space-y-5">
        <div className="bg-[#141414] border border-zinc-800 rounded-2xl p-6 text-center space-y-4">
          <div className="text-5xl">💸</div>
          <div>
            <h3 className="text-white font-black text-xl">Spend or Save?</h3>
            <p className="text-zinc-400 text-sm mt-1">Fast decisions under pressure</p>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            {[["⏱️", "3s", "per item"], ["❤️", "3", "lives"], ["🎯", "10", "rounds"]].map(([icon, val, label]) => (
              <div key={label} className="bg-zinc-800/60 rounded-xl p-3">
                <div className="text-lg">{icon}</div>
                <div className="text-white font-black text-sm">{val}</div>
                <div className="text-zinc-500 text-xs">{label}</div>
              </div>
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={startRound}
          className="w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white font-black py-4 rounded-2xl text-base cursor-pointer hover:from-orange-400 hover:to-pink-400 hover:scale-[1.02] hover:shadow-xl hover:shadow-orange-500/30 active:scale-95 transition-all duration-200"
        >
          🚀 Start Game
        </button>
        <button type="button" onClick={onClose}
          className="w-full text-zinc-500 text-sm py-2 hover:text-white transition-colors rounded-lg hover:bg-zinc-800/50 cursor-pointer">
          ← Back
        </button>
      </div>
    );
  }

  // Results screen
  if (phase === "results") {
    const totalPossible = roundItems.length * 15;
    const financialIQ = totalPossible > 0 ? Math.min(100, Math.round((score / totalPossible) * 100)) : 0;
    const rank = financialIQ > 80 ? "🧠 Expert Saver" : financialIQ > 50 ? "📊 Getting Better" : "💸 Needs Work";
    const rankColor = financialIQ > 80 ? "#10b981" : financialIQ > 50 ? "#f59e0b" : "#ef4444";

    return (
      <div className="space-y-4">
        <div className="bg-[#141414] border border-zinc-800 rounded-2xl p-6 text-center space-y-3">
          <div className="text-4xl">{financialIQ > 80 ? "🏆" : financialIQ > 50 ? "👍" : "💡"}</div>
          <div>
            <p className="text-3xl font-black text-white">{financialIQ}<span className="text-zinc-500 text-lg">/100</span></p>
            <p className="text-sm font-bold mt-1" style={{ color: rankColor }}>{rank}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="bg-zinc-800/60 rounded-xl p-3">
              <p className="text-zinc-500 text-xs">Score</p>
              <p className="text-white font-black text-lg">{score} pts</p>
            </div>
            <div className="bg-zinc-800/60 rounded-xl p-3">
              <p className="text-zinc-500 text-xs">Mistakes</p>
              <p className="text-white font-black text-lg">{wrongAnswers.length}</p>
            </div>
          </div>
        </div>

        {wrongAnswers.length > 0 && (
          <div className="bg-[#141414] border border-zinc-800 rounded-2xl p-4 space-y-2">
            <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-3">Review mistakes</p>
            {wrongAnswers.map((wa, i) => (
              <div key={i} className="flex items-center gap-3 py-1.5 border-b border-zinc-800/60 last:border-0">
                <span className="text-xl">{wa.item.emoji}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-xs font-semibold truncate">{wa.item.name}</p>
                  <p className="text-zinc-500 text-xs">${wa.item.price}</p>
                </div>
                <span className="text-orange-400 text-xs text-right shrink-0 max-w-[100px]">{wa.item.reason}</span>
              </div>
            ))}
          </div>
        )}

        <button type="button" onClick={startRound}
          className="w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white font-black py-3.5 rounded-2xl cursor-pointer hover:from-orange-400 hover:to-pink-400 hover:scale-[1.02] active:scale-95 transition-all duration-200">
          🔄 Play Again
        </button>
        <button type="button" onClick={onClose}
          className="w-full text-zinc-500 text-sm py-2 hover:text-white transition-colors rounded-lg hover:bg-zinc-800/50 cursor-pointer">
          ← Back
        </button>
      </div>
    );
  }

  const item = roundItems[index];
  if (!item) return null;

  const timerPct = (timer / 3) * 100;
  const timerColor = timerPct > 60 ? "#10b981" : timerPct > 30 ? "#f59e0b" : "#ef4444";
  const catColor = CATEGORY_COLORS[item.category] ?? "#f97316";

  return (
    <div className="space-y-4">
      {/* HUD */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1">
          {[1, 2, 3].map((n) => (
            <span key={n} className={`text-lg transition-all duration-200 ${n <= lives ? "opacity-100 scale-100" : "opacity-20 scale-75"}`}>
              ❤️
            </span>
          ))}
        </div>
        <div className="flex gap-1">
          {roundItems.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 w-5 rounded-full transition-all duration-300 ${
                i < index ? "bg-orange-500" : i === index ? "bg-white" : "bg-zinc-700"
              }`}
            />
          ))}
        </div>
        <span className="text-orange-400 font-black text-sm">{score} pts</span>
      </div>

      {/* Item card */}
      <div
        className={`rounded-2xl border-2 p-5 text-center transition-all duration-200 ${
          feedback === "correct"
            ? "bg-emerald-500/15 border-emerald-500"
            : feedback === "wrong"
            ? "bg-red-500/15 border-red-500"
            : "bg-[#141414] border-zinc-800"
        }`}
      >
        {/* Category badge */}
        <div className="flex justify-center mb-3">
          <span
            className="text-xs font-semibold px-3 py-1 rounded-full"
            style={{ background: `${catColor}20`, color: catColor }}
          >
            {item.category}
          </span>
        </div>

        <p className="text-6xl mb-3">{item.emoji}</p>
        <p className="font-bold text-white text-lg leading-snug">{item.name}</p>
        <p className="font-black text-2xl mt-1" style={{ color: catColor }}>${item.price}</p>

        {feedback && (
          <div className={`mt-3 text-sm font-semibold flex items-center justify-center gap-2 ${
            feedback === "correct" ? "text-emerald-400" : "text-red-400"
          }`}>
            <span>{feedback === "correct" ? "✓ Correct!" : "✗ Wrong!"}</span>
            <span className="text-zinc-300 font-normal">· {item.reason}</span>
          </div>
        )}
      </div>

      {/* Timer bar */}
      <div className="space-y-1">
        <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-100"
            style={{ width: `${timerPct}%`, backgroundColor: timerColor }}
          />
        </div>
        <p className="text-center text-xs text-zinc-600">{timer.toFixed(1)}s</p>
      </div>

      {/* Action buttons */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => answer("save")}
          disabled={feedback !== null}
          className="flex flex-col items-center justify-center gap-1.5 bg-emerald-500/15 border-2 border-emerald-500 text-emerald-400 hover:bg-emerald-500/30 active:scale-95 font-black text-lg py-5 rounded-2xl cursor-pointer transition-all disabled:opacity-40"
        >
          <span>💾</span>
          <span className="text-sm">SAVE IT</span>
        </button>
        <button
          type="button"
          onClick={() => answer("spend")}
          disabled={feedback !== null}
          className="flex flex-col items-center justify-center gap-1.5 bg-red-500/15 border-2 border-red-500 text-red-400 hover:bg-red-500/30 active:scale-95 font-black text-lg py-5 rounded-2xl cursor-pointer transition-all disabled:opacity-40"
        >
          <span>💸</span>
          <span className="text-sm">SPEND IT</span>
        </button>
      </div>

      <button type="button" onClick={onClose}
        className="w-full text-zinc-600 text-sm py-2 hover:text-white transition-colors rounded-lg hover:bg-zinc-800/50 cursor-pointer">
        ← Back
      </button>
    </div>
  );
}
