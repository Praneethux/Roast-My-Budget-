"use client";
import { useRef, useState } from "react";

interface Props {
  onExtracted: (amount: number, category: string, note: string) => void;
}

export default function ReceiptScanner({ onExtracted }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [scanning, setScanning] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanning(true);
    setError("");

    const base64 = await new Promise<string>(res => {
      const reader = new FileReader();
      reader.onload = () => res((reader.result as string).split(",")[1]);
      reader.readAsDataURL(file);
    });
    setPreview(URL.createObjectURL(file));

    try {
      const res = await fetch("/api/scan-receipt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64 }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      if (data.amount) onExtracted(data.amount, data.category || "Other", data.note || "");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not read receipt");
    } finally {
      setScanning(false);
    }
  }

  return (
    <div className="space-y-2">
      <input ref={inputRef} type="file" accept="image/*" capture="environment" onChange={handleFile} className="hidden" />

      {preview && (
        <div className="relative rounded-xl overflow-hidden border border-white/[0.08]">
          <img src={preview} alt="Receipt" className="w-full max-h-36 object-cover" />
          {scanning && (
            <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center gap-2">
              <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-white text-xs font-medium">Reading receipt...</p>
            </div>
          )}
        </div>
      )}

      {error && (
        <p className="text-red-400 text-xs bg-red-950/40 border border-red-800/50 rounded-xl px-3 py-2">
          ⚠️ {error}
        </p>
      )}

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={scanning}
        className="w-full flex items-center justify-center gap-2.5 bg-[#1c1c1c] hover:bg-[#242424] border border-white/[0.08] hover:border-orange-500/40 disabled:opacity-50 text-zinc-400 hover:text-white font-medium py-3 rounded-xl transition-all duration-200 hover:scale-[1.01] active:scale-[0.98] cursor-pointer min-h-[48px]"
      >
        {scanning ? (
          <svg className="w-5 h-5 animate-spin text-orange-400" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        ) : (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        )}
        <span className="text-sm">{scanning ? "Scanning receipt..." : "Scan Receipt"}</span>
        {!scanning && (
          <span className="ml-auto text-[10px] bg-zinc-700 text-zinc-400 px-2 py-0.5 rounded-full">AI</span>
        )}
      </button>
    </div>
  );
}
