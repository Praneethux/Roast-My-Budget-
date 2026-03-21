"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase";

interface ScannedTransaction {
  id: string;
  amount: number;
  category: string;
  note: string;
  merchant: string;
  currency: string;
  emailSubject: string;
}

interface Props {
  userId: string;
  onImported: (count: number) => void;
}

export default function GmailScanner({ userId, onImported }: Props) {
  const [step, setStep] = useState<"idle" | "paste" | "scanning" | "review" | "done">("idle");
  const [emailText, setEmailText] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [scanned, setScanned] = useState<ScannedTransaction[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const supabase = createClient();

  async function scanEmail() {
    if (!emailText.trim()) return;
    setStep("scanning");
    setError("");

    try {
      const res = await fetch("/api/scan-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emailBody: emailText, emailSubject }),
      });
      const data = await res.json();

      if (!data.isTransaction) {
        setError("This does not look like a payment email. Try another one.");
        setStep("paste");
        return;
      }

      const tx: ScannedTransaction = {
        id: crypto.randomUUID(),
        amount: data.amount,
        category: data.category || "Other",
        note: data.note || "",
        merchant: data.merchant || "Unknown",
        currency: data.currency || "USD",
        emailSubject: emailSubject || "Email transaction",
      };

      setScanned(prev => [...prev, tx]);
      setSelected(prev => new Set([...prev, tx.id]));
      setEmailText("");
      setEmailSubject("");
      setStep("review");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Scan failed");
      setStep("paste");
    }
  }

  async function importSelected() {
    if (selected.size === 0) return;
    setImporting(true);
    const toImport = scanned.filter(t => selected.has(t.id));

    for (const tx of toImport) {
      await supabase.from("transactions").insert({
        id: tx.id,
        user_id: userId,
        category: tx.category,
        amount: tx.amount,
        mood: "happy",
        note: `📧 ${tx.merchant}`,
        currency: tx.currency,
        created_at: new Date().toISOString(),
      });
    }

    setImporting(false);
    setStep("done");
    onImported(toImport.length);

    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("💳 Transaction Imported!", {
        body: `${toImport.length} transaction(s) imported and roasted! 🔥`,
        icon: "/icon-192.png",
        tag: "email-import",
      });
    }
  }

  function toggleSelect(id: string) {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  if (step === "done") {
    return (
      <div className="bg-green-950/30 border border-green-700 rounded-2xl p-4 text-center space-y-2">
        <div className="text-3xl">✅</div>
        <p className="text-green-400 font-bold">Imported {selected.size} transaction(s)!</p>
        <p className="text-zinc-500 text-xs">Check your Roast tab for the auto-roast</p>
        <button
          onClick={() => { setStep("idle"); setScanned([]); setSelected(new Set()); }}
          className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer">
          Scan another email
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {step === "idle" && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">📧</span>
            <div>
              <p className="text-white font-bold text-sm">Import from Email</p>
              <p className="text-zinc-500 text-xs">Paste a bank payment confirmation email</p>
            </div>
          </div>
          <button
            onClick={() => setStep("paste")}
            className="w-full flex items-center justify-center gap-2 bg-blue-500/10 hover:bg-blue-500/20
              border border-blue-500/40 hover:border-blue-400 text-blue-400
              font-medium py-3 rounded-xl transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer min-h-[48px]">
            <span>📋</span>
            <span className="text-sm">Paste Bank Email</span>
          </button>
        </div>
      )}

      {step === "paste" && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-white font-bold text-sm">📋 Paste Email Content</p>
            <button
              onClick={() => setStep("idle")}
              className="text-zinc-600 hover:text-zinc-400 text-xs transition-colors cursor-pointer">
              ✕
            </button>
          </div>
          <input
            value={emailSubject}
            onChange={e => setEmailSubject(e.target.value)}
            placeholder="Email subject (optional)"
            className="w-full bg-zinc-800 border border-zinc-700 focus:border-orange-500
              text-white rounded-xl px-3 py-2.5 text-sm outline-none transition-colors min-h-[44px]"
          />
          <textarea
            value={emailText}
            onChange={e => setEmailText(e.target.value)}
            placeholder={`Paste your bank payment email here...\n\nExample:\nYour card ending in 4242 was charged $45.00 at Amazon on 15 Mar 2026`}
            rows={5}
            className="w-full bg-zinc-800 border border-zinc-700 focus:border-orange-500
              text-white rounded-xl px-3 py-2.5 text-sm outline-none transition-colors resize-none"
          />
          {error && (
            <p className="text-red-400 text-xs bg-red-950/40 border border-red-800 rounded-xl px-3 py-2">
              ⚠️ {error}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setStep("idle")}
              className="py-2.5 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700
                text-zinc-400 text-sm rounded-xl transition-all active:scale-95 cursor-pointer">
              Cancel
            </button>
            <button
              onClick={scanEmail}
              disabled={!emailText.trim()}
              className="py-2.5 bg-gradient-to-r from-orange-500 to-pink-500
                hover:from-orange-600 hover:to-pink-600 disabled:opacity-50
                text-white font-bold text-sm rounded-xl transition-all
                hover:scale-105 active:scale-95 cursor-pointer">
              🔍 Scan
            </button>
          </div>
        </div>
      )}

      {step === "scanning" && (
        <div className="flex items-center gap-3 bg-zinc-900 border border-zinc-800 rounded-2xl px-4 py-4">
          <div className="w-6 h-6 border-2 border-orange-500 border-t-transparent rounded-full animate-spin shrink-0" />
          <div>
            <p className="text-zinc-300 text-sm font-medium">Reading email...</p>
            <p className="text-zinc-600 text-xs">Ollama is extracting transaction details</p>
          </div>
        </div>
      )}

      {step === "review" && scanned.length > 0 && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-white font-bold text-sm">📋 Review Transactions</p>
            <button
              onClick={() => setStep("paste")}
              className="text-xs text-orange-400 hover:text-orange-300 transition-colors cursor-pointer">
              + Scan another
            </button>
          </div>
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {scanned.map(tx => (
              <div
                key={tx.id}
                onClick={() => toggleSelect(tx.id)}
                className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all duration-150 ${
                  selected.has(tx.id)
                    ? "bg-orange-500/10 border-orange-500/50"
                    : "bg-zinc-800 border-zinc-700 opacity-60"
                }`}>
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                  selected.has(tx.id) ? "bg-orange-500 border-orange-500" : "border-zinc-600"
                }`}>
                  {selected.has(tx.id) && <span className="text-white text-xs">✓</span>}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-medium truncate">{tx.merchant}</p>
                  <p className="text-zinc-500 text-xs truncate">{tx.category}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-white font-bold text-sm">${tx.amount}</p>
                  <p className="text-zinc-500 text-xs">{tx.currency}</p>
                </div>
              </div>
            ))}
          </div>
          <button
            onClick={importSelected}
            disabled={importing || selected.size === 0}
            className="w-full bg-gradient-to-r from-orange-500 to-pink-500
              hover:from-orange-600 hover:to-pink-600 disabled:opacity-50
              text-white font-black py-3 rounded-xl transition-all
              hover:scale-105 hover:shadow-lg hover:shadow-orange-500/25
              active:scale-95 cursor-pointer min-h-[48px]">
            {importing ? "Importing..." : `💳 Import ${selected.size} Transaction${selected.size > 1 ? "s" : ""} & Roast Me`}
          </button>
        </div>
      )}
    </div>
  );
}
