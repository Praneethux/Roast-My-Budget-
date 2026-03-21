"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import Link from "next/link";

interface Challenge {
  id: string;
  creator_id: string;
  creator_score: number;
  creator_roast: string | null;
  challenger_id: string | null;
  challenger_score: number | null;
  challenger_roast: string | null;
  status: string;
}

function getScoreFromSpend(totalSpend: number): number {
  return Math.max(0, Math.min(100, Math.round(100 - totalSpend / 5)));
}

export default function ChallengePage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [user, setUser] = useState<{ id: string } | null>(null);
  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
  }, []);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const { data } = await supabase
          .from("challenges")
          .select("*")
          .eq("id", id)
          .single();
        setChallenge(data as Challenge);
      } catch {
        setChallenge(null);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  async function joinChallenge() {
    if (!challenge || !user || challenge.creator_id === user.id) return;
    if (challenge.challenger_id) return;
    setJoining(true);
    try {
      const { data: latest } = await supabase
        .from("roast_history")
        .select("total_spend, roast_text")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

      const score = latest ? getScoreFromSpend(Number(latest.total_spend)) : 0;
      const roast = latest?.roast_text || "";

      await supabase
        .from("challenges")
        .update({
          challenger_id: user.id,
          challenger_score: score,
          challenger_roast: roast,
          status: "complete",
        })
        .eq("id", challenge.id);

      setChallenge({
        ...challenge,
        challenger_id: user.id,
        challenger_score: score,
        challenger_roast: roast,
        status: "complete",
      });
      router.refresh();
    } catch (e) {
      console.error(e);
    } finally {
      setJoining(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-zinc-950 text-white flex items-center justify-center">
        <p className="text-zinc-500">Loading...</p>
      </main>
    );
  }

  if (!challenge) {
    return (
      <main className="min-h-screen bg-zinc-950 text-white flex flex-col items-center justify-center px-4">
        <p className="text-zinc-500 mb-4">Challenge not found</p>
        <Link href="/" className="text-orange-400 hover:underline">
          ← Back to Roast My Budget
        </Link>
      </main>
    );
  }

  const isCreator = user && challenge.creator_id === user.id;
  const isChallenger = user && challenge.challenger_id === user.id;
  const canJoin = user && !isCreator && !challenge.challenger_id;
  const isComplete = !!challenge.challenger_id && challenge.challenger_score != null;

  return (
    <main className="min-h-screen bg-zinc-950 text-white px-4 py-8 max-w-lg mx-auto">
      <h1 className="text-2xl font-black text-center mb-6">👥 Friend Challenge</h1>

      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-zinc-800 rounded-xl p-3 text-center">
            <p className="text-zinc-500 text-xs">Creator</p>
            <p className="text-white font-black">{challenge.creator_score}/100</p>
          </div>
          <div className="bg-zinc-800 rounded-xl p-3 text-center">
            <p className="text-zinc-500 text-xs">Challenger</p>
            <p className="text-white font-black">{challenge.challenger_score ?? "—"}/100</p>
          </div>
        </div>

        {isComplete && (
          <p className="text-center font-bold text-orange-400">
            {(challenge.creator_score ?? 0) >= (challenge.challenger_score ?? 0)
              ? "🏆 Creator wins!"
              : "🏆 Challenger wins!"}
          </p>
        )}

        {canJoin && (
          <button
            type="button"
            onClick={joinChallenge}
            disabled={joining}
            className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-xl min-h-[44px] cursor-pointer disabled:opacity-50"
          >
            {joining ? "Joining..." : "🎯 Accept Challenge"}
          </button>
        )}

        {!user && (
          <p className="text-zinc-400 text-sm text-center">
            <Link href="/" className="text-orange-400 hover:underline">
              Sign in
            </Link>{" "}
            to accept this challenge
          </p>
        )}
      </div>

      <div className="mt-6 text-center">
        <Link href="/" className="text-zinc-500 hover:text-white text-sm">
          ← Back to Roast My Budget
        </Link>
      </div>
    </main>
  );
}
