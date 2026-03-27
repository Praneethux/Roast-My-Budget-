"use client";
import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import Link from "next/link";

interface Challenge {
  id: string;
  share_token: string;
  creator_id: string;
  challenger_id: string | null;
  goal_name: string;
  target_amount: number;
  deadline: string;
  creator_saved: number;
  challenger_saved: number;
  status: string;
  created_at: string;
}

export default function ChallengePage() {
  const params = useParams();
  const router = useRouter();
  const code = (params?.id as string)?.toUpperCase();

  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [user, setUser] = useState<{ id: string } | null>(null);
  const [copied, setCopied] = useState<"link" | "code" | null>(null);
  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user ?? null));
  }, []);

  const load = useCallback(async () => {
    if (!code) return;
    const { data } = await supabase
      .from("friend_savings_challenges")
      .select("*")
      .eq("share_token", code)
      .maybeSingle();
    setChallenge(data);
    setLoading(false);
  }, [code]);

  useEffect(() => { load(); }, [load]);

  // Real-time updates
  useEffect(() => {
    if (!challenge?.id) return;
    const sub = supabase
      .channel(`challenge-${challenge.id}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "friend_savings_challenges", filter: `id=eq.${challenge.id}` },
        (payload) => setChallenge(payload.new as Challenge))
      .subscribe();
    return () => { supabase.removeChannel(sub); };
  }, [challenge?.id]);

  async function join() {
    if (!user || !challenge) return;
    if (challenge.status !== "pending") return;
    setJoining(true);
    await supabase
      .from("friend_savings_challenges")
      .update({ challenger_id: user.id, status: "active" })
      .eq("id", challenge.id);
    await load();
    setJoining(false);
  }

  async function copyLink() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied("link"); setTimeout(() => setCopied(null), 2000);
  }

  async function copyCode() {
    if (!challenge) return;
    await navigator.clipboard.writeText(challenge.share_token);
    setCopied("code"); setTimeout(() => setCopied(null), 2000);
  }

  function shareWhatsApp() {
    if (!challenge) return;
    const text = encodeURIComponent(`Join my savings challenge "${challenge.goal_name}"! Use code ${challenge.share_token} or tap: ${window.location.href}`);
    window.open(`https://wa.me/?text=${text}`, "_blank");
  }

  async function nativeShare() {
    if (!challenge) return;
    try {
      await navigator.share({ title: `${challenge.goal_name} Challenge`, text: `Save ${challenge.target_amount} — join using code ${challenge.share_token}`, url: window.location.href });
    } catch { copyLink(); }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#020617" }}>
        <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!challenge) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-6" style={{ background: "#020617" }}>
        <p className="text-white text-lg font-bold">Challenge not found</p>
        <p className="text-zinc-500 text-sm text-center">The code <span className="font-mono text-orange-400">{code}</span> doesn't match any challenge.</p>
        <Link href="/" className="mt-2 px-6 py-3 rounded-xl bg-orange-500 text-white font-bold text-sm hover:bg-orange-400 transition-colors">
          Go to app
        </Link>
      </div>
    );
  }

  const creatorPct = Math.min((challenge.creator_saved / challenge.target_amount) * 100, 100);
  const challengerPct = challenge.challenger_id ? Math.min((challenge.challenger_saved / challenge.target_amount) * 100, 100) : 0;
  const daysLeft = Math.ceil((new Date(challenge.deadline).getTime() - Date.now()) / 86400000);
  const isCreator = user?.id === challenge.creator_id;
  const isChallenger = user?.id === challenge.challenger_id;
  const isParticipant = isCreator || isChallenger;
  const canJoin = !isParticipant && !challenge.challenger_id && challenge.status === "pending" && user;
  const isActive = challenge.status === "active";
  const isComplete = challenge.status === "complete" || challenge.status === "completed";
  const isExpired = !isComplete && daysLeft <= 0;

  const statusBadge = isComplete
    ? { label: "Complete", cls: "bg-yellow-500/20 text-yellow-400" }
    : isExpired
    ? { label: "Expired", cls: "bg-zinc-700/50 text-zinc-400" }
    : isActive
    ? { label: "Active", cls: "bg-green-500/20 text-green-400" }
    : { label: "Open", cls: "bg-orange-500/20 text-orange-400" };

  return (
    <div className="min-h-screen px-4 py-8" style={{ background: "#020617" }}>
      <div className="max-w-md mx-auto space-y-5">

        {/* Header */}
        <div className="text-center space-y-2">
          <div className="text-3xl font-black text-white leading-tight">{challenge.goal_name}</div>
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${statusBadge.cls}`}>{statusBadge.label}</span>
            <span className="text-xs text-zinc-500">
              {daysLeft > 0 ? `${daysLeft} days left` : "Ended"} · ${challenge.target_amount.toFixed(0)} goal
            </span>
          </div>
          <div className="font-mono text-sm font-bold text-zinc-500 tracking-widest">{challenge.share_token}</div>
        </div>

        {/* VS card */}
        <div className="rounded-2xl p-5 space-y-4" style={{ background: "#0F172A", border: "1px solid #1E293B" }}>
          <div className="text-xs font-bold text-zinc-500 uppercase tracking-wider text-center">Progress</div>

          {/* Creator */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-sm">
              <span className="font-semibold text-white flex items-center gap-1.5">
                {isCreator ? "You" : "Creator"}
                {challenge.challenger_id && creatorPct > challengerPct && <span>👑</span>}
                {isComplete && creatorPct >= 100 && <span>🏆</span>}
              </span>
              <span className="font-bold text-orange-400">${challenge.creator_saved.toFixed(2)}</span>
            </div>
            <div className="h-3 rounded-full overflow-hidden" style={{ background: "#1E293B" }}>
              <div className="h-full rounded-full transition-all duration-700 bg-gradient-to-r from-orange-600 to-orange-400"
                style={{ width: `${creatorPct}%` }} />
            </div>
            <div className="text-right text-xs text-zinc-600">{Math.round(creatorPct)}%</div>
          </div>

          <div className="text-center text-zinc-700 font-bold text-sm">VS</div>

          {/* Challenger */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-sm">
              <span className="font-semibold text-white flex items-center gap-1.5">
                {!challenge.challenger_id ? "Waiting for challenger…" : isChallenger ? "You" : "Friend"}
                {challenge.challenger_id && challengerPct > creatorPct && <span>👑</span>}
                {isComplete && challengerPct >= 100 && <span>🏆</span>}
              </span>
              <span className="font-bold text-pink-400">
                {challenge.challenger_id ? `$${challenge.challenger_saved.toFixed(2)}` : "—"}
              </span>
            </div>
            <div className="h-3 rounded-full overflow-hidden" style={{ background: "#1E293B" }}>
              <div className="h-full rounded-full transition-all duration-700 bg-gradient-to-r from-pink-600 to-pink-400"
                style={{ width: `${challengerPct}%` }} />
            </div>
            {challenge.challenger_id && (
              <div className="text-right text-xs text-zinc-600">{Math.round(challengerPct)}%</div>
            )}
          </div>
        </div>

        {/* Join CTA */}
        {canJoin && (
          <button onClick={join} disabled={joining}
            className="w-full py-4 rounded-2xl font-black text-white text-base bg-gradient-to-r from-orange-600 to-orange-400 hover:from-orange-500 hover:to-orange-300 transition-all disabled:opacity-50">
            {joining ? "Joining…" : "Accept Challenge"}
          </button>
        )}

        {/* Not logged in — prompt to sign up */}
        {!user && challenge.status === "pending" && (
          <div className="rounded-2xl p-4 text-center space-y-3" style={{ background: "#0F172A", border: "1px solid #1E293B" }}>
            <p className="text-white font-semibold text-sm">Join this challenge</p>
            <p className="text-zinc-400 text-xs">Create a free account to accept the challenge and track your savings.</p>
            <Link href="/"
              className="inline-block px-6 py-2.5 rounded-xl bg-orange-500 text-white font-bold text-sm hover:bg-orange-400 transition-colors">
              Sign up free
            </Link>
          </div>
        )}

        {/* Share sheet — visible to creator when pending */}
        {isCreator && challenge.status === "pending" && (
          <div className="rounded-2xl p-4 space-y-3" style={{ background: "#0F172A", border: "1px solid #1E293B" }}>
            <p className="text-zinc-400 text-xs font-semibold uppercase tracking-wider">Share with your friend</p>
            <div className="grid grid-cols-3 gap-2">
              <button onClick={copyLink}
                className="py-2 rounded-xl text-xs font-bold transition-colors"
                style={{ background: "#1E293B", color: copied === "link" ? "#22C55E" : "#94A3B8" }}>
                {copied === "link" ? "Copied!" : "Copy link"}
              </button>
              <button onClick={shareWhatsApp}
                className="py-2 rounded-xl text-xs font-bold bg-green-500/15 text-green-400 hover:bg-green-500/25 transition-colors">
                WhatsApp
              </button>
              <button onClick={nativeShare}
                className="py-2 rounded-xl text-xs font-bold bg-orange-500 text-white hover:bg-orange-400 transition-colors">
                Share
              </button>
            </div>
            <button onClick={copyCode}
              className="w-full py-2 rounded-xl text-xs font-mono font-bold transition-colors"
              style={{ background: "#1E293B", color: copied === "code" ? "#22C55E" : "#64748B" }}>
              {copied === "code" ? "Code copied!" : `Copy code: ${challenge.share_token}`}
            </button>
          </div>
        )}

        {/* Back link */}
        <div className="text-center">
          <Link href="/" className="text-zinc-600 text-xs hover:text-zinc-400 transition-colors">
            ← Open Roast My Budget
          </Link>
        </div>
      </div>
    </div>
  );
}
