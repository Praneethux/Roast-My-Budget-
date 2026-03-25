"use client";
import { useState, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase";
import { Transaction, RoastInput } from "@/lib/types";
import { formatAmount } from "@/lib/currencies";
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
import type { User } from "@supabase/supabase-js";

const TABS = [
  { key: "roast",   emoji: "🔥", label: "Roast" },
  { key: "stats",   emoji: "🏆", label: "Progress" },
  { key: "savings", emoji: "💰", label: "Savings" },
  { key: "games",   emoji: "🎮", label: "Games" },
] as const;
type Tab = (typeof TABS)[number]["key"];

const MOOD_COLORS: Record<string, string> = {
  happy:       "bg-green-900/40 text-green-400",
  celebratory: "bg-yellow-900/40 text-yellow-400",
  bored:       "bg-zinc-700/60 text-zinc-400",
  sad:         "bg-blue-900/40 text-blue-400",
  stressed:    "bg-red-900/40 text-red-400",
  anxious:     "bg-purple-900/40 text-purple-400",
};

const CATEGORY_ICONS: Record<string, string> = {
  Food: "🍕", Coffee: "☕", Shopping: "🛍️", Entertainment: "🎬",
  Transport: "🚗", Subscriptions: "📱", Health: "💊", Other: "📌",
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

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [currency, setCurrency] = useState("USD");
  const [roast, setRoast] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [roastCount, setRoastCount] = useState(0);
  const [activeTab, setActiveTab] = useState<Tab>("roast");
  const [prevTab, setPrevTab] = useState<Tab>("roast");
  const [showShare, setShowShare] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<Event | null>(null);
  const [splashDone, setSplashDone] = useState(false);
  const [splashFading, setSplashFading] = useState(false);
  const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});
  const supabase = createClient();

  // Splash screen: fade after 1.2s, unmount at 1.6s
  useEffect(() => {
    const t1 = setTimeout(() => setSplashFading(true), 1200);
    const t2 = setTimeout(() => setSplashDone(true), 1650);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); setInstallPrompt(e); });
    const saved = localStorage.getItem("currency");
    if (saved) setCurrency(saved);
  }, []);

  function handleCurrencyChange(code: string) {
    setCurrency(code);
    localStorage.setItem("currency", code);
  }

  function switchTab(key: Tab) {
    if (key === activeTab) return;
    setPrevTab(activeTab);
    setActiveTab(key);
    // Trigger bounce animation on icon
    const el = tabRefs.current[key];
    if (el) {
      el.classList.remove("tab-bounce");
      void el.offsetWidth; // reflow to restart
      el.classList.add("tab-bounce");
    }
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
      setRoastCount(prev => prev + 1);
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

  // ── Splash Screen ───────────────────────────────────────────────────────────
  return (
    <>
      {!splashDone && (
        <div
          className="fixed inset-0 z-[9999] bg-[#0a0a0a] flex flex-col items-center justify-center gap-5 transition-opacity duration-500"
          style={{ opacity: splashFading ? 0 : 1, pointerEvents: splashFading ? "none" : "auto" }}
        >
          <div className="splash-logo flex flex-col items-center gap-3">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-orange-500 to-pink-600 flex items-center justify-center shadow-2xl shadow-orange-500/40">
              <span className="text-4xl">🔥</span>
            </div>
            <div className="text-center">
              <h1 className="text-2xl font-black bg-gradient-to-r from-orange-400 to-pink-500 bg-clip-text text-transparent">
                Roast My Budget
              </h1>
              <p className="text-zinc-600 text-xs mt-1">AI-powered financial roasting</p>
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

      {/* ── Auth Screen ─────────────────────────────────────────────────────── */}
      {!user ? (
        <main className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center px-4">
          <div className="w-full max-w-sm space-y-6 animate-scale-in">
            <div className="text-center space-y-3">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-orange-500 to-pink-600 flex items-center justify-center shadow-2xl shadow-orange-500/30 mx-auto">
                <span className="text-4xl">🔥</span>
              </div>
              <div>
                <h1 className="text-3xl font-black bg-gradient-to-r from-orange-400 to-pink-500 bg-clip-text text-transparent">
                  Roast My Budget
                </h1>
                <p className="text-zinc-500 text-sm mt-1">AI-powered financial roasting. Save money. Laugh.</p>
              </div>
            </div>
            <div className="bg-[#141414] border border-white/[0.06] rounded-2xl p-6 space-y-4 shadow-xl shadow-black/50">
              <h2 className="font-bold text-white text-base">
                {authMode === "login" ? "Welcome back 👋" : "Join the roast 🔥"}
              </h2>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="Email" required autoComplete="email" inputMode="email"
                className="w-full bg-[#1c1c1c] border border-white/[0.08] hover:border-white/[0.14] text-white rounded-xl px-4 py-3 text-sm outline-none transition-all duration-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 min-h-[48px]" />
              <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                placeholder="Password" required
                autoComplete={authMode === "login" ? "current-password" : "new-password"}
                className="w-full bg-[#1c1c1c] border border-white/[0.08] hover:border-white/[0.14] text-white rounded-xl px-4 py-3 text-sm outline-none transition-all duration-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 min-h-[48px]" />
              {authError && (
                <p className="text-red-400 text-xs bg-red-950/40 border border-red-800/50 rounded-xl px-3 py-2.5">
                  ⚠️ {authError}
                </p>
              )}
              <button type="button" onClick={handleAuth}
                disabled={authLoading}
                className={`w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white font-bold py-3.5 rounded-xl min-h-[52px] text-base transition-all duration-200 flex items-center justify-center gap-2 ${
                  authLoading ? "opacity-50 cursor-not-allowed" : "hover:from-orange-600 hover:to-pink-600 hover:scale-[1.02] hover:shadow-lg hover:shadow-orange-500/30 active:scale-[0.98] cursor-pointer"
                }`}>
                {authLoading ? (
                  <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg> Signing in...</>
                ) : authMode === "login" ? "Sign In" : "Create Account"}
              </button>
              <p className="text-zinc-700 text-xs text-center">Free forever · No credit card needed</p>
              <button type="button" onClick={() => setAuthMode(authMode === "login" ? "signup" : "login")}
                className="w-full text-zinc-400 text-sm hover:text-white py-2 rounded-xl hover:bg-white/[0.04] transition-all duration-200 active:scale-95 cursor-pointer">
                {authMode === "login" ? "No account? Sign up free →" : "Already have an account? Sign in"}
              </button>
            </div>
          </div>
        </main>
      ) : (
        /* ── Main App ─────────────────────────────────────────────────────────── */
        <main className="min-h-screen bg-[#0a0a0a] text-white pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))]">
          <div className="max-w-2xl mx-auto px-4 pt-5 pb-4 space-y-5">

            {/* Header */}
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-black bg-gradient-to-r from-orange-400 to-pink-500 bg-clip-text text-transparent animate-fade-in">
                🔥 Roast My Budget
              </h1>
              <div className="flex items-center gap-2">
                {installPrompt && (
                  <button
                    onClick={() => (installPrompt as unknown as { prompt: () => void }).prompt()}
                    className="text-xs bg-orange-500/15 border border-orange-500/30 text-orange-400 px-3 py-1.5 rounded-xl hover:bg-orange-500/25 hover:scale-105 transition-all duration-200 cursor-pointer min-h-[36px] flex items-center">
                    📱 Install
                  </button>
                )}
                <NotificationBell userId={user.id} />
                <button onClick={handleSignOut}
                  className="px-3 py-1.5 text-xs bg-white/[0.06] border border-white/[0.06] rounded-xl text-zinc-400 transition-all duration-200 hover:bg-red-900/30 hover:border-red-800/50 hover:text-red-300 hover:scale-105 active:scale-95 cursor-pointer min-h-[36px]">
                  Sign out
                </button>
              </div>
            </div>

            {/* ── Roast Tab ─────────────────────────────────────────────────── */}
            {activeTab === "roast" && (
              <div className="space-y-4 animate-fade-in">
                {/* Currency bar */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-zinc-600">Currency:</span>
                  <CurrencySelector value={currency} onChange={handleCurrencyChange} />
                </div>

                <TransactionForm
                  onAdd={t => { setTransactions(prev => [t, ...prev]); setRoast(""); setShowShare(false); }}
                  currency={currency}
                />

                {/* Transaction list */}
                {transactions.length > 0 && (
                  <div className="bg-[#141414] border border-white/[0.06] rounded-2xl p-5 space-y-3 shadow-lg shadow-black/30">
                    <div className="flex justify-between items-center">
                      <h2 className="font-bold text-white text-sm">💸 This Session</h2>
                      <div className="text-right">
                        <span className="text-orange-400 font-bold text-sm">{formatAmount(total, currency)}</span>
                        <span className="text-zinc-600 text-xs ml-1">total</span>
                      </div>
                    </div>
                    <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                      {transactions.map(t => (
                        <div key={t.id}
                          className="flex items-center gap-2.5 bg-[#1c1c1c] border border-white/[0.04] rounded-xl px-3 py-2.5 transition-all duration-150 hover:border-white/[0.08] group">
                          <span className="text-base shrink-0">{CATEGORY_ICONS[t.category] ?? "📌"}</span>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-medium text-zinc-200">{t.category}</span>
                              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${MOOD_COLORS[t.mood] ?? "bg-zinc-700 text-zinc-400"}`}>
                                {t.mood}
                              </span>
                            </div>
                            {t.note && <p className="text-xs text-zinc-600 truncate mt-0.5">{t.note}</p>}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-white font-semibold text-sm">{formatAmount(t.amount, currency)}</span>
                            <button
                              onClick={() => setTransactions(prev => prev.filter(x => x.id !== t.id))}
                              className="text-zinc-700 text-xs w-7 h-7 flex items-center justify-center rounded-lg transition-all hover:text-red-400 hover:bg-red-900/30 opacity-0 group-hover:opacity-100 cursor-pointer">
                              ✕
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Empty state */}
                {transactions.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-14 space-y-3 animate-fade-in">
                    <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-orange-500/10 to-pink-500/10 border border-orange-500/15 flex items-center justify-center">
                      <span className="text-4xl">💸</span>
                    </div>
                    <p className="text-zinc-200 font-bold text-base">Your wallet is suspiciously clean</p>
                    <p className="text-zinc-600 text-sm text-center max-w-[220px] leading-relaxed">
                      Add an expense above and let the AI roast your financial decisions
                    </p>
                    <div className="flex gap-2 flex-wrap justify-center mt-1">
                      {["☕ Coffee", "🍕 Food", "🛍️ Shopping"].map(hint => (
                        <span key={hint} className="text-xs bg-white/[0.04] border border-white/[0.06] text-zinc-500 px-3 py-1 rounded-full">
                          {hint}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {transactions.length > 0 && (
                  <>
                    <AICoach transactions={transactions} userId={user.id} />
                    <SpendingChart transactions={transactions} currency={currency} />
                  </>
                )}

                {/* Roast button */}
                {transactions.length > 0 && (
                  <button
                    onClick={getRoast}
                    disabled={loading}
                    className={`w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white font-black text-lg py-4 rounded-2xl shadow-lg shadow-orange-500/20 min-h-[60px] transition-all duration-200 flex items-center justify-center gap-2 ${
                      loading
                        ? "cursor-not-allowed opacity-70"
                        : "cursor-pointer hover:from-orange-600 hover:to-pink-600 hover:scale-[1.02] hover:shadow-xl hover:shadow-orange-500/40 active:scale-[0.98] animate-pulse-glow"
                    }`}>
                    {loading ? (
                      <><svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg> Roasting...</>
                    ) : "🔥 Roast Me"}
                  </button>
                )}

                {error && (
                  <div className="bg-red-950/40 border border-red-800/50 text-red-300 rounded-xl p-4 text-sm">
                    ⚠️ {error}
                  </div>
                )}

                <RoastDisplay roast={roast} loading={loading} />

                {showShare && roast && (
                  <div className="space-y-2 animate-slide-up">
                    <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider">📤 Share Your Roast</h3>
                    <ShareCard roast={roast} totalSpend={formatAmount(total, currency)} topCategory={topCategory} />
                  </div>
                )}
              </div>
            )}

            {activeTab === "stats" && (
              <div className="animate-fade-in">
                <StatsTab userId={user.id} transactions={transactions} roastCount={roastCount} />
              </div>
            )}

            {activeTab === "savings" && (
              <div className="space-y-4 animate-fade-in">
                <SavingsChallenge userId={user.id} />
                <FriendChallenge userId={user.id} />
              </div>
            )}

            {activeTab === "games" && (
              <div className="animate-fade-in">
                <GamesHub userId={user.id} />
              </div>
            )}
          </div>

          {/* ── Bottom Tab Bar ─────────────────────────────────────────────── */}
          <div className="fixed bottom-0 left-0 right-0 z-50">
            <div className="bg-[#0a0a0a]/95 backdrop-blur-xl border-t border-white/[0.06] px-2 py-2 safe-area-pb">
              <div className="max-w-2xl mx-auto flex gap-1">
                {TABS.map(tab => {
                  const isActive = activeTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      ref={el => { tabRefs.current[tab.key] = el; }}
                      onClick={() => switchTab(tab.key)}
                      className={`relative flex-1 flex flex-col items-center gap-0.5 py-2 rounded-xl min-h-[56px] transition-all duration-200 cursor-pointer active:scale-95 ${
                        isActive ? "text-orange-400" : "text-zinc-600 hover:text-zinc-400"
                      }`}
                    >
                      {/* Pill background for active tab */}
                      {isActive && (
                        <span className="absolute inset-0 bg-orange-500/10 border border-orange-500/20 rounded-xl transition-all duration-300" />
                      )}
                      <span className={`text-xl relative z-10 transition-transform duration-200 ${isActive ? "scale-110" : "scale-100"}`}>
                        {tab.emoji}
                      </span>
                      <span className={`text-[11px] font-semibold tracking-wide relative z-10 ${isActive ? "text-orange-400" : "text-zinc-600"}`}>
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
    </>
  );
}
