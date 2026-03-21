"use client";
import { useState, useRef, useEffect } from "react";
import { CURRENCIES, Currency } from "@/lib/currencies";

interface Props {
  value: string;
  onChange: (code: string) => void;
}

export default function CurrencySelector({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  const selected = CURRENCIES.find(c => c.code === value) || CURRENCIES[0];
  const filtered = CURRENCIES.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.code.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 bg-zinc-800 border border-zinc-700 hover:border-orange-500 hover:bg-zinc-700 text-white rounded-xl px-3 py-2 text-sm transition-colors duration-200 cursor-pointer min-h-[40px]"
      >
        <span>{selected.flag}</span>
        <span className="font-medium">{selected.code}</span>
        <span className="text-zinc-400">{selected.symbol}</span>
        <span className="text-zinc-500 text-xs">▼</span>
      </button>

      {open && (
        <div className="absolute top-12 left-0 w-64 bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl z-50 overflow-hidden animate-slide-up">
          <div className="p-2 border-b border-zinc-800">
            <input
              autoFocus
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search currency..."
              className="w-full bg-zinc-800 text-white text-sm rounded-lg px-3 py-2 outline-none border border-transparent focus:border-orange-500 transition-colors duration-150"
            />
          </div>
          <div className="max-h-56 overflow-y-auto">
            {filtered.map((c: Currency) => (
              <button
                key={c.code}
                type="button"
                onClick={() => { onChange(c.code); setOpen(false); setSearch(""); }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-zinc-800 transition-colors duration-150 text-left cursor-pointer min-h-[40px] ${
                  c.code === value ? "bg-orange-500/15 text-orange-400" : "text-zinc-300"
                }`}
              >
                <span className="text-lg">{c.flag}</span>
                <div>
                  <span className="font-medium">{c.code}</span>
                  <span className="text-zinc-500 ml-2 text-xs">{c.name}</span>
                </div>
                <span className="ml-auto text-zinc-400">{c.symbol}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
