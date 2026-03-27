"use client";

interface Props {
  roast: string;
  loading: boolean;
}

const SECTIONS = [
  { emoji: "🔥", label: "ROAST",        color: "#f97316", bg: "rgba(249,115,22,0.07)",  border: "rgba(249,115,22,0.15)" },
  { emoji: "🧠", label: "INSIGHTS",     color: "#6366f1", bg: "rgba(99,102,241,0.07)",  border: "rgba(99,102,241,0.15)" },
  { emoji: "⚡", label: "ACTION PLAN",  color: "#f59e0b", bg: "rgba(245,158,11,0.07)",  border: "rgba(245,158,11,0.15)" },
  { emoji: "📊", label: "REALITY CHECK",color: "#22c55e", bg: "rgba(34,197,94,0.07)",   border: "rgba(34,197,94,0.15)"  },
  { emoji: "🏁", label: "MIC DROP",     color: "#ec4899", bg: "rgba(236,72,153,0.10)",  border: "rgba(236,72,153,0.20)" },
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
      <div className="flex flex-col items-center gap-5 py-12 animate-fade-in">
        {/* Pulsing fire orb */}
        <div className="relative">
          <div className="absolute inset-0 rounded-full blur-2xl bg-orange-500/30 scale-150 animate-pulse" />
          <div className="relative w-16 h-16 rounded-2xl flex items-center justify-center"
            style={{
              background: "linear-gradient(135deg, rgba(249,115,22,0.15), rgba(236,72,153,0.08))",
              border: "1px solid rgba(249,115,22,0.25)",
              boxShadow: "0 0 30px rgba(249,115,22,0.15)"
            }}>
            <span className="text-3xl" style={{ animation: "iconFloat 1.5s ease-in-out infinite" }}>🔥</span>
          </div>
          <div className="absolute inset-0 rounded-2xl border border-orange-500/20 animate-ping" style={{ animationDuration: "1.4s" }} />
        </div>
        <div className="space-y-1.5 text-center">
          <p className="text-white font-bold text-sm">
            AI is analyzing your financial crimes…
          </p>
          <p className="text-zinc-600 text-xs">Prepare to be roasted</p>
        </div>
        <div className="flex gap-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="w-1.5 h-1.5 rounded-full animate-bounce"
              style={{
                animationDelay: `${i * 0.12}s`,
                background: i < 2 ? "#f97316" : i < 4 ? "#ec4899" : "#8b5cf6"
              }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (!roast) return null;

  return (
    <div className="gcard animate-slide-up overflow-hidden">
      {/* Hero header */}
      <div className="roast-hero px-5 pt-5 pb-4 border-b" style={{ borderColor: "rgba(249,115,22,0.12)" }}>
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="absolute inset-0 blur-lg bg-orange-500/40 rounded-xl" />
            <div className="relative w-10 h-10 rounded-xl flex items-center justify-center text-xl"
              style={{ background: "linear-gradient(135deg, #f97316, #ec4899)", boxShadow: "0 4px 16px rgba(249,115,22,0.40)" }}>
              🎤
            </div>
          </div>
          <div>
            <h2 className="text-base font-black text-white leading-tight">Your Roast is Ready</h2>
            <p className="text-xs text-zinc-500 mt-0.5">Roasted by AI · No feelings were spared</p>
          </div>
        </div>
      </div>

      {/* Sections */}
      <div className="p-4 space-y-3">
        {SECTIONS.map(({ emoji, label, color, bg, border }, index) => {
          const content = parseSection(roast, emoji);
          if (!content) return null;
          const isMicDrop = label === "MIC DROP";

          if (isMicDrop) {
            return (
              <div key={label} className="rounded-2xl p-4 text-center space-y-1 animate-slide-up"
                style={{
                  animationDelay: `${index * 60}ms`,
                  background: "linear-gradient(135deg, rgba(236,72,153,0.12), rgba(249,115,22,0.08))",
                  border: "1px solid rgba(236,72,153,0.20)"
                }}>
                <p className="text-[10px] font-black uppercase tracking-widest" style={{ color }}>
                  {emoji} {label}
                </p>
                <p className="text-white font-bold text-[15px] italic leading-relaxed">
                  &ldquo;{content}&rdquo;
                </p>
              </div>
            );
          }

          return (
            <div key={label} className="rounded-xl p-3.5 space-y-1.5 animate-slide-up"
              style={{
                animationDelay: `${index * 60}ms`,
                background: bg,
                border: `1px solid ${border}`
              }}>
              <p className="text-[10px] font-black uppercase tracking-widest" style={{ color }}>
                {emoji} {label}
              </p>
              <p className="text-zinc-200 text-[14px] leading-relaxed whitespace-pre-wrap">
                {content}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
