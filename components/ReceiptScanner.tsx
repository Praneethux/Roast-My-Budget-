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

    const base64 = await new Promise<string>((res) => {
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
      if (data.amount) {
        onExtracted(data.amount, data.category || "Other", data.note || "");
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Could not read receipt");
    } finally {
      setScanning(false);
    }
  }

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFile}
        className="hidden"
      />

      {preview && (
        <div className="relative rounded-2xl overflow-hidden border border-zinc-700">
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
        <p className="text-red-400 text-xs bg-red-950/40 border border-red-800 rounded-xl px-3 py-2">
          ⚠️ {error}
        </p>
      )}

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={scanning}
        className="w-full flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700
          border border-zinc-700 hover:border-orange-500/50 disabled:opacity-50
          text-zinc-300 hover:text-white font-medium py-3 rounded-2xl
          transition-all duration-200 hover:scale-[1.02] active:scale-95 cursor-pointer min-h-[48px]">
        <span className="text-lg">{scanning ? "⏳" : "📷"}</span>
        <span className="text-sm">{scanning ? "Scanning receipt..." : "Scan Receipt"}</span>
      </button>
    </div>
  );
}
