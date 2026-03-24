"use client";
import ReceiptScanner from "./ReceiptScanner";
import { useState } from "react";
import { Mood, Transaction } from "@/lib/types";
import MoodSelector from "./MoodSelector";

const CATEGORIES = ["Food", "Coffee", "Shopping", "Entertainment", "Transport", "Subscriptions", "Health", "Other"];

interface Props {
  onAdd: (t: Transaction) => void;
  currency?: string;
}

export default function TransactionForm({ onAdd, currency = "USD" }: Props) {
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [amount, setAmount] = useState("");
  const [mood, setMood] = useState<Mood>("happy");
  const [note, setNote] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) return;
    onAdd({
      id: crypto.randomUUID(),
      category,
      amount: parseFloat(amount),
      mood,
      note,
      created_at: new Date().toISOString(),
    });
    setAmount(""); setNote("");
  }

  return (
    <form onSubmit={handleSubmit} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4">
      <h2 className="text-lg font-bold text-white">➕ Add Transaction</h2>
      <ReceiptScanner
        onExtracted={(amount, category, note) => {
          setAmount(String(amount));
          setCategory(category);
          setNote(note);
        }}
      />
      <div className="flex items-center gap-3 my-1">
        <div className="flex-1 h-px bg-zinc-800" />
        <span className="text-zinc-600 text-xs font-medium">or enter manually</span>
        <div className="flex-1 h-px bg-zinc-800" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-zinc-400 mb-1 block">Category</label>
          <div className="relative">
            <select
              value={category}
              onChange={e => setCategory(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 text-white rounded-xl px-3 py-2.5 text-sm outline-none min-h-[44px] appearance-none cursor-pointer transition-[border-color,box-shadow] duration-200 ease-expo-out focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
            >
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
            <svg
              className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none w-4 h-4 text-zinc-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
        <div>
          <label className="text-xs text-zinc-400 mb-1 block">Amount</label>
          <input
            type="number"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            placeholder="0.00"
            min="0"
            step="0.01"
            required
            tabIndex={1}
            className="w-full bg-zinc-900 border border-zinc-700 text-white rounded-xl px-3 py-2.5 text-sm outline-none min-h-[44px] transition-[border-color,box-shadow] duration-200 ease-expo-out focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
          />
        </div>
      </div>
      <div>
        <label className="text-xs text-zinc-400 mb-2 block">How were you feeling? 🎭</label>
        <MoodSelector value={mood} onChange={setMood} />
      </div>
      <div>
        <label className="text-xs text-zinc-400 mb-1 block">Note (optional)</label>
        <input
          type="text"
          value={note}
          onChange={e => setNote(e.target.value)}
          placeholder="e.g. stress shopping at 2am..."
          className="w-full bg-zinc-900 border border-zinc-700 text-white rounded-xl px-3 py-2.5 text-sm outline-none min-h-[44px] transition-[border-color,box-shadow] duration-200 ease-expo-out focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
        />
      </div>
      <button
        type="submit"
        className="w-full bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white font-bold py-3 rounded-xl min-h-[52px] text-base transition-all duration-200 ease-expo-out hover:shadow-lg hover:shadow-orange-500/25 active:scale-[0.98] cursor-pointer"
      >
        Add Transaction
      </button>
    </form>
  );
}
