"use client";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase";

const CHALLENGES = [
  { text: "No coffee for 3 days", emoji: "☕", reward: 15, color: "#f97316", days: 3 },
  { text: "Cook at home all week", emoji: "🍳", reward: 50, color: "#ec4899", days: 7 },
  { text: "No online shopping today", emoji: "🛍️", reward: 30, color: "#8b5cf6", days: 1 },
  { text: "Walk instead of Uber", emoji: "🚶", reward: 20, color: "#06b6d4", days: 3 },
  { text: "Cancel 1 subscription", emoji: "📱", reward: 10, color: "#22c55e", days: 30 },
  { text: "Pack lunch 5 days", emoji: "🥪", reward: 40, color: "#eab308", days: 5 },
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

  function draw(rot: number) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = 320;
    canvas.height = 320;

    const cx = 160;
    const cy = 160;
    const r = 148;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Outer glow ring
    ctx.beginPath();
    ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(249,115,22,0.25)";
    ctx.lineWidth = 12;
    ctx.stroke();

    // Segments
    CHALLENGES.forEach((ch, i) => {
      const start = i * segAngle + rot;
      const end = (i + 1) * segAngle + rot;

      const grad = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r);
      grad.addColorStop(0, `${ch.color}88`);
      grad.addColorStop(1, `${ch.color}dd`);

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, start, end);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = "#09090b";
      ctx.lineWidth = 2.5;
      ctx.stroke();
    });

    // Text + emoji
    ctx.shadowColor = "rgba(0,0,0,1)";
    ctx.shadowBlur = 6;
    CHALLENGES.forEach((ch, i) => {
      const mid = (i + 0.5) * segAngle + rot;
      const emojiRadius = 118;
      const labelRadius = 88;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(mid);
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";

      // Emoji
      ctx.font = "16px serif";
      ctx.fillText(ch.emoji, 0, -emojiRadius);

      // Label (possibly two lines)
      ctx.font = "bold 9px system-ui";
      const words = ch.text.split(" ");
      let line1 = "";
      let line2 = "";
      for (const word of words) {
        if ((line1 + " " + word).trim().length <= 14 || line1.length === 0) {
          line1 = (line1 ? `${line1} ` : "") + word;
        } else {
          line2 = (line2 ? `${line2} ` : "") + word;
        }
      }
      if (!line2 && line1.length > 14) {
        line1 = ch.text.slice(0, 14);
        line2 = ch.text.slice(14);
      }

      if (line2) {
        ctx.fillText(line1, 0, -labelRadius - 5);
        ctx.fillText(line2, 0, -labelRadius + 7);
      } else {
        ctx.fillText(line1, 0, -labelRadius);
      }

      ctx.restore();
    });
    ctx.shadowBlur = 0;

    // Center hub
    const hubGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 32);
    hubGrad.addColorStop(0, "#3f3f46");
    hubGrad.addColorStop(1, "#09090b");
    ctx.beginPath();
    ctx.arc(cx, cy, 32, 0, Math.PI * 2);
    ctx.fillStyle = hubGrad;
    ctx.fill();
    ctx.strokeStyle = "#f97316";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.font = "20px serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.fillText("🔥", cx, cy + 8);

    // Pointer (top, above everything)
    ctx.save();
    ctx.translate(cx, 0);
    ctx.beginPath();
    ctx.moveTo(0, 26);
    ctx.lineTo(-11, 4);
    ctx.quadraticCurveTo(0, -4, 11, 4);
    ctx.closePath();
    ctx.fillStyle = "#f97316";
    ctx.shadowColor = "#f97316";
    ctx.shadowBlur = 16;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 2, 4, 0, Math.PI * 2);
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
      let eased = easeOut(progress);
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
        const finalRot = targetRot;
        const norm = ((finalRot % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
        const idx = Math.floor(((2 * Math.PI - norm) % (2 * Math.PI)) / segAngle) % CHALLENGES.length;
        setResult(CHALLENGES[idx]);
      }
    }

    requestAnimationFrame(frame);
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-center">
        <canvas
          ref={canvasRef}
          width={320}
          height={320}
          className="rounded-full"
        />
      </div>

      {result && (
        <div className="space-y-3">
          <p className="text-xs text-zinc-400 text-center">✨ You landed on...</p>
          <div className="bg-zinc-900 border border-orange-500/70 rounded-2xl p-4 space-y-3">
            <div className="flex items-center gap-3">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl transition-transform duration-200 hover:scale-110"
                style={{ backgroundColor: `${result.color}33` }}
              >
                {result.emoji}
              </div>
              <div>
                <p className="text-white font-black text-sm">{result.text}</p>
                <p className="text-orange-400 text-xs font-semibold">
                  Save ~${result.reward} · {result.days} day{result.days > 1 ? "s" : ""}
                </p>
              </div>
            </div>
            {saved && (
              <p className="text-xs text-emerald-400 text-center">
                ✅ Saved to Savings Tab!
              </p>
            )}
            {error && (
              <p className="text-xs text-red-400 text-center">
                {error}
              </p>
            )}
            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={saveChallenge}
                disabled={saving || saved}
                className={`w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white text-sm font-semibold py-2.5 rounded-xl transition-all duration-200 ${
                  saving || saved
                    ? "opacity-60 cursor-not-allowed"
                    : "cursor-pointer hover:from-orange-600 hover:to-pink-600 hover:scale-105 hover:shadow-xl hover:shadow-orange-500/30 active:scale-95"
                }`}
              >
                {saved ? "Saved to Savings" : saving ? "Saving..." : "✅ Accept Challenge"}
              </button>
              <button
                type="button"
                onClick={spin}
                disabled={spinning}
                className={`w-full text-xs text-zinc-300 py-2 rounded-lg border border-zinc-700 transition-all duration-200 ${
                  spinning
                    ? "opacity-50 cursor-not-allowed"
                    : "cursor-pointer hover:bg-zinc-800 hover:border-orange-500 hover:scale-105 active:scale-95"
                }`}
              >
                🔁 Spin again
              </button>
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={spin}
        disabled={spinning}
        className={`w-full border border-zinc-700 text-white font-black py-3.5 rounded-2xl bg-zinc-800 transition-all duration-200 ${
          spinning
            ? "opacity-60 cursor-not-allowed"
            : "cursor-pointer hover:bg-zinc-700 hover:border-orange-500 hover:shadow-lg hover:shadow-orange-500/20 hover:scale-105 active:scale-95"
        }`}
      >
        {spinning ? "Spinning... 🌀" : "🎰 Spin the Wheel"}
      </button>
      <button
        type="button"
        onClick={onClose}
        className="w-full text-zinc-500 text-sm py-2 transition-all duration-200 hover:text-white hover:bg-zinc-800 rounded-lg active:scale-95 cursor-pointer"
      >
        Back
      </button>
    </div>
  );
}
