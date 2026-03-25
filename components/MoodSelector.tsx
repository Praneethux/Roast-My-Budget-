"use client";
import { Mood } from "@/lib/types";

const MOODS: { value: Mood; emoji: string; label: string; color: string }[] = [
  { value: "happy",       emoji: "😄", label: "Happy",      color: "border-green-500/60 bg-green-500/10 text-green-300" },
  { value: "celebratory", emoji: "🥳", label: "Celebrating", color: "border-yellow-500/60 bg-yellow-500/10 text-yellow-300" },
  { value: "bored",       emoji: "😑", label: "Bored",       color: "border-zinc-500/60 bg-zinc-500/10 text-zinc-300" },
  { value: "sad",         emoji: "😢", label: "Sad",         color: "border-blue-500/60 bg-blue-500/10 text-blue-300" },
  { value: "stressed",    emoji: "😤", label: "Stressed",    color: "border-red-500/60 bg-red-500/10 text-red-300" },
  { value: "anxious",     emoji: "😰", label: "Anxious",     color: "border-purple-500/60 bg-purple-500/10 text-purple-300" },
];

interface Props {
  value: Mood;
  onChange: (mood: Mood) => void;
}

export default function MoodSelector({ value, onChange }: Props) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {MOODS.map(m => {
        const active = value === m.value;
        return (
          <button
            key={m.value}
            type="button"
            onClick={() => onChange(m.value)}
            aria-pressed={active}
            className={`flex flex-col items-center gap-1 px-2 py-2.5 rounded-xl border text-xs font-semibold min-h-[52px] transition-all duration-200 cursor-pointer ${
              active
                ? `${m.color} scale-105 shadow-md`
                : "bg-[#1c1c1c] border-white/[0.08] text-zinc-500 hover:border-white/[0.16] hover:text-zinc-300 hover:scale-[1.02]"
            }`}
          >
            <span className={`text-lg transition-transform duration-200 ${active ? "scale-110" : ""}`}>
              {m.emoji}
            </span>
            <span>{m.label}</span>
          </button>
        );
      })}
    </div>
  );
}
