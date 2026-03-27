"use client";
import ReceiptScanner from "./ReceiptScanner";
import { useState } from "react";
import { Mood, Transaction } from "@/lib/types";
import MoodSelector from "./MoodSelector";
import { useCurrency } from "@/context/CurrencyContext";

const CATEGORIES = ["Food", "Coffee", "Shopping", "Entertainment", "Transport", "Subscriptions", "Health", "Other"];

interface Props {
  onAdd: (t: Transaction) => void;
}

export default function TransactionForm({ onAdd }: Props) {
  const { symbol } = useCurrency();
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [amount, setAmount] = useState("");
  const [mood, setMood] = useState<Mood>("happy");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [amountError, setAmountError] = useState("");

  function handleAmountChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value;
    if (/^(\d*\.?\d{0,2})?$/.test(raw)) setAmount(raw);
  }

  function handleAmountBlur() {
    if (amount && !isNaN(Number(amount)) && Number(amount) > 0) {
      setAmount(Number(amount).toFixed(2));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      setAmountError("Enter a valid amount greater than 0");
      return;
    }
    setAmountError("");
    setSubmitting(true);
    await new Promise(r => setTimeout(r, 160));
    onAdd({
      id: crypto.randomUUID(),
      category,
      amount: parseFloat(amount),
      mood,
      note,
      created_at: new Date().toISOString(),
    });
    setAmount("");
    setNote("");
    setSubmitting(false);
  }

  return (
    <form onSubmit={handleSubmit} className="bg-[#141414] border border-white/[0.06] rounded-2xl p-5 space-y-4 shadow-lg shadow-black/40">
      <h2 className="text-base font-bold text-white">Add Transaction</h2>

      {/* Receipt scanner */}
      <ReceiptScanner
        onExtracted={(amt, cat, n) => {
          setAmount(String(amt));
          setCategory(cat);
          setNote(n);
        }}
      />

      <div className="flex items-center gap-3 my-1">
        <div className="flex-1 h-px bg-white/[0.06]" />
        <span className="text-zinc-600 text-xs font-medium">or enter manually</span>
        <div className="flex-1 h-px bg-white/[0.06]" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* Category */}
        <div>
          <label className="text-xs text-zinc-500 mb-1.5 block font-medium">Category</label>
          <div className="relative">
            <select
              value={category}
              onChange={e => setCategory(e.target.value)}
              className="w-full bg-[#1c1c1c] border border-white/[0.08] hover:border-white/[0.14] text-white rounded-xl px-3 py-2.5 text-sm outline-none min-h-[44px] appearance-none cursor-pointer transition-all duration-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
            >
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
            <svg className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none w-4 h-4 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>

        {/* Amount with currency prefix */}
        <div>
          <label className="text-xs text-zinc-500 mb-1.5 block font-medium">Amount</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 text-sm font-medium pointer-events-none select-none">
              {symbol}
            </span>
            <input
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={e => { handleAmountChange(e); if (amountError) setAmountError(""); }}
              onBlur={handleAmountBlur}
              placeholder="0.00"
              tabIndex={1}
              className={`w-full bg-[#1c1c1c] border hover:border-white/[0.14] text-white rounded-xl pl-7 pr-3 py-2.5 text-sm outline-none min-h-[44px] transition-all duration-200 focus:ring-2 ${
                amountError ? "border-red-500 focus:border-red-500 focus:ring-red-500/20" : "border-white/[0.08] focus:border-orange-500 focus:ring-orange-500/20"
              }`}
            />
          </div>
          {amountError && <p className="text-red-400 text-xs mt-1">{amountError}</p>}
        </div>
      </div>

      {/* Mood */}
      <div>
        <label className="text-xs text-zinc-500 mb-2 block font-medium">Mood when spending 🎭</label>
        <MoodSelector value={mood} onChange={setMood} />
      </div>

      {/* Note */}
      <div>
        <label className="text-xs text-zinc-500 mb-1.5 block font-medium">Note <span className="text-zinc-700">(optional)</span></label>
        <input
          type="text"
          value={note}
          onChange={e => setNote(e.target.value)}
          placeholder="e.g. stress shopping at 2am..."
          className="w-full bg-[#1c1c1c] border border-white/[0.08] hover:border-white/[0.14] text-white rounded-xl px-3 py-2.5 text-sm outline-none min-h-[44px] transition-all duration-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
        />
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={submitting}
        className="w-full bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 disabled:opacity-60 text-white font-bold py-3.5 rounded-xl min-h-[52px] text-base transition-all duration-200 hover:shadow-lg hover:shadow-orange-500/30 hover:scale-[1.02] active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2"
      >
        {submitting ? (
          <>
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <span>Adding...</span>
          </>
        ) : (
          "Add Transaction"
        )}
      </button>
    </form>
  );
}
