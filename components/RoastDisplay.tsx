"use client";

interface Props {
  roast: string;
  loading: boolean;
}

const SECTIONS = [
  { emoji: "🔥", label: "ROAST", color: "text-orange-400" },
  { emoji: "🧠", label: "INSIGHTS", color: "text-blue-400" },
  { emoji: "⚡", label: "ACTION PLAN", color: "text-yellow-400" },
  { emoji: "📊", label: "REALITY CHECK", color: "text-green-400" },
  { emoji: "🏁", label: "MIC DROP", color: "text-pink-400" },
];

function parseSection(text: string, emoji: string): string | null {
  const escaped = emoji.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`${escaped}[^\\n]*\\n([\\s\\S]*?)(?=\\n[🔥🧠⚡📊🏁]|$)`);
  const match = text.match(regex);
  return match ? match[1].trim() : null;
}

export default function RoastDisplay({ roast, loading }: Props) {
  if (loading) {
    return (
      <div className="flex flex-col items-center gap-4 py-10 animate-fade-in">
        <div className="relative">
          <div className="w-14 h-14 rounded-2xl bg-orange-500/10 border border-orange-500/30 flex items-center justify-center">
            <span className="text-2xl animate-bounce">🔥</span>
          </div>
          <div className="absolute inset-0 rounded-2xl border border-orange-500/20 animate-ping" />
        </div>
        <div className="space-y-1 text-center">
          <p className="text-zinc-300 font-semibold text-sm">
            AI is analyzing your financial crimes...
          </p>
          <p className="text-zinc-600 text-xs">This might sting a little</p>
        </div>
        <div className="flex gap-1.5">
          {[0, 1, 2, 3].map((i) => (
            <div
              // eslint-disable-next-line react/no-array-index-key
              key={i}
              className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-bounce"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (!roast) return null;

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4 animate-slide-up">
      <h2 className="text-lg font-bold text-white">Your Roast is Ready 🎤</h2>
      {SECTIONS.map(({ emoji, label, color }, index) => {
        const content = parseSection(roast, emoji);
        if (!content) return null;
        const isMicDrop = label === "MIC DROP";
        return (
          <div
            key={label}
            className={`space-y-1.5 ${isMicDrop ? "pt-3 mt-1 border-t border-zinc-800" : ""}`}
            style={{ animationDelay: `${index * 60}ms` }}
          >
            <h3
              className={`text-[10px] font-black uppercase tracking-widest ${color}`}
            >
              {emoji} {label}
            </h3>
            <div
              className={`whitespace-pre-wrap leading-relaxed ${
                isMicDrop
                  ? "text-center italic text-orange-400 font-semibold text-sm"
                  : "text-zinc-200 text-[15px]"
              }`}
            >
              {content}
            </div>
          </div>
        );
      })}
    </div>
  );
}
