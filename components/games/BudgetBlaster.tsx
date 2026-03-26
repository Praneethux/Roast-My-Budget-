"use client";
import { useEffect, useRef, useState } from "react";

const CANVAS_W = 320;
const CANVAS_H = 450;

type Phase = "idle" | "playing" | "wave_complete" | "game_over" | "won";
type EnemyType = "regular" | "tough" | "boss";

interface Bullet { x: number; y: number; active: boolean; }
interface Enemy { x: number; y: number; emoji: string; alive: boolean; hits: number; maxHits: number; type: EnemyType; }
interface Explosion { x: number; y: number; timer: number; }
interface Star { x: number; y: number; speed: number; size: number; }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; color: string; }

interface GameState {
  playerX: number;
  bullets: Bullet[];
  enemies: Enemy[];
  explosions: Explosion[];
  particles: Particle[];
  stars: Star[];
  score: number;
  lives: number;
  wave: number;
  multiplier: number;
  comboTimer: number;
  comboText: string;
  phase: Phase;
  waveTimer: number;
  playerFlash: number;
  shootCooldown: number;
}

const REGULAR_EMOJIS = ["☕", "🛍️", "🍕", "📱", "🎮", "🍺", "👟", "🍔"];
const TOUGH_EMOJIS = ["💳", "🏪"];
const BOSS_EMOJI = "🏦";

interface Props { onClose: () => void; }

export default function BudgetBlaster({ onClose }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<GameState | null>(null);
  const [gamePhase, setGamePhase] = useState<Phase>("idle");
  const [finalScore, setFinalScore] = useState(0);
  const [waveNum, setWaveNum] = useState(1);
  const animRef = useRef<number>();
  const keysRef = useRef<Set<string>>(new Set());
  const leftHeldRef = useRef(false);
  const rightHeldRef = useRef(false);
  const bossVxRef = useRef(1.0);

  function initStars(): Star[] {
    return Array.from({ length: 40 }, () => ({
      x: Math.random() * CANVAS_W,
      y: Math.random() * CANVAS_H,
      speed: 0.2 + Math.random() * 0.6,
      size: Math.random() < 0.2 ? 1.5 : 0.8,
    }));
  }

  function initWave(wave: number): Enemy[] {
    const enemies: Enemy[] = [];
    const baseY = 70;
    const colSpacing = 55;
    const rowSpacing = 40;

    if (wave === 1) {
      for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) {
        enemies.push({ x: 40 + col * colSpacing, y: baseY + row * rowSpacing,
          emoji: REGULAR_EMOJIS[(row * 4 + col) % REGULAR_EMOJIS.length],
          alive: true, hits: 0, maxHits: 1, type: "regular" });
      }
    } else if (wave === 2) {
      for (let row = 0; row < 2; row++) for (let col = 0; col < 4; col++) {
        enemies.push({ x: 40 + col * colSpacing, y: baseY + row * rowSpacing,
          emoji: REGULAR_EMOJIS[(row * 4 + col) % REGULAR_EMOJIS.length],
          alive: true, hits: 0, maxHits: 1, type: "regular" });
      }
      for (let col = 0; col < 4; col++) {
        enemies.push({ x: 40 + col * colSpacing, y: baseY + 2 * rowSpacing,
          emoji: TOUGH_EMOJIS[col % TOUGH_EMOJIS.length],
          alive: true, hits: 0, maxHits: 2, type: "tough" });
      }
    } else {
      for (let row = 0; row < 2; row++) for (let col = 0; col < 4; col++) {
        enemies.push({ x: 40 + col * colSpacing, y: baseY + row * rowSpacing,
          emoji: REGULAR_EMOJIS[(row * 4 + col) % REGULAR_EMOJIS.length],
          alive: true, hits: 0, maxHits: 1, type: "regular" });
      }
      for (let col = 0; col < 4; col++) {
        enemies.push({ x: 40 + col * colSpacing, y: baseY + 2 * rowSpacing,
          emoji: TOUGH_EMOJIS[col % TOUGH_EMOJIS.length],
          alive: true, hits: 0, maxHits: 2, type: "tough" });
      }
      enemies.push({ x: CANVAS_W / 2, y: baseY - 30, emoji: BOSS_EMOJI,
        alive: true, hits: 0, maxHits: 5, type: "boss" });
    }
    return enemies;
  }

  function spawnParticles(s: GameState, x: number, y: number, color: string) {
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI * 2 * i) / 6 + Math.random() * 0.5;
      const speed = 1.5 + Math.random() * 2;
      s.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 20, color });
    }
  }

  function startGame() {
    bossVxRef.current = 1.0;
    const s: GameState = {
      playerX: CANVAS_W / 2, bullets: [], enemies: initWave(1),
      explosions: [], particles: [], stars: initStars(),
      score: 0, lives: 3, wave: 1, multiplier: 1,
      comboTimer: 0, comboText: "", phase: "playing",
      waveTimer: 0, playerFlash: 0, shootCooldown: 0,
    };
    stateRef.current = s;
    setGamePhase("playing");
    setWaveNum(1);
    setFinalScore(0);
  }

  function shoot() {
    const s = stateRef.current;
    if (!s || s.phase !== "playing") return;
    if (s.shootCooldown > 0) return;
    s.bullets.push({ x: s.playerX, y: CANVAS_H - 70, active: true });
    s.shootCooldown = 8;
  }

  useEffect(() => {
    if (gamePhase !== "playing" && gamePhase !== "wave_complete") return;

    function onKeyDown(e: KeyboardEvent) {
      keysRef.current.add(e.key);
      if (e.key === " ") { e.preventDefault(); shoot(); }
    }
    function onKeyUp(e: KeyboardEvent) { keysRef.current.delete(e.key); }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    animRef.current = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [gamePhase]);

  function loop() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const s = stateRef.current;
    if (!s) return;
    if (s.phase === "game_over" || s.phase === "won") return;

    // Handle retina
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== CANVAS_W * dpr) {
      canvas.width = CANVAS_W * dpr;
      canvas.height = CANVAS_H * dpr;
      canvas.style.width = `${CANVAS_W}px`;
      canvas.style.height = `${CANVAS_H}px`;
      ctx.scale(dpr, dpr);
    }

    if (s.phase === "wave_complete") {
      s.waveTimer--;
      if (s.waveTimer <= 0) {
        if (s.wave < 3) {
          s.wave++; s.enemies = initWave(s.wave); bossVxRef.current = 1.0; s.phase = "playing";
          setWaveNum(s.wave);
        } else {
          s.phase = "won"; setGamePhase("won"); setFinalScore(s.score); return;
        }
      }
      drawScene(ctx, s);
      animRef.current = requestAnimationFrame(loop);
      return;
    }

    if (s.phase !== "playing") { animRef.current = requestAnimationFrame(loop); return; }

    // Movement
    if (leftHeldRef.current || keysRef.current.has("ArrowLeft")) s.playerX = Math.max(24, s.playerX - 5);
    if (rightHeldRef.current || keysRef.current.has("ArrowRight")) s.playerX = Math.min(CANVAS_W - 24, s.playerX + 5);
    if (s.shootCooldown > 0) s.shootCooldown--;

    // Bullets
    s.bullets.forEach(b => { if (b.active) b.y -= 11; });
    s.bullets = s.bullets.filter(b => b.active && b.y > -20);

    // Stars
    s.stars.forEach(star => {
      star.y += star.speed;
      if (star.y > CANVAS_H) { star.y = 0; star.x = Math.random() * CANVAS_W; }
    });

    // Explosions + particles
    s.explosions.forEach(ex => ex.timer--);
    s.explosions = s.explosions.filter(ex => ex.timer > 0);
    s.particles.forEach(p => { p.x += p.vx; p.y += p.vy; p.life--; p.vy += 0.08; });
    s.particles = s.particles.filter(p => p.life > 0);

    if (s.comboTimer > 0) { s.comboTimer--; if (s.comboTimer <= 0) s.multiplier = 1; }
    if (s.playerFlash > 0) s.playerFlash--;

    // Enemy movement
    s.enemies.forEach(e => {
      if (!e.alive) return;
      if (e.type === "regular") e.y += 0.4;
      else if (e.type === "tough") e.y += 0.7;
      else { e.x += bossVxRef.current; e.y += 0.3; if (e.x < 40 || e.x > CANVAS_W - 40) bossVxRef.current *= -1; }
    });

    // Enemy reached bottom
    const reached = s.enemies.some(e => e.alive && e.y > CANVAS_H - 80);
    if (reached) {
      s.lives--;
      s.playerFlash = 30;
      s.multiplier = 1; s.comboTimer = 0;
      s.enemies = s.enemies.filter(e => !(e.alive && e.y > CANVAS_H - 80));
      if (s.lives <= 0) { s.phase = "game_over"; setGamePhase("game_over"); setFinalScore(s.score); return; }
    }

    // Bullet collision
    s.bullets.forEach(b => {
      if (!b.active) return;
      s.enemies.forEach(e => {
        if (!e.alive) return;
        const hitR = e.type === "boss" ? 28 : 20;
        if (Math.abs(b.x - e.x) < hitR && Math.abs(b.y - e.y) < hitR) {
          b.active = false;
          e.hits++;
          s.explosions.push({ x: e.x, y: e.y, timer: 18 });
          const hitColor = e.type === "boss" ? "#ef4444" : e.type === "tough" ? "#f59e0b" : "#f97316";
          spawnParticles(s, e.x, e.y, hitColor);
          if (e.hits >= e.maxHits) {
            e.alive = false;
            let pts = e.type === "boss" ? 100 : e.type === "tough" ? 25 : 10;
            s.multiplier = Math.min(4, s.multiplier + 1);
            s.comboTimer = 120;
            s.comboText = s.multiplier === 2 ? "x2 COMBO!" : s.multiplier === 3 ? "x3 HOT!" : s.multiplier === 4 ? "x4 INSANE!" : "";
            s.score += pts * s.multiplier;
          }
        }
      });
    });

    if (!s.enemies.some(e => e.alive)) { s.phase = "wave_complete"; s.waveTimer = 130; }

    drawScene(ctx, s);
    animRef.current = requestAnimationFrame(loop);
  }

  function drawScene(ctx: CanvasRenderingContext2D, s: GameState) {
    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    bg.addColorStop(0, "#09090b");
    bg.addColorStop(1, "#18181b");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Stars with glow
    s.stars.forEach(star => {
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${0.2 + star.size * 0.15})`;
      ctx.fill();
    });

    // Scan line effect (subtle)
    ctx.fillStyle = "rgba(255,255,255,0.015)";
    for (let y = 0; y < CANVAS_H; y += 4) ctx.fillRect(0, y, CANVAS_W, 1);

    // HUD background bar
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(0, 0, CANVAS_W, 34);
    ctx.strokeStyle = "rgba(249,115,22,0.25)";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 34); ctx.lineTo(CANVAS_W, 34); ctx.stroke();

    // HUD score
    ctx.textAlign = "left";
    ctx.font = "bold 12px -apple-system, system-ui, sans-serif";
    ctx.fillStyle = "#eab308";
    ctx.fillText(`💰 ${s.score}`, 10, 22);

    // HUD wave
    ctx.textAlign = "center";
    ctx.fillStyle = "#a1a1aa";
    ctx.fillText(`WAVE ${s.wave}/3`, CANVAS_W / 2, 22);

    // HUD lives (hearts)
    ctx.textAlign = "right";
    ctx.font = "12px serif";
    ctx.fillText("❤️".repeat(s.lives), CANVAS_W - 8, 22);

    // Combo banner
    if (s.multiplier > 1 && s.comboTimer > 40) {
      const alpha = Math.min(1, s.comboTimer / 60);
      ctx.textAlign = "center";
      ctx.font = "bold 15px -apple-system, system-ui, sans-serif";
      ctx.fillStyle = `rgba(249,115,22,${alpha})`;
      ctx.shadowColor = "#f97316"; ctx.shadowBlur = 12;
      ctx.fillText(`x${s.multiplier} ${s.comboText}`, CANVAS_W / 2, 52);
      ctx.shadowBlur = 0;
    }

    // Wave complete overlay
    if (s.phase === "wave_complete") {
      ctx.fillStyle = "rgba(0,0,0,0.75)";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.textAlign = "center";
      ctx.font = "bold 20px -apple-system, system-ui, sans-serif";
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = "#f97316"; ctx.shadowBlur = 20;
      ctx.fillText(`WAVE ${s.wave} CLEARED! 🔥`, CANVAS_W / 2, CANVAS_H / 2 - 10);
      ctx.shadowBlur = 0;
      ctx.font = "13px -apple-system, system-ui, sans-serif";
      ctx.fillStyle = "#71717a";
      ctx.fillText("Next wave incoming...", CANVAS_W / 2, CANVAS_H / 2 + 14);
      return;
    }

    // Enemies
    s.enemies.forEach(e => {
      if (!e.alive) return;
      ctx.textAlign = "center";
      ctx.font = e.type === "boss" ? "26px serif" : "18px serif";
      ctx.fillText(e.emoji, e.x, e.y + 6);

      // Health bar for tough / boss
      if (e.type === "tough" || e.type === "boss") {
        const w = e.type === "boss" ? 32 : 22;
        const ratio = 1 - e.hits / e.maxHits;
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.beginPath();
        ctx.roundRect?.(e.x - w/2, e.y - 18, w, 4, 2);
        ctx.fill();
        ctx.fillStyle = ratio > 0.5 ? "#22c55e" : ratio > 0.25 ? "#f59e0b" : "#ef4444";
        ctx.beginPath();
        ctx.roundRect?.(e.x - w/2, e.y - 18, w * ratio, 4, 2);
        ctx.fill();
      }
    });

    // Particles
    s.particles.forEach(p => {
      const alpha = p.life / 20;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5 * alpha, 0, Math.PI * 2);
      ctx.fillStyle = p.color + Math.round(alpha * 255).toString(16).padStart(2, "0");
      ctx.fill();
    });

    // Explosions (ring)
    s.explosions.forEach(ex => {
      if (ex.timer <= 0) return;
      const progress = 1 - ex.timer / 18;
      const r = 6 + progress * 18;
      const alpha = ex.timer / 18;
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(249,115,22,${alpha * 0.8})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // Bullets with glow trail
    s.bullets.forEach(b => {
      if (!b.active) return;
      ctx.shadowColor = "#f97316"; ctx.shadowBlur = 8;
      ctx.fillStyle = "#fb923c";
      ctx.fillRect(b.x - 2, b.y - 12, 4, 12);
      ctx.fillStyle = "#fff";
      ctx.fillRect(b.x - 1, b.y - 4, 2, 4);
      ctx.shadowBlur = 0;
    });

    // Player ship
    ctx.font = "26px serif";
    ctx.textAlign = "center";
    if (s.playerFlash > 0 && Math.floor(s.playerFlash / 4) % 2 === 0) {
      ctx.globalAlpha = 0.3;
    } else {
      // Engine glow
      ctx.shadowColor = "#f97316"; ctx.shadowBlur = 16;
    }
    ctx.fillText("🚀", s.playerX, CANVAS_H - 36);
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    // Bottom boundary line
    ctx.strokeStyle = "rgba(249,115,22,0.15)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 8]);
    ctx.beginPath();
    ctx.moveTo(0, CANVAS_H - 80); ctx.lineTo(CANVAS_W, CANVAS_H - 80);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function resetGame() {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    leftHeldRef.current = false; rightHeldRef.current = false;
    startGame();
  }

  // ── IDLE SCREEN ──────────────────────────────────────────────────────────
  if (gamePhase === "idle") {
    return (
      <div className="space-y-4">
        {/* Hero card */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-zinc-900 to-black border border-white/[0.08] p-6">
          {/* Starfield bg decoration */}
          <div className="absolute inset-0 opacity-30">
            {Array.from({length: 24}).map((_, i) => (
              <div key={i} className="absolute rounded-full bg-white"
                style={{ width: i % 5 === 0 ? 2 : 1, height: i % 5 === 0 ? 2 : 1,
                  left: `${(i * 17 + 7) % 100}%`, top: `${(i * 23 + 11) % 100}%`, opacity: 0.4 + (i % 3) * 0.2 }} />
            ))}
          </div>
          <div className="relative text-center space-y-3">
            <div className="text-5xl">🚀</div>
            <div>
              <h2 className="text-white font-black text-2xl tracking-tight">Budget Blaster</h2>
              <p className="text-zinc-500 text-sm mt-1">Destroy your bad spending habits</p>
            </div>
            {/* Stats */}
            <div className="grid grid-cols-3 gap-2 pt-2">
              {[["3", "Waves", "⚔️"], ["3", "Lives", "❤️"], ["x4", "Max Combo", "🔥"]].map(([val, label, icon]) => (
                <div key={label} className="bg-white/[0.05] border border-white/[0.06] rounded-xl p-2.5">
                  <div className="text-base">{icon}</div>
                  <div className="text-white font-black text-sm">{val}</div>
                  <div className="text-zinc-600 text-[10px]">{label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* How to play */}
        <div className="bg-[#141414] border border-white/[0.06] rounded-xl p-4">
          <p className="text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-3">How to play</p>
          <div className="space-y-2">
            {[
              ["◀▶", "Move left / right"],
              ["🔥 FIRE", "Shoot the bad habits"],
              ["💥", "Chain kills for combo bonus"],
            ].map(([key, desc]) => (
              <div key={key} className="flex items-center gap-3">
                <span className="bg-white/[0.06] border border-white/[0.08] text-white text-xs font-bold px-2 py-1 rounded-lg min-w-[48px] text-center shrink-0">{key}</span>
                <span className="text-zinc-500 text-xs">{desc}</span>
              </div>
            ))}
          </div>
        </div>

        <button type="button" onClick={startGame}
          className="w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white font-black py-4 rounded-2xl text-base cursor-pointer hover:from-orange-400 hover:to-pink-400 hover:scale-[1.02] hover:shadow-xl hover:shadow-orange-500/30 active:scale-95 transition-all duration-200">
          🚀 Launch Game
        </button>
        <button type="button" onClick={onClose}
          className="w-full text-zinc-600 text-sm py-2 hover:text-white transition-colors rounded-lg hover:bg-zinc-800/50 cursor-pointer">
          ← Back
        </button>
      </div>
    );
  }

  const isDone = gamePhase === "game_over" || gamePhase === "won";

  return (
    <div className="space-y-3">
      {/* Live wave indicator */}
      {!isDone && (
        <div className="flex items-center justify-between px-1">
          <div className="flex gap-1.5">
            {[1, 2, 3].map(w => (
              <div key={w} className={`h-1.5 rounded-full transition-all duration-500 ${
                w < waveNum ? "w-8 bg-orange-500" : w === waveNum ? "w-8 bg-orange-500 animate-pulse" : "w-8 bg-zinc-800"
              }`} />
            ))}
          </div>
          <span className="text-zinc-500 text-xs font-semibold">Wave {waveNum}/3</span>
        </div>
      )}

      {/* Canvas */}
      {!isDone && (
        <canvas
          ref={canvasRef}
          className="rounded-2xl border border-zinc-800/80 w-full block shadow-2xl shadow-black/60"
          style={{ imageRendering: "pixelated" }}
        />
      )}

      {/* Game Over / Win screen */}
      {isDone && (
        <div className={`relative overflow-hidden rounded-2xl border p-6 text-center space-y-4 ${
          gamePhase === "won"
            ? "bg-gradient-to-br from-orange-950/40 to-black border-orange-700/40"
            : "bg-gradient-to-br from-red-950/40 to-black border-red-900/40"
        }`}>
          {/* BG glow */}
          <div className={`absolute inset-0 opacity-20 ${
            gamePhase === "won" ? "bg-orange-500" : "bg-red-500"
          }`} style={{ filter: "blur(60px)" }} />

          <div className="relative z-10 space-y-4">
            <div className="text-5xl">{gamePhase === "won" ? "🏆" : "💀"}</div>
            <div>
              <p className={`font-black text-2xl ${gamePhase === "won" ? "text-orange-400" : "text-red-400"}`}>
                {gamePhase === "won" ? "BUDGET DESTROYED!" : "GAME OVER"}
              </p>
              <p className="text-zinc-500 text-sm mt-1">
                {gamePhase === "won" ? "All 3 waves cleared!" : "Your bad habits survived..."}
              </p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-white/[0.05] border border-white/[0.06] rounded-xl p-3">
                <p className="text-zinc-500 text-xs">Final Score</p>
                <p className="text-yellow-400 font-black text-xl">{finalScore}</p>
              </div>
              <div className="bg-white/[0.05] border border-white/[0.06] rounded-xl p-3">
                <p className="text-zinc-500 text-xs">Waves Cleared</p>
                <p className="text-white font-black text-xl">
                  {gamePhase === "won" ? "3/3" : `${Math.max(0, waveNum - 1)}/3`}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={resetGame}
                className="bg-gradient-to-r from-orange-500 to-pink-500 text-white font-black py-3.5 rounded-xl hover:from-orange-400 hover:to-pink-400 hover:scale-[1.02] active:scale-95 transition-all duration-200 cursor-pointer text-sm">
                🔄 Play Again
              </button>
              <button type="button" onClick={onClose}
                className="bg-white/[0.06] border border-white/[0.08] text-zinc-300 text-sm font-semibold py-3.5 rounded-xl hover:bg-white/[0.10] hover:text-white active:scale-95 transition-all duration-200 cursor-pointer">
                ← Back
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Touch controls */}
      {!isDone && (
        <div className="grid grid-cols-3 gap-2">
          <button type="button"
            onTouchStart={() => leftHeldRef.current = true}
            onTouchEnd={() => leftHeldRef.current = false}
            onMouseDown={() => leftHeldRef.current = true}
            onMouseUp={() => leftHeldRef.current = false}
            onMouseLeave={() => leftHeldRef.current = false}
            className="bg-[#1c1c1c] border border-zinc-700/80 py-4 rounded-xl text-xl hover:bg-zinc-700 active:bg-zinc-600 active:scale-90 min-h-[52px] cursor-pointer transition-all select-none">
            ◀
          </button>
          <button type="button"
            onTouchStart={shoot} onClick={shoot}
            className="bg-gradient-to-b from-red-500 to-rose-700 border border-red-400/60 text-white font-black text-sm py-4 rounded-xl hover:from-red-400 active:scale-90 min-h-[52px] cursor-pointer transition-all select-none shadow-lg shadow-red-900/40">
            🔥 FIRE
          </button>
          <button type="button"
            onTouchStart={() => rightHeldRef.current = true}
            onTouchEnd={() => rightHeldRef.current = false}
            onMouseDown={() => rightHeldRef.current = true}
            onMouseUp={() => rightHeldRef.current = false}
            onMouseLeave={() => rightHeldRef.current = false}
            className="bg-[#1c1c1c] border border-zinc-700/80 py-4 rounded-xl text-xl hover:bg-zinc-700 active:bg-zinc-600 active:scale-90 min-h-[52px] cursor-pointer transition-all select-none">
            ▶
          </button>
        </div>
      )}
    </div>
  );
}
