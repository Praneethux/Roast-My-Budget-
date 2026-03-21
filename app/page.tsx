"use client";
import { useState, useEffect } from "react";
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
import GmailScanner from "@/components/GmailScanner";
import NotificationPermission from "@/components/NotificationPermission";
import AutoRoastBanner from "@/components/AutoRoastBanner";
import type { User } from "@supabase/supabase-js";

const TABS = [
  { key: "roast", emoji: "🔥", label: "Roast" },
  { key: "stats", emoji: "🏆", label: "Progress" },
  { key: "savings", emoji: "💰", label: "Savings" },
  { key: "games", emoji: "🎮", label: "Games" },
] as const;
type Tab = (typeof TABS)[number]["key"];

function buildRoastInput(transactions: Transaction[], currency: string): RoastInput {
  const total = transactions.reduce((s, t) => s + t.amount, 0);
  const categoryMap: Record<string, number> = {};
  transactions.forEach(t => { categoryMap[t.category] = (categoryMap[t.category] || 0) + t.amount; });
  const top_categories = Object.entries(categoryMap).map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount).slice(0, 4);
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
  const [showShare, setShowShare] = useState(false);
  const [autoRoast, setAutoRoast] = useState("");
  const [installPrompt, setInstallPrompt] = useState<Event | null>(null);
  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); setInstallPrompt(e); });
    const saved = localStorage.getItem("currency");
    if (saved) setCurrency(saved);
  }, []);

  function handleCurrencyChange(code: string) {
    setCurrency(code);
    localStorage.setItem("currency", code);
  }

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setAuthLoading(true); setAuthError("");
    const { error } = authMode === "login"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password });
    if (error) setAuthError(error.message);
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
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally { setLoading(false); }
  }

  const total = transactions.reduce((s, t) => s + t.amount, 0);
  const topCategory = (() => {
    const m: Record<string, number> = {};
    transactions.forEach(t => { m[t.category] = (m[t.category] || 0) + t.amount; });
    return Object.entries(m).sort((a, b) => b[1] - a[1])[0]?.[0] || "misc";
  })();

  if (!user) {
    return (
      <main className="min-h-screen bg-zinc-950 text-white flex items-center justify-center px-4">
        <div className="w-full max-w-sm space-y-6 animate-scale-in">
          <div className="text-center space-y-2 animate-fade-in">
            <div className="text-6xl">🔥</div>
            <h1 className="text-4xl font-black bg-gradient-to-r from-orange-400 to-pink-500 bg-clip-text text-transparent">Roast My Budget</h1>
            <p className="text-zinc-400 text-sm">AI-powered financial roasting. Save money. Play games.</p>
          </div>
          <form onSubmit={handleAuth} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-4">
            <h2 className="font-bold text-white">{authMode === "login" ? "Welcome back 👋" : "Join the roast 🔥"}</h2>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" required
              className="w-full bg-zinc-900 border border-zinc-700 text-white rounded-xl px-4 py-3 text-sm outline-none transition-[border-color,box-shadow] duration-200 ease-expo-out focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20" />
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" required
              className="w-full bg-zinc-900 border border-zinc-700 text-white rounded-xl px-4 py-3 text-sm outline-none transition-[border-color,box-shadow] duration-200 ease-expo-out focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20" />
            {authError && <p className="text-red-400 text-xs bg-red-950/50 rounded-lg px-3 py-2">{authError}</p>}
            <button
              type="submit"
              disabled={authLoading}
              className={`w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white font-bold py-3 rounded-xl min-h-[48px] transition-all duration-200 ease-expo-out ${
                authLoading
                  ? "opacity-50 cursor-not-allowed"
                  : "hover:from-orange-600 hover:to-pink-600 hover:scale-105 hover:shadow-lg hover:shadow-orange-500/30 active:scale-95 cursor-pointer"
              }`}
            >
              {authLoading ? "..." : authMode === "login" ? "Sign In" : "Create Account"}
            </button>
            <p className="text-zinc-600 text-xs text-center">
              Get roasted for free · No credit card
            </p>
            <button
              type="button"
              onClick={() => setAuthMode(authMode === "login" ? "signup" : "login")}
              className="w-full text-zinc-400 text-sm hover:text-white hover:bg-zinc-800/60 rounded-lg transition-all duration-200 ease-expo-out active:scale-95 cursor-pointer"
            >
              {authMode === "login" ? "No account? Sign up free" : "Have an account? Sign in"}
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-white pb-24">
      <div className="max-w-2xl mx-auto px-4 pt-6 pb-4 space-y-5">

        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-black bg-gradient-to-r from-orange-400 to-pink-500 bg-clip-text text-transparent animate-fade-in">
            🔥 Roast My Budget
          </h1>
          <div className="flex items-center gap-2">
            {installPrompt && (
              <button
                onClick={() => (installPrompt as unknown as { prompt: () => void }).prompt()}
                className="text-xs bg-orange-500/20 border border-orange-500/50 text-orange-400 px-3 py-1.5 rounded-lg hover:bg-orange-500/30 hover:border-orange-400 hover:scale-105 transition-all duration-200 ease-expo-out active:scale-95 cursor-pointer min-h-[44px] flex items-center justify-center"
              >
                📱 Install
              </button>
            )}
            <div className="rounded-full">
              <NotificationBell userId={user.id} />
            </div>
            <button
              onClick={handleSignOut}
              className="px-3 py-1.5 text-xs bg-zinc-800 rounded-xl text-zinc-300 transition-all duration-200 ease-expo-out hover:bg-red-900/60 hover:text-red-300 hover:scale-105 active:scale-95 cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
            >
              Sign out
            </button>
          </div>
        </div>

        {activeTab === "roast" && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-500">Currency:</span>
            <CurrencySelector value={currency} onChange={handleCurrencyChange} />
          </div>
        )}

        {activeTab === "roast" && (
          <div className="space-y-4">
            <TransactionForm onAdd={t => { setTransactions(prev => [t, ...prev]); setRoast(""); setShowShare(false); }} currency={currency} />
            {transactions.length > 0 && (
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-3">
                <div className="flex justify-between items-center">
                  <h2 className="font-bold text-white">💸 Transactions</h2>
                  <span className="text-orange-400 font-bold">{formatAmount(total, currency)} total</span>
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {transactions.map(t => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between bg-zinc-800 rounded-xl px-3 py-2.5 transition-all duration-150 ease-expo-out hover:bg-zinc-800/90 hover:translate-x-0.5"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xs bg-zinc-700 px-2 py-0.5 rounded-full text-zinc-300 shrink-0">{t.category}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${
                          t.mood === "happy" || t.mood === "celebratory" ? "bg-green-900/50 text-green-400" :
                          t.mood === "stressed" || t.mood === "anxious" ? "bg-red-900/50 text-red-400" :
                          t.mood === "sad" ? "bg-blue-900/50 text-blue-400" : "bg-zinc-700 text-zinc-400"
                        }`}>{t.mood}</span>
                        {t.note && <span className="text-xs text-zinc-500 truncate">{t.note}</span>}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-white font-semibold text-sm">{formatAmount(t.amount, currency)}</span>
                        <button
                          onClick={() => setTransactions(prev => prev.filter(x => x.id !== t.id))}
                          className="text-zinc-600 text-xs min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg transition-all duration-150 ease-expo-out hover:text-red-400 hover:bg-red-900/40 hover:scale-110 active:scale-90 cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {transactions.length === 0 && (
              <div className="flex flex-col items-center justify-center py-12 space-y-3 animate-fade-in">
                <div className="w-16 h-16 rounded-2xl bg-zinc-800 flex items-center justify-center text-3xl">
                  💸
                </div>
                <p className="text-zinc-300 font-semibold">No transactions yet</p>
                <p className="text-zinc-600 text-sm text-center max-w-[240px]">
                  Add your first expense above and get brutally roasted by AI
                </p>
              </div>
            )}
            {transactions.length > 0 && (
              <>
                <AICoach transactions={transactions} userId={user.id} />
                <SpendingChart transactions={transactions} currency={currency} />
              </>
            )}
            {transactions.length > 0 && (
              <button
                onClick={getRoast}
                disabled={loading}
                className={`w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white font-black text-lg py-4 rounded-2xl shadow-lg shadow-orange-500/20 min-h-[56px] transition-all duration-200 ease-expo-out ${
                  loading
                    ? "cursor-not-allowed opacity-70"
                    : "cursor-pointer hover:from-orange-600 hover:to-pink-600 hover:scale-105 hover:shadow-xl hover:shadow-orange-500/40 active:scale-95 animate-pulse-glow"
                }`}
              >
                {loading ? "🔥 Roasting..." : "🔥 Roast Me"}
              </button>
            )}
            {error && <div className="bg-red-950 border border-red-800 text-red-300 rounded-xl p-4 text-sm">⚠️ {error}</div>}
            <RoastDisplay roast={roast} loading={loading} />
            {showShare && roast && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider">📤 Share Your Roast</h3>
                <ShareCard roast={roast} totalSpend={formatAmount(total, currency)} topCategory={topCategory} />
              </div>
            )}
          </div>
        )}

        {activeTab === "stats" && (
          <StatsTab userId={user.id} transactions={transactions} roastCount={roastCount} />
        )}
        {activeTab === "savings" && (
          <>
            <SavingsChallenge userId={user.id} />
            <FriendChallenge userId={user.id} />
          </>
        )}
        {activeTab === "games" && <GamesHub userId={user.id} />}
      </div>

      {/* Fixed Bottom Tab Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-50">
        <div className="bg-zinc-950/95 backdrop-blur-md border-t border-zinc-800 px-2 py-2 safe-area-pb">
          <div className="max-w-2xl mx-auto flex gap-0.5">
            {TABS.map(tab => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex-1 flex flex-col items-center gap-0.5 py-1.5 rounded-xl min-h-[56px] transition-all duration-200 ease-expo-out hover:bg-zinc-800/50 hover:text-zinc-200 active:scale-95 cursor-pointer ${
                  activeTab === tab.key ? "text-orange-400 hover:brightness-110" : "text-zinc-500"
                }`}
              >
                <span className="text-lg">{tab.emoji}</span>
                <span className={`text-[11px] font-semibold tracking-wide ${activeTab === tab.key ? "text-orange-400" : ""}`}>{tab.label}</span>
                {activeTab === tab.key && (
                  <span className="w-4 h-0.5 bg-orange-500 rounded-full transition-all duration-200 ease-expo-out" />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
