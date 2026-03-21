"use client";
import { Mood } from "@/lib/types";

const MOODS: { value: Mood; emoji: string; label: string }[] = [
  { value: "happy", emoji: "😄", label: "Happy" },
  { value: "sad", emoji: "😢", label: "Sad" },
  { value: "stressed", emoji: "😤", label: "Stressed" },
  { value: "bored", emoji: "😑", label: "Bored" },
  { value: "anxious", emoji: "😰", label: "Anxious" },
  { value: "celebratory", emoji: "🥳", label: "Celebrating" },
];

interface Props {
  value: Mood;
  onChange: (mood: Mood) => void;
}

export default function MoodSelector({ value, onChange }: Props) {
  return (
    <div className="flex flex-wrap gap-2">
      {MOODS.map((m) => (
        <button
          key={m.value}
          type="button"
          onClick={() => onChange(m.value)}
          aria-pressed={value === m.value}
          className={`px-3 py-1.5 rounded-full text-sm font-medium border min-h-[44px] min-w-[44px] transition-all duration-150 ease-expo-out cursor-pointer ${
            value === m.value
              ? "bg-orange-500 border-orange-400 text-white scale-105 shadow-md shadow-orange-500/30"
              : "bg-zinc-900 border-zinc-700 text-zinc-300 hover:border-orange-400/60 hover:bg-zinc-800 hover:scale-105"
          }`}
        >
          {m.emoji} {m.label}
        </button>
      ))}
    </div>
  );
}
