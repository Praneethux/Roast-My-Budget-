"use client";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase";

const CHALLENGES = [
  { text: "No coffee for 3 days", emoji: "☕", reward: 15, color: "#f97316", days: 3 },
  { text: "Cook at home all week", emoji: "🍳", reward: 50, color: "#ec4899", days: 7 },
  { text: "No online shopping today", emoji: "🛍️", reward: 30, color: "#8b5cf6", days: 1 },
  { text: "Walk instead of Uber", emoji: "🚶", reward: 20, color: "#06b6d4", days: 3 },
  { text: "Cancel 1 subscription", emoji: "📱", reward: 10, color: "#10b981", days: 30 },
  { text: "Pack lunch 5 days", emoji: "🥪", reward: 40, color: "#f59e0b", days: 5 },
  { text: "No alcohol this weekend", emoji: "🍺", reward: 35, color: "#ef4444", days: 2 },
  { text: "Free entertainment only", emoji: "🎬", reward: 25, color: "#a855f7", days: 7 },
];

interface Props {
  userId: string;
  onClose: () => void;
}

export default function SpinWheel({ userId, onClose }: Props) {
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState<(typeof CHALLENGES)[number] | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const supabase = createClient();

  const segAngle = (2 * Math.PI) / CHALLENGES.length;
  const SIZE = 300;

  function draw(rot: number) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Fix blur on retina/high-DPI screens
    const dpr = window.devicePixelRatio || 1;
    canvas.width = SIZE * dpr;
    canvas.height = SIZE * dpr;
    canvas.style.width = `${SIZE}px`;
    canvas.style.height = `${SIZE}px`;
    ctx.scale(dpr, dpr);

    const cx = SIZE / 2;
    const cy = SIZE / 2;
    const r = SIZE / 2 - 10;

    ctx.clearRect(0, 0, SIZE, SIZE);

    // Dark outer ring shadow
    ctx.beginPath();
    ctx.arc(cx, cy, r + 8, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fill();

    // Outer decorative ring
    ctx.beginPath();
    ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
    const outerRing = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    outerRing.addColorStop(0, "#3f3f46");
    outerRing.addColorStop(1, "#27272a");
    ctx.fillStyle = outerRing;
    ctx.fill();

    // Glow ring
    ctx.beginPath();
    ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(249,115,22,0.4)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Segments
    CHALLENGES.forEach((ch, i) => {
      const start = i * segAngle + rot;
      const end = (i + 1) * segAngle + rot;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, start, end);
      ctx.closePath();

      // Alternating brightness for adjacent segments
      const isDark = i % 2 === 0;
      const alpha = isDark ? "cc" : "ff";
      ctx.fillStyle = ch.color + alpha;
      ctx.fill();

      // Thin divider lines
      ctx.strokeStyle = "rgba(0,0,0,0.5)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    // Text + emoji on each segment
    ctx.shadowColor = "rgba(0,0,0,0.8)";
    ctx.shadowBlur = 4;
    CHALLENGES.forEach((ch, i) => {
      const mid = (i + 0.5) * segAngle + rot;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(mid);
      ctx.textAlign = "center";

      // Emoji
      ctx.font = `${Math.round(14 * (SIZE / 300))}px serif`;
      ctx.fillStyle = "#ffffff";
      ctx.fillText(ch.emoji, 0, -r + 22);

      // Label — two-line wrapping
      ctx.font = `bold ${Math.round(8 * (SIZE / 300))}px -apple-system, system-ui, sans-serif`;
      ctx.fillStyle = "rgba(255,255,255,0.95)";
      const words = ch.text.split(" ");
      let line1 = "";
      let line2 = "";
      for (const word of words) {
        if ((line1 + " " + word).trim().length <= 13 || line1.length === 0) {
          line1 = (line1 ? `${line1} ` : "") + word;
        } else {
          line2 = (line2 ? `${line2} ` : "") + word;
        }
      }
      const labelY = -r + 44;
      if (line2) {
        ctx.fillText(line1, 0, labelY);
        ctx.fillText(line2, 0, labelY + 10);
      } else {
        ctx.fillText(line1, 0, labelY + 5);
      }

      ctx.restore();
    });
    ctx.shadowBlur = 0;

    // Center hub
    const hubR = 28;
    const hubGrad = ctx.createRadialGradient(cx, cy - 4, 2, cx, cy, hubR);
    hubGrad.addColorStop(0, "#52525b");
    hubGrad.addColorStop(1, "#18181b");
    ctx.beginPath();
    ctx.arc(cx, cy, hubR, 0, Math.PI * 2);
    ctx.fillStyle = hubGrad;
    ctx.fill();

    // Hub border
    ctx.beginPath();
    ctx.arc(cx, cy, hubR, 0, Math.PI * 2);
    ctx.strokeStyle = "#f97316";
    ctx.lineWidth = 2.5;
    ctx.shadowColor = "#f97316";
    ctx.shadowBlur = 8;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Hub fire emoji
    ctx.font = "18px serif";
    ctx.textAlign = "center";
    ctx.fillText("🔥", cx, cy + 7);

    // Pointer (triangle pointing down from top)
    ctx.save();
    ctx.translate(cx, 14);
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(-9, -2);
    ctx.lineTo(9, -2);
    ctx.closePath();
    ctx.fillStyle = "#f97316";
    ctx.shadowColor = "#f97316";
    ctx.shadowBlur = 12;
    ctx.fill();
    // White dot on pointer
    ctx.beginPath();
    ctx.arc(0, -2, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.shadowBlur = 0;
    ctx.fill();
    ctx.restore();
  }

  function easeOut(t: number): number {
    return 1 - Math.pow(1 - t, 5);
  }

  useEffect(() => {
    draw(rotation);
  }, [rotation]);

  async function saveChallenge() {
    if (!result || saving) return;
    setSaving(true);
    setError("");
    try {
      const today = new Date();
      const deadline = new Date();
      deadline.setDate(today.getDate() + result.days);

      const { error: insertError } = await supabase.from("savings_challenges").insert({
        user_id: userId,
        title: `${result.emoji} ${result.text}`,
        goal_amount: result.reward,
        saved_amount: 0,
        deadline: deadline.toISOString().split("T")[0],
        completed: false,
      });

      if (insertError) {
        setError("Could not save challenge. Try again.");
      } else {
        setSaved(true);
      }
    } finally {
      setSaving(false);
    }
  }

  function spin() {
    if (spinning) return;
    setSpinning(true);
    setResult(null);
    setSaved(false);

    const baseSpins = 8;
    const extraSpins = Math.random() * 4;
    const extraAngle = Math.random() * 2 * Math.PI;
    const totalRot = (baseSpins + extraSpins) * 2 * Math.PI + extraAngle;
    const startRot = rotation;
    const targetRot = startRot + totalRot;

    const duration = 6500;
    let startTime: number | null = null;

    function frame(now: number) {
      if (startTime === null) startTime = now;
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = easeOut(progress);
      let currentRot = startRot + totalRot * eased;

      if (progress > 0.85) {
        const bp = (progress - 0.85) / 0.15;
        const bounce = Math.sin(bp * Math.PI * 4) * (1 - bp) * 0.06;
        currentRot += bounce;
      }

      setRotation(currentRot);
      draw(currentRot);

      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        setSpinning(false);
        const norm = ((targetRot % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
        const idx = Math.floor(((2 * Math.PI - norm) % (2 * Math.PI)) / segAngle) % CHALLENGES.length;
        setResult(CHALLENGES[idx]);
      }
    }

    requestAnimationFrame(frame);
  }

  return (
    <div className="space-y-5">
      {/* Wheel */}
      <div className="flex justify-center items-center">
        <div className="relative">
          <canvas ref={canvasRef} className="block" />
        </div>
      </div>

      {/* Result card */}
      {result && (
        <div className="space-y-3 animate-fade-in">
          <p className="text-xs text-zinc-400 text-center tracking-widest uppercase">✨ You landed on</p>
          <div
            className="rounded-2xl p-4 space-y-3 border"
            style={{
              background: `linear-gradient(135deg, ${result.color}18, ${result.color}08)`,
              borderColor: `${result.color}50`,
            }}
          >
            <div className="flex items-center gap-3">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
                style={{ background: `${result.color}25` }}
              >
                {result.emoji}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white font-bold text-sm leading-snug">{result.text}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span
                    className="text-xs font-semibold px-2 py-0.5 rounded-full"
                    style={{ background: `${result.color}30`, color: result.color }}
                  >
                    Save ~${result.reward}
                  </span>
                  <span className="text-zinc-500 text-xs">{result.days} day{result.days > 1 ? "s" : ""}</span>
                </div>
              </div>
            </div>

            {saved && (
              <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3 py-2 text-center">
                <p className="text-emerald-400 text-xs font-semibold">✅ Challenge saved to Savings tab!</p>
              </div>
            )}
            {error && (
              <p className="text-red-400 text-xs text-center">{error}</p>
            )}

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={saveChallenge}
                disabled={saving || saved}
                className="w-full text-white text-sm font-semibold py-2.5 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer hover:scale-[1.02] active:scale-95"
                style={{
                  background: saved
                    ? "rgba(16,185,129,0.3)"
                    : `linear-gradient(135deg, ${result.color}, ${result.color}cc)`,
                }}
              >
                {saved ? "Saved! 🎉" : saving ? "Saving..." : "✅ Accept Challenge"}
              </button>
              <button
                type="button"
                onClick={spin}
                disabled={spinning}
                className="w-full text-xs text-zinc-400 py-2 rounded-xl border border-zinc-700/60 hover:border-zinc-500 hover:text-white hover:bg-zinc-800 transition-all duration-200 cursor-pointer active:scale-95"
              >
                🔁 Spin again
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Spin button */}
      {!result && (
        <button
          type="button"
          onClick={spin}
          disabled={spinning}
          className={`w-full py-4 rounded-2xl font-black text-base transition-all duration-200 ${
            spinning
              ? "bg-zinc-800 text-zinc-500 cursor-not-allowed"
              : "bg-gradient-to-r from-orange-500 to-pink-500 text-white cursor-pointer hover:from-orange-400 hover:to-pink-400 hover:scale-[1.02] hover:shadow-xl hover:shadow-orange-500/30 active:scale-95"
          }`}
        >
          {spinning ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
              Spinning...
            </span>
          ) : "🎰 Spin the Wheel"}
        </button>
      )}

      <button
        type="button"
        onClick={onClose}
        className="w-full text-zinc-500 text-sm py-2 hover:text-white transition-colors rounded-lg hover:bg-zinc-800/50 cursor-pointer"
      >
        ← Back
      </button>
    </div>
  );
}
