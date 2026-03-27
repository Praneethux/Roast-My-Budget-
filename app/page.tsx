"use client";
import { useState, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase";
import { Transaction, RoastInput } from "@/lib/types";
import TransactionForm from "@/components/TransactionForm";
import RoastDisplay from "@/components/RoastDisplay";
import NotificationBell from "@/components/NotificationBell";
import StatsTab from "@/components/StatsTab";
import SavingsChallenge from "@/components/SavingsChallenge";
import CurrencySelector from "@/components/CurrencySelector";
import ShareCard from "@/components/ShareCard";
import GamesHub from "@/components/GamesHub";
import AICoach from "@/components/AICoach";
import SpendingChart from "@/components/SpendingChart";
import FriendChallenge from "@/components/FriendChallenge";
import NotificationPrompt from "@/components/NotificationPrompt";
import { CurrencyProvider, useCurrency } from "@/context/CurrencyContext";
import type { User } from "@supabase/supabase-js";

/* ── SVG icon set (Heroicons-style 24px) ─────────────────────────────────── */
/* Rule from ui-ux-pro-max: "no-emoji-icons — use SVG icons, not emojis"     */

function IconFlame({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2C12 2 7 7.5 7 12a5 5 0 0010 0c0-2-1-4-2-5 0 0 .5 3-1 4-1-2-2-3.5-2-5z"/>
      <path d="M12 12c0 1.1-.9 2-2 2s-2-.9-2-2c0-1.5 1-3 2-4 .7 1.2 2 2.5 2 4z" fill="currentColor" stroke="none"/>
    </svg>
  );
}

function IconBarChart({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="12" width="4" height="9" rx="1"/>
      <rect x="10" y="7" width="4" height="14" rx="1"/>
      <rect x="17" y="3" width="4" height="18" rx="1"/>
    </svg>
  );
}

function IconWallet({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 7a2 2 0 012-2h16a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V7z"/>
      <path d="M2 10h20"/>
      <circle cx="17" cy="15" r="1.5" fill="currentColor" stroke="none"/>
    </svg>
  );
}

function IconGamepad({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="8" width="20" height="10" rx="5"/>
      <path d="M7 12h4M9 10v4"/>
      <circle cx="16" cy="12" r="1" fill="currentColor" stroke="none"/>
      <circle cx="14" cy="14" r="1" fill="currentColor" stroke="none"/>
    </svg>
  );
}

function IconSignOut({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/>
      <polyline points="16 17 21 12 16 7"/>
      <line x1="21" y1="12" x2="9" y2="12"/>
    </svg>
  );
}

function IconDownload({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2v13m0 0l-4-4m4 4l4-4"/>
      <path d="M3 18v2a1 1 0 001 1h16a1 1 0 001-1v-2"/>
    </svg>
  );
}

function IconAlertTriangle({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
      <line x1="12" y1="9" x2="12" y2="13"/>
      <line x1="12" y1="17" x2="12.01" y2="17"/>
    </svg>
  );
}

function IconGear({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3"/>
      <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/>
    </svg>
  );
}

/* ── Settings sheet (currency picker) ────────────────────────────────── */
function SettingsSheet({ onClose }: { onClose: () => void }) {
  const { currency, setCurrency } = useCurrency();
  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-[200] bg-black/60"
        style={{ backdropFilter: "blur(4px)" }}
        onClick={onClose}
        aria-hidden
      />
      {/* Sheet */}
      <div
        className="fixed bottom-0 left-0 right-0 z-[201] rounded-t-3xl px-5 pt-5 pb-10 space-y-5 animate-slide-up"
        style={{ background: "var(--color-surface)", border: "1px solid var(--color-border-mid)", boxShadow: "var(--shadow-raised)" }}
      >
        {/* Handle */}
        <div className="mx-auto w-10 h-1 rounded-full" style={{ background: "var(--color-surface-3)" }} />

        <div className="flex items-center justify-between">
          <h2 className="font-black text-white text-base">Settings</h2>
          <button
            onClick={onClose}
            aria-label="Close settings"
            className="w-8 h-8 flex items-center justify-center rounded-xl text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
            style={{ background: "var(--color-surface-2)" }}>
            <svg className="w-4 h-4" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth={1.5}>
              <path d="M1 1l10 10M11 1L1 11"/>
            </svg>
          </button>
        </div>

        {/* Currency */}
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: "var(--color-text-3)" }}>
            Currency
          </p>
          <CurrencySelector
            value={currency}
            onChange={setCurrency}
          />
          <p className="text-xs" style={{ color: "var(--color-text-3)" }}>
            Used across all tabs — amounts, charts, and savings goals.
          </p>
        </div>
      </div>
    </>
  );
}

/* ── Tab definition ──────────────────────────────────────────────────────── */
const TABS = [
  { key: "roast",   Icon: IconFlame,    label: "Roast"    },
  { key: "stats",   Icon: IconBarChart, label: "Progress" },
  { key: "savings", Icon: IconWallet,   label: "Savings"  },
  { key: "games",   Icon: IconGamepad,  label: "Games"    },
] as const;
type Tab = (typeof TABS)[number]["key"];

/* ── Mood chip colors ────────────────────────────────────────────────────── */
const MOOD_COLORS: Record<string, string> = {
  happy:       "bg-emerald-950/50 text-emerald-400 border border-emerald-800/40",
  celebratory: "bg-yellow-950/50  text-yellow-400  border border-yellow-800/40",
  bored:       "bg-slate-800/60   text-slate-400   border border-slate-700/40",
  sad:         "bg-blue-950/50    text-blue-400    border border-blue-800/40",
  stressed:    "bg-red-950/50     text-red-400     border border-red-800/40",
  anxious:     "bg-purple-950/50  text-purple-400  border border-purple-800/40",
};

/* ── Category icons (data content — emoji OK per skill rules) ───────────── */
const CATEGORY_ICONS: Record<string, string> = {
  Food: "🍕", Coffee: "☕", Shopping: "🛍️", Entertainment: "🎬",
  Transport: "🚗", Subscriptions: "📱", Health: "💊", Other: "📌",
};

const CATEGORY_COLORS: Record<string, string> = {
  Food: "#f97316", Coffee: "#a16207", Shopping: "#ec4899",
  Entertainment: "#8b5cf6", Transport: "#0ea5e9",
  Subscriptions: "#06b6d4", Health: "#22c55e", Other: "#64748b",
};

function buildRoastInput(transactions: Transaction[], currency: string): RoastInput {
  const total = transactions.reduce((s, t) => s + t.amount, 0);
  const categoryMap: Record<string, number> = {};
  transactions.forEach(t => { categoryMap[t.category] = (categoryMap[t.category] || 0) + t.amount; });
  const top_categories = Object.entries(categoryMap)
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount).slice(0, 4);
  const moodMap: Record<string, number> = {};
  transactions.forEach(t => { moodMap[t.mood] = (moodMap[t.mood] || 0) + t.amount; });
  return {
    total_spend: Math.round(total * 100) / 100,
    top_categories,
    mood_spending: Object.entries(moodMap).map(([mood, amount]) => ({ mood, amount })),
    biggest_waste_category: top_categories[0]?.name || "Unknown",
    weekly_trend: "up",
    notes_summary: transactions.filter(t => t.note).map(t => t.note).join("; ") || "No notes",
    tone_mode: "MOTIVATIONAL",
    currency,
  };
}

function HomeInner() {
  const { currency, formatAmount } = useCurrency();
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [roast, setRoast] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [roastCount, setRoastCount] = useState(0);
  const [showNotifPrompt, setShowNotifPrompt] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("roast");
  const [prevTab, setPrevTab] = useState<Tab>("roast");
  const [showShare, setShowShare] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<Event | null>(null);
  const [splashDone, setSplashDone] = useState(false);
  const [splashFading, setSplashFading] = useState(false);
  const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});
  const supabase = createClient();

  useEffect(() => {
    const t1 = setTimeout(() => setSplashFading(true), 1200);
    const t2 = setTimeout(() => setSplashDone(true), 1650);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); setInstallPrompt(e); });
  }, []);

  function switchTab(key: Tab) {
    if (key === activeTab) return;
    setPrevTab(activeTab);
    setActiveTab(key);
    const el = tabRefs.current[key];
    if (el) { el.classList.remove("tab-bounce"); void el.offsetWidth; el.classList.add("tab-bounce"); }
  }

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setAuthLoading(true); setAuthError("");
    const { error: authErr } = authMode === "login"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password });
    if (authErr) setAuthError(authErr.message);
    setAuthLoading(false);
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    setUser(null); setTransactions([]); setRoast(""); setShowShare(false);
  }

  async function getRoast() {
    if (transactions.length === 0) return;
    setLoading(true); setError(""); setRoast(""); setShowShare(false);
    try {
      const res = await fetch("/api/roast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildRoastInput(transactions, currency)),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setRoast(data.roast);
      setRoastCount(prev => {
        const next = prev + 1;
        // Show notification prompt after first roast (if not already subscribed / dismissed)
        if (next === 1 && "Notification" in window && Notification.permission === "default") {
          setShowNotifPrompt(true);
        }
        return next;
      });
      setShowShare(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally { setLoading(false); }
  }

  const total = transactions.reduce((s, t) => s + t.amount, 0);
  const topCategory = (() => {
    const m: Record<string, number> = {};
    transactions.forEach(t => { m[t.category] = (m[t.category] || 0) + t.amount; });
    return Object.entries(m).sort((a, b) => b[1] - a[1])[0]?.[0] || "misc";
  })();

  return (
    <>
      {/* ── Splash Screen ─────────────────────────────────────────────────── */}
      {!splashDone && (
        <div
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center gap-5 transition-opacity duration-500"
          style={{ opacity: splashFading ? 0 : 1, pointerEvents: splashFading ? "none" : "auto", background: "var(--color-bg)" }}
        >
          <div className="splash-logo flex flex-col items-center gap-4">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-orange-500 to-pink-600 flex items-center justify-center shadow-2xl shadow-orange-500/40">
              <IconFlame className="w-9 h-9 text-white" />
            </div>
            <div className="text-center">
              <h1 className="text-2xl font-black bg-gradient-to-r from-orange-400 to-pink-500 bg-clip-text text-transparent">
                Roast My Budget
              </h1>
              <p className="text-[#475569] text-xs mt-1 tracking-wide">AI-powered financial roasting</p>
            </div>
          </div>
          <div className="splash-dots flex gap-1.5">
            {[0, 1, 2].map(i => (
              <div key={i} className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-bounce"
                style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </div>
        </div>
      )}

      {/* ── Auth Screen ───────────────────────────────────────────────────── */}
      {!user ? (
        <main className="min-h-screen text-white flex items-center justify-center px-4" style={{ background: "var(--color-bg)" }}>
          <div className="w-full max-w-sm space-y-6 animate-scale-in">
            {/* Logo */}
            <div className="text-center space-y-3">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-orange-500 to-pink-600 flex items-center justify-center shadow-2xl shadow-orange-500/30 mx-auto">
                <IconFlame className="w-9 h-9 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-black bg-gradient-to-r from-orange-400 to-pink-500 bg-clip-text text-transparent">
                  Roast My Budget
                </h1>
                <p className="text-[#475569] text-sm mt-1">AI-powered financial roasting. Save money. Laugh.</p>
              </div>
            </div>

            {/* Auth card — fintech surface */}
            <div className="rounded-2xl p-6 space-y-4" style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", boxShadow: "var(--shadow-raised)" }}>
              <h2 className="font-bold text-white text-base">
                {authMode === "login" ? "Welcome back" : "Create your account"}
              </h2>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="Email address" required autoComplete="email" inputMode="email"
                className="w-full rounded-xl px-4 py-3 text-sm outline-none transition-all duration-200 min-h-[48px] text-white placeholder:text-[#475569]"
                style={{ background: "var(--color-surface-2)", border: "1px solid var(--color-border-mid)" }}
                onFocus={e => (e.target.style.borderColor = "var(--color-accent)")}
                onBlur={e => (e.target.style.borderColor = "var(--color-border-mid)")} />
              <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                placeholder="Password" required
                autoComplete={authMode === "login" ? "current-password" : "new-password"}
                className="w-full rounded-xl px-4 py-3 text-sm outline-none transition-all duration-200 min-h-[48px] text-white placeholder:text-[#475569]"
                style={{ background: "var(--color-surface-2)", border: "1px solid var(--color-border-mid)" }}
                onFocus={e => (e.target.style.borderColor = "var(--color-accent)")}
                onBlur={e => (e.target.style.borderColor = "var(--color-border-mid)")} />

              {authError && (
                <div className="flex items-start gap-2.5 rounded-xl px-3 py-2.5 text-red-400 text-xs"
                  style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)" }}>
                  <IconAlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              <button type="button" onClick={handleAuth} disabled={authLoading}
                className={`w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white font-bold py-3.5 rounded-xl min-h-[52px] text-base transition-all duration-200 flex items-center justify-center gap-2 ${
                  authLoading ? "opacity-50 cursor-not-allowed" : "hover:from-orange-600 hover:to-pink-600 hover:scale-[1.02] hover:shadow-lg hover:shadow-orange-500/30 active:scale-[0.98] cursor-pointer"
                }`}>
                {authLoading ? (
                  <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg> Signing in...</>
                ) : authMode === "login" ? "Sign In" : "Create Account"}
              </button>
              <p className="text-[#334155] text-xs text-center">Free forever · No credit card needed</p>
              <button type="button" onClick={() => setAuthMode(authMode === "login" ? "signup" : "login")}
                className="w-full text-[#94A3B8] text-sm hover:text-white py-2 rounded-xl hover:bg-white/[0.04] transition-all duration-200 active:scale-95 cursor-pointer">
                {authMode === "login" ? "No account? Sign up free →" : "Already have an account? Sign in"}
              </button>
            </div>
          </div>
        </main>

      ) : (
        /* ── Main App ───────────────────────────────────────────────────────── */
        <main className="min-h-screen text-white pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))]"
          style={{ background: "var(--color-bg)" }}>
          <div className="max-w-2xl mx-auto px-4 pt-5 pb-4 space-y-5">

            {/* ── Header ──────────────────────────────────────────────────── */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-orange-500 to-pink-600 flex items-center justify-center shadow-lg shadow-orange-500/25">
                  <IconFlame className="w-4 h-4 text-white" />
                </div>
                <h1 className="text-base font-black bg-gradient-to-r from-orange-400 to-pink-500 bg-clip-text text-transparent animate-fade-in">
                  Roast My Budget
                </h1>
              </div>
              <div className="flex items-center gap-2">
                {installPrompt && (
                  <button
                    onClick={() => (installPrompt as unknown as { prompt: () => void }).prompt()}
                    className="flex items-center gap-1.5 text-xs border text-orange-400 px-2.5 py-1.5 rounded-xl transition-all duration-200 cursor-pointer min-h-[36px]"
                    style={{ background: "rgba(249,115,22,0.08)", borderColor: "rgba(249,115,22,0.25)" }}>
                    <IconDownload className="w-3.5 h-3.5" />
                    Install
                  </button>
                )}
                <NotificationBell userId={user.id} />
                <button
                  onClick={() => setShowSettings(true)}
                  aria-label="Settings"
                  className="flex items-center justify-center w-9 h-9 rounded-xl text-[#94A3B8] transition-all duration-200 hover:text-white hover:scale-105 active:scale-95 cursor-pointer"
                  style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)" }}>
                  <IconGear className="w-4 h-4" />
                </button>
                <button onClick={handleSignOut}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-xl text-[#94A3B8] transition-all duration-200 hover:text-red-300 hover:scale-105 active:scale-95 cursor-pointer min-h-[36px]"
                  style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)" }}>
                  <IconSignOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              </div>
            </div>

            {/* ── Roast Tab ───────────────────────────────────────────────── */}
            {activeTab === "roast" && (
              <div className="space-y-4 animate-fade-in">
                <TransactionForm
                  onAdd={t => { setTransactions(prev => [t, ...prev]); setRoast(""); setShowShare(false); }}
                />

                {/* Transaction list */}
                {transactions.length > 0 && (
                  <div className="rounded-2xl p-5 space-y-3" style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", boxShadow: "var(--shadow-card)" }}>
                    <div className="flex justify-between items-center">
                      <h2 className="font-bold text-white text-sm tracking-tight">This Session</h2>
                      <div className="flex items-center gap-1.5">
                        <span className="num-tick font-bold text-sm" style={{ color: "var(--color-accent)" }}>
                          {formatAmount(total)}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full font-semibold" style={{ background: "rgba(239,68,68,0.1)", color: "var(--color-loss)", border: "1px solid rgba(239,68,68,0.2)" }}>
                          spent
                        </span>
                      </div>
                    </div>
                    <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                      {transactions.map(t => {
                        const catColor = CATEGORY_COLORS[t.category] ?? "#64748b";
                        return (
                          <div key={t.id}
                            className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition-all duration-150 group cursor-default"
                            style={{ background: "var(--color-surface-2)", border: "1px solid var(--color-border)" }}>
                            {/* Category color dot + icon */}
                            <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-sm"
                              style={{ background: `${catColor}18`, border: `1px solid ${catColor}30` }}>
                              {CATEGORY_ICONS[t.category] ?? "📌"}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs font-semibold text-[#F8FAFC]">{t.category}</span>
                                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${MOOD_COLORS[t.mood] ?? "bg-slate-800 text-slate-400"}`}>
                                  {t.mood}
                                </span>
                              </div>
                              {t.note && <p className="text-xs text-[#475569] truncate mt-0.5">{t.note}</p>}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-white font-semibold text-sm tabular-nums">{formatAmount(t.amount)}</span>
                              <button
                                onClick={() => setTransactions(prev => prev.filter(x => x.id !== t.id))}
                                aria-label="Remove transaction"
                                className="w-7 h-7 flex items-center justify-center rounded-lg transition-all hover:text-red-400 hover:bg-red-950/30 opacity-0 group-hover:opacity-100 cursor-pointer text-[#475569]"
                                style={{}}>
                                <svg className="w-3 h-3" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth={1.5}><path d="M1 1l10 10M11 1L1 11"/></svg>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Empty state */}
                {transactions.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-14 space-y-3 animate-fade-in">
                    <div className="w-20 h-20 rounded-3xl flex items-center justify-center"
                      style={{ background: "rgba(249,115,22,0.06)", border: "1px solid rgba(249,115,22,0.12)" }}>
                      <IconWallet className="w-9 h-9 text-orange-500/60" />
                    </div>
                    <p className="text-[#F8FAFC] font-bold text-base">Your wallet is suspiciously clean</p>
                    <p className="text-[#475569] text-sm text-center max-w-[220px] leading-relaxed">
                      Add an expense and let the AI roast your financial decisions
                    </p>
                    <div className="flex gap-2 flex-wrap justify-center mt-1">
                      {["☕ Coffee", "🍕 Food", "🛍️ Shopping"].map(hint => (
                        <span key={hint} className="text-xs px-3 py-1 rounded-full text-[#475569]"
                          style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)" }}>
                          {hint}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {transactions.length > 0 && (
                  <>
                    <AICoach transactions={transactions} userId={user.id} />
                    <SpendingChart transactions={transactions} />
                  </>
                )}

                {/* Roast CTA */}
                {transactions.length > 0 && (
                  <button
                    onClick={getRoast}
                    disabled={loading}
                    className={`w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white font-black text-lg py-4 rounded-2xl min-h-[60px] transition-all duration-200 flex items-center justify-center gap-2 ${
                      loading
                        ? "cursor-not-allowed opacity-70"
                        : "cursor-pointer hover:from-orange-600 hover:to-pink-600 hover:scale-[1.02] hover:shadow-xl active:scale-[0.98] animate-pulse-glow"
                    }`}
                    style={loading ? {} : { boxShadow: "0 4px 24px rgba(249,115,22,0.25)" }}>
                    {loading ? (
                      <><svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg> Roasting...</>
                    ) : (
                      <><IconFlame className="w-5 h-5" /> Roast Me</>
                    )}
                  </button>
                )}

                {error && (
                  <div className="flex items-start gap-2.5 rounded-xl p-4 text-sm text-red-300"
                    style={{ background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.2)" }}>
                    <IconAlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    {error}
                  </div>
                )}

                <RoastDisplay roast={roast} loading={loading} />

                {showShare && roast && (
                  <div className="space-y-2 animate-slide-up">
                    <h3 className="text-xs font-bold text-[#475569] uppercase tracking-wider">Share Your Roast</h3>
                    <ShareCard roast={roast} totalSpend={formatAmount(total)} topCategory={topCategory} />
                  </div>
                )}

                {showNotifPrompt && (
                  <div className="animate-slide-up">
                    <NotificationPrompt onDismiss={() => setShowNotifPrompt(false)} />
                  </div>
                )}
              </div>
            )}

            {/* ── Progress Tab ──────────────────────────────────────────── */}
            {activeTab === "stats" && (
              <div className="animate-fade-in">
                <StatsTab userId={user.id} transactions={transactions} roastCount={roastCount} />
              </div>
            )}

            {/* ── Savings Tab ───────────────────────────────────────────── */}
            {activeTab === "savings" && (
              <div className="space-y-4 animate-fade-in">
                <SavingsChallenge userId={user.id} />
                <FriendChallenge userId={user.id} />
              </div>
            )}

            {/* ── Games Tab ─────────────────────────────────────────────── */}
            {activeTab === "games" && (
              <div className="animate-fade-in">
                <GamesHub userId={user.id} />
              </div>
            )}
          </div>

          {/* ── Bottom Nav — Floating Pill Style ──────────────────────────── */}
          <div className="fixed bottom-0 left-0 right-0 z-50">
            <div className="px-3 py-2 safe-area-pb"
              style={{ background: "rgba(2,6,23,0.92)", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)", borderTop: "1px solid var(--color-border)" }}>
              <div className="max-w-2xl mx-auto flex gap-1">
                {TABS.map(tab => {
                  const isActive = activeTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      ref={el => { tabRefs.current[tab.key] = el; }}
                      onClick={() => switchTab(tab.key)}
                      aria-label={tab.label}
                      aria-current={isActive ? "page" : undefined}
                      className={`relative flex-1 flex flex-col items-center gap-1 py-2.5 rounded-2xl min-h-[56px] transition-all duration-200 cursor-pointer active:scale-95 ${
                        isActive ? "text-orange-400" : "text-[#475569] hover:text-[#94A3B8]"
                      }`}
                    >
                      {/* Active pill background */}
                      {isActive && (
                        <span className="absolute inset-0 rounded-2xl transition-all duration-300"
                          style={{ background: "rgba(249,115,22,0.08)", border: "1px solid rgba(249,115,22,0.18)" }} />
                      )}
                      <span className={`relative z-10 transition-transform duration-200 ${isActive ? "scale-110" : "scale-100"}`}>
                        <tab.Icon className="w-5 h-5" />
                      </span>
                      <span className={`text-[10px] font-semibold tracking-wide relative z-10 transition-colors duration-200 ${isActive ? "text-orange-400" : "text-[#475569]"}`}>
                        {tab.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </main>
      )}

      {/* ── Settings sheet (portal-like, always rendered at top level) ── */}
      {user && showSettings && (
        <SettingsSheet onClose={() => setShowSettings(false)} />
      )}
    </>
  );
}

/* ── Root export — wraps everything with CurrencyProvider ─────────────── */
export default function Home() {
  const [userId, setUserId] = useState<string | null>(null);
  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null));
    supabase.auth.onAuthStateChange((_e, session) =>
      setUserId(session?.user?.id ?? null)
    );
  }, []);

  return (
    <CurrencyProvider userId={userId}>
      <HomeInner />
    </CurrencyProvider>
  );
}
