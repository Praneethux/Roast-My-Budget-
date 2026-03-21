"use client";
import { useEffect, useRef, useState } from "react";

const CANVAS_W = 320;
const CANVAS_H = 450;

type Phase = "idle" | "playing" | "wave_complete" | "game_over" | "won";
type EnemyType = "regular" | "tough" | "boss";

interface Bullet {
  x: number;
  y: number;
  active: boolean;
}

interface Enemy {
  x: number;
  y: number;
  emoji: string;
  alive: boolean;
  hits: number;
  maxHits: number;
  type: EnemyType;
}

interface Explosion {
  x: number;
  y: number;
  timer: number;
}

interface Star {
  x: number;
  y: number;
  speed: number;
}

interface GameState {
  playerX: number;
  bullets: Bullet[];
  enemies: Enemy[];
  explosions: Explosion[];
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
}

const REGULAR_EMOJIS = ["☕", "🛍️", "🍕", "📱", "🎮", "🍺", "👟", "🍔"];
const TOUGH_EMOJIS = ["💳", "🏪"];
const BOSS_EMOJI = "🏦";

interface Props {
  onClose: () => void;
}

export default function BudgetBlaster({ onClose }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<GameState | null>(null);
  const [gamePhase, setGamePhase] = useState<Phase>("idle");
  const [finalScore, setFinalScore] = useState(0);
  const animRef = useRef<number>();
  const keysRef = useRef<Set<string>>(new Set());
  const leftHeldRef = useRef(false);
  const rightHeldRef = useRef(false);
  const bossVxRef = useRef(1.0);

  function initStars(): Star[] {
    const stars: Star[] = [];
    for (let i = 0; i < 25; i++) {
      stars.push({
        x: Math.random() * CANVAS_W,
        y: Math.random() * CANVAS_H,
        speed: 0.3 + Math.random() * 0.5,
      });
    }
    return stars;
  }

  function initWave(wave: number): Enemy[] {
    const enemies: Enemy[] = [];
    const baseY = 70;
    const colSpacing = 55;
    const rowSpacing = 40;

    if (wave === 1) {
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 4; col++) {
          const x = 40 + col * colSpacing;
          const y = baseY + row * rowSpacing;
          enemies.push({
            x,
            y,
            emoji: REGULAR_EMOJIS[(row * 4 + col) % REGULAR_EMOJIS.length],
            alive: true,
            hits: 0,
            maxHits: 1,
            type: "regular",
          });
        }
      }
    } else if (wave === 2) {
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 4; col++) {
          enemies.push({
            x: 40 + col * colSpacing,
            y: baseY + row * rowSpacing,
            emoji: REGULAR_EMOJIS[(row * 4 + col) % REGULAR_EMOJIS.length],
            alive: true,
            hits: 0,
            maxHits: 1,
            type: "regular",
          });
        }
      }
      for (let col = 0; col < 4; col++) {
        enemies.push({
          x: 40 + col * colSpacing,
          y: baseY + 2 * rowSpacing,
          emoji: TOUGH_EMOJIS[col % TOUGH_EMOJIS.length],
          alive: true,
          hits: 0,
          maxHits: 2,
          type: "tough",
        });
      }
    } else {
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 4; col++) {
          enemies.push({
            x: 40 + col * colSpacing,
            y: baseY + row * rowSpacing,
            emoji: REGULAR_EMOJIS[(row * 4 + col) % REGULAR_EMOJIS.length],
            alive: true,
            hits: 0,
            maxHits: 1,
            type: "regular",
          });
        }
      }
      for (let col = 0; col < 4; col++) {
        enemies.push({
          x: 40 + col * colSpacing,
          y: baseY + 2 * rowSpacing,
          emoji: TOUGH_EMOJIS[col % TOUGH_EMOJIS.length],
          alive: true,
          hits: 0,
          maxHits: 2,
          type: "tough",
        });
      }
      enemies.push({
        x: CANVAS_W / 2,
        y: baseY - 30,
        emoji: BOSS_EMOJI,
        alive: true,
        hits: 0,
        maxHits: 5,
        type: "boss",
      });
    }
    return enemies;
  }

  function startGame() {
    bossVxRef.current = 1.0;
    const s: GameState = {
      playerX: CANVAS_W / 2,
      bullets: [],
      enemies: initWave(1),
      explosions: [],
      stars: initStars(),
      score: 0,
      lives: 3,
      wave: 1,
      multiplier: 1,
      comboTimer: 0,
      comboText: "",
      phase: "playing",
      waveTimer: 0,
      playerFlash: 0,
    };
    stateRef.current = s;
    setGamePhase("playing");
    setFinalScore(0);
  }

  function shoot() {
    const s = stateRef.current;
    if (!s || s.phase !== "playing") return;
    s.bullets.push({
      x: s.playerX,
      y: CANVAS_H - 70,
      active: true,
    });
  }

  function moveLeft() {
    leftHeldRef.current = true;
    rightHeldRef.current = false;
  }

  function moveRight() {
    rightHeldRef.current = true;
    leftHeldRef.current = false;
  }

  function stopLeft() {
    leftHeldRef.current = false;
  }

  function stopRight() {
    rightHeldRef.current = false;
  }

  useEffect(() => {
    if (gamePhase !== "playing" && gamePhase !== "wave_complete") return;

    function onKeyDown(e: KeyboardEvent) {
      keysRef.current.add(e.key);
      if (e.key === " ") {
        e.preventDefault();
        shoot();
      }
    }

    function onKeyUp(e: KeyboardEvent) {
      keysRef.current.delete(e.key);
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    let lastMove = 0;
    const moveInterval = setInterval(() => {
      const s = stateRef.current;
      if (!s || s.phase !== "playing" && s.phase !== "wave_complete") return;
      if (leftHeldRef.current || keysRef.current.has("ArrowLeft")) {
        s.playerX = Math.max(24, s.playerX - 5);
      }
      if (rightHeldRef.current || keysRef.current.has("ArrowRight")) {
        s.playerX = Math.min(CANVAS_W - 24, s.playerX + 5);
      }
      lastMove++;
    }, 16);

    animRef.current = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      clearInterval(moveInterval);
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

    if (s.phase === "game_over" || s.phase === "won") {
      return;
    }

    if (s.phase === "wave_complete") {
      s.waveTimer--;
      if (s.waveTimer <= 0) {
        if (s.wave < 3) {
          s.wave++;
          s.enemies = initWave(s.wave);
          bossVxRef.current = 1.0;
          s.phase = "playing";
        } else {
          s.phase = "won";
          setGamePhase("won");
          setFinalScore(s.score);
          return;
        }
      }
      drawScene(ctx, s);
      animRef.current = requestAnimationFrame(loop);
      return;
    }

    if (s.phase !== "playing") {
      animRef.current = requestAnimationFrame(loop);
      return;
    }

    if (leftHeldRef.current || keysRef.current.has("ArrowLeft")) {
      s.playerX = Math.max(24, s.playerX - 4);
    }
    if (rightHeldRef.current || keysRef.current.has("ArrowRight")) {
      s.playerX = Math.min(CANVAS_W - 24, s.playerX + 4);
    }

    s.bullets.forEach((b) => {
      if (b.active) b.y -= 10;
    });
    s.bullets = s.bullets.filter((b) => b.active && b.y > -20);

    s.stars.forEach((star) => {
      star.y += star.speed;
      if (star.y > CANVAS_H) {
        star.y = 0;
        star.x = Math.random() * CANVAS_W;
      }
    });

    s.explosions.forEach((ex) => ex.timer--);
    s.explosions = s.explosions.filter((ex) => ex.timer > 0);

    if (s.comboTimer > 0) {
      s.comboTimer--;
      if (s.comboTimer <= 0) {
        s.multiplier = 1;
      }
    }

    if (s.playerFlash > 0) s.playerFlash--;

    s.enemies.forEach((e) => {
      if (!e.alive) return;
      if (e.type === "regular") {
        e.y += 0.4;
      } else if (e.type === "tough") {
        e.y += 0.7;
      } else {
        e.x += bossVxRef.current;
        e.y += 0.3;
        if (e.x < 40 || e.x > CANVAS_W - 40) bossVxRef.current *= -1;
      }
    });

    const anyReachedBottom = s.enemies.some(
      (e) => e.alive && e.y > CANVAS_H - 80
    );
    if (anyReachedBottom) {
      s.lives--;
      s.playerFlash = 30;
      s.multiplier = 1;
      s.comboTimer = 0;
      s.enemies = s.enemies.filter((e) => !(e.alive && e.y > CANVAS_H - 80));
      if (s.lives <= 0) {
        s.phase = "game_over";
        setGamePhase("game_over");
        setFinalScore(s.score);
        return;
      }
    }

    s.bullets.forEach((b) => {
      if (!b.active) return;
      s.enemies.forEach((e) => {
        if (!e.alive) return;
        const hitRadius = e.type === "boss" ? 28 : 20;
        if (Math.abs(b.x - e.x) < hitRadius && Math.abs(b.y - e.y) < hitRadius) {
          b.active = false;
          e.hits++;
          s.explosions.push({ x: e.x, y: e.y, timer: 20 });
          if (e.hits >= e.maxHits) {
            e.alive = false;
            let pts = 10;
            if (e.type === "tough") pts = 25;
            if (e.type === "boss") pts = 100;
            s.multiplier = Math.min(3, s.multiplier + 1);
            s.comboTimer = 120;
            s.comboText =
              s.multiplier === 2 ? "x2 COMBO!" : s.multiplier === 3 ? "x3 MEGA!" : "";
            s.score += pts * s.multiplier;
          } else {
            s.multiplier = 1;
            s.comboTimer = 0;
          }
        }
      });
    });

    const anyAlive = s.enemies.some((e) => e.alive);
    if (!anyAlive) {
      s.phase = "wave_complete";
      s.waveTimer = 120;
    }

    drawScene(ctx, s);
    animRef.current = requestAnimationFrame(loop);
  }

  function drawScene(ctx: CanvasRenderingContext2D, s: GameState) {
    ctx.fillStyle = "#18181b";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.fillStyle = "rgba(255,255,255,0.4)";
    s.stars.forEach((star) => {
      ctx.beginPath();
      ctx.arc(star.x, star.y, 1, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.font = "14px system-ui";
    ctx.textAlign = "left";
    ctx.fillStyle = "#eab308";
    ctx.fillText(`💰 ${s.score}`, 10, 22);

    ctx.textAlign = "center";
    ctx.fillStyle = "#a1a1aa";
    ctx.fillText(`WAVE ${s.wave}/3`, CANVAS_W / 2, 22);

    ctx.textAlign = "right";
    ctx.fillStyle = "#fca5a5";
    ctx.fillText("❤️".repeat(s.lives), CANVAS_W - 10, 22);

    if (s.multiplier > 1 && s.comboTimer > 40) {
      ctx.textAlign = "center";
      ctx.font = "bold 16px system-ui";
      ctx.fillStyle = "#f97316";
      ctx.fillText(`x${s.multiplier} ${s.comboText}`, CANVAS_W / 2, 50);
    }

    if (s.phase === "wave_complete") {
      ctx.fillStyle = "rgba(0,0,0,0.7)";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.textAlign = "center";
      ctx.font = "bold 18px system-ui";
      ctx.fillStyle = "#ffffff";
      ctx.fillText(`WAVE ${s.wave} COMPLETE! 🎉`, CANVAS_W / 2, CANVAS_H / 2);
      return;
    }

    if (s.phase === "game_over") {
      ctx.fillStyle = "rgba(0,0,0,0.9)";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.textAlign = "center";
      ctx.font = "bold 24px system-ui";
      ctx.fillStyle = "#ef4444";
      ctx.fillText("💀 GAME OVER", CANVAS_W / 2, 120);
      ctx.font = "16px system-ui";
      ctx.fillStyle = "#eab308";
      ctx.fillText(`Score: ${s.score}`, CANVAS_W / 2, 160);
      ctx.font = "12px system-ui";
      ctx.fillStyle = "#71717a";
      ctx.fillText("Your bad habits survived...", CANVAS_W / 2, 190);
      return;
    }

    if (s.phase === "won") {
      ctx.fillStyle = "rgba(0,0,0,0.9)";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.textAlign = "center";
      ctx.font = "bold 22px system-ui";
      ctx.fillStyle = "#f97316";
      ctx.fillText("🏆 BUDGET DESTROYED!", CANVAS_W / 2, 120);
      ctx.font = "16px system-ui";
      ctx.fillStyle = "#22c55e";
      ctx.fillText(`You saved: $${s.score}`, CANVAS_W / 2, 160);
      ctx.font = "12px system-ui";
      ctx.fillStyle = "#a1a1aa";
      ctx.fillText("All 3 waves cleared!", CANVAS_W / 2, 190);
      return;
    }

    s.enemies.forEach((e) => {
      if (!e.alive) return;
      ctx.textAlign = "center";
      ctx.font = e.type === "boss" ? "28px serif" : "20px serif";
      ctx.fillText(e.emoji, e.x, e.y);
      if (e.type === "tough" || e.type === "boss") {
        const w = 24;
        const h = 3;
        const ratio = 1 - e.hits / e.maxHits;
        ctx.fillStyle = "#3f3f46";
        ctx.fillRect(e.x - w / 2, e.y - 22, w, h);
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(e.x - w / 2, e.y - 22, w * ratio, h);
      }
    });

    s.explosions.forEach((ex) => {
      if (ex.timer <= 0) return;
      ctx.font = "22px serif";
      ctx.textAlign = "center";
      ctx.fillText("💥", ex.x, ex.y);
    });

    s.bullets.forEach((b) => {
      if (!b.active) return;
      ctx.fillStyle = "#f97316";
      ctx.fillRect(b.x - 2, b.y - 12, 4, 12);
    });

    ctx.font = "28px serif";
    ctx.textAlign = "center";
    if (s.playerFlash > 0 && Math.floor(s.playerFlash / 5) % 2 === 0) {
      ctx.globalAlpha = 0.4;
    }
    ctx.fillText("🚀", s.playerX, CANVAS_H - 40);
    ctx.globalAlpha = 1;
  }

  function resetGame() {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    leftHeldRef.current = false;
    rightHeldRef.current = false;
    startGame();
  }

  if (gamePhase === "idle") {
    return (
      <div className="space-y-4">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-black text-white">🎯 Budget Blaster</h2>
          <p className="text-zinc-400 text-sm">
            Destroy your bad spending habits!
          </p>
        </div>
        <button
          type="button"
          onClick={startGame}
          className="w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white font-bold py-4 rounded-2xl min-h-[44px] cursor-pointer hover:from-orange-400 hover:to-pink-400 transition-colors"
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

  const showTerminal = gamePhase === "game_over" || gamePhase === "won";

  return (
    <div className="space-y-3">
      {!showTerminal && (
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="rounded-2xl border border-zinc-800 w-full block"
          style={{ imageRendering: "pixelated" }}
        />
      )}

      {showTerminal && (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-6 text-center space-y-3 min-h-[200px] flex flex-col justify-center">
          {gamePhase === "game_over" && (
            <>
              <p className="text-red-400 font-black text-xl">💀 GAME OVER</p>
              <p className="text-yellow-400 text-sm">Score: {finalScore}</p>
              <p className="text-zinc-500 text-xs">
                Your bad habits survived...
              </p>
            </>
          )}
          {gamePhase === "won" && (
            <>
              <p className="text-orange-400 font-black text-xl">
                🏆 BUDGET DESTROYED!
              </p>
              <p className="text-green-400 text-sm">
                You saved: ${finalScore}
              </p>
              <p className="text-zinc-400 text-xs">All 3 waves cleared!</p>
            </>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={resetGame}
              className="flex-1 bg-zinc-800 border border-zinc-700 text-white text-sm py-3 rounded-xl hover:bg-zinc-700 transition-colors min-h-[44px] cursor-pointer"
            >
              🔄 Play Again
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-zinc-800 border border-zinc-700 text-zinc-300 text-sm py-3 rounded-xl hover:bg-zinc-700 hover:text-white transition-colors min-h-[44px] cursor-pointer"
            >
              ← Back
            </button>
          </div>
        </div>
      )}

      {!showTerminal && (
        <div className="grid grid-cols-3 gap-2 mt-3">
          <button
            type="button"
            onTouchStart={moveLeft}
            onTouchEnd={stopLeft}
            onMouseDown={moveLeft}
            onMouseUp={stopLeft}
            onMouseLeave={stopLeft}
            className="bg-zinc-800 border border-zinc-700 py-4 rounded-xl text-2xl hover:bg-zinc-700 active:bg-zinc-600 active:scale-90 min-h-[44px] cursor-pointer transition-all"
          >
            ◀
          </button>
          <button
            type="button"
            onTouchStart={shoot}
            onClick={shoot}
            className="bg-gradient-to-b from-red-500 to-red-700 border border-red-400 text-white font-black text-lg py-4 rounded-xl hover:from-red-400 active:scale-90 min-h-[44px] cursor-pointer transition-all"
          >
            🔥 FIRE
          </button>
          <button
            type="button"
            onTouchStart={moveRight}
            onTouchEnd={stopRight}
            onMouseDown={moveRight}
            onMouseUp={stopRight}
            onMouseLeave={stopRight}
            className="bg-zinc-800 border border-zinc-700 py-4 rounded-xl text-2xl hover:bg-zinc-700 active:bg-zinc-600 active:scale-90 min-h-[44px] cursor-pointer transition-all"
          >
            ▶
          </button>
        </div>
      )}

      {showTerminal && (
        <button
          type="button"
          onClick={onClose}
          className="w-full text-zinc-500 text-sm py-2 hover:text-white min-h-[44px] cursor-pointer"
        >
          ← Back
        </button>
      )}
    </div>
  );
}
