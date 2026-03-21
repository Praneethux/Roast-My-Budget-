"use client";
import { useRef, useState } from "react";
import { FaWhatsapp, FaInstagram, FaCopy } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";

interface Props {
  roast: string;
  totalSpend: string;
  topCategory: string;
}

function parseRoastSection(text: string): string {
  const match = text.match(/🔥[^\n]*\n([\s\S]*?)(?=\n[🧠⚡📊🏁]|$)/);
  return match ? match[1].trim().slice(0, 180) : text.slice(0, 180);
}

export default function ShareCard({ roast, totalSpend, topCategory }: Props) {
  const [sharing, setSharing] = useState(false);
  const [toast, setToast] = useState("");
  const cardRef = useRef<HTMLDivElement>(null);

  const roastText = parseRoastSection(roast);
  const shareText = `🔥 My budget got roasted by AI!\n\n"${roastText.slice(0, 120)}"\n\n💸 Total: ${totalSpend} | Top: ${topCategory}\n\nGet roasted → roastmybudget.app`;

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  }

  async function downloadCard() {
    setSharing(true);
    try {
      const html2canvas = (await import("html2canvas")).default;
      if (!cardRef.current) return;
      const canvas = await html2canvas(cardRef.current, {
        backgroundColor: null,
        scale: 2,
      });
      const link = document.createElement("a");
      link.download = "my-budget-roast.png";
      link.href = canvas.toDataURL();
      link.click();
    } catch (e) {
      console.error(e);
    } finally {
      setSharing(false);
    }
  }

  return (
    <div className="space-y-3">
      {/* Shareable Card Preview */}
      <div
        ref={cardRef}
        className="rounded-2xl p-6 space-y-4 text-white"
        style={{
          background:
            "linear-gradient(135deg, #18181b 0%, #1c1917 100%)",
          border: "1px solid #f97316",
        }}
      >
        <div className="flex items-center gap-2">
          <span className="text-2xl">🔥</span>
          <span className="font-black text-lg">Roast My Budget</span>
          <span className="ml-auto text-xs text-zinc-500">roastmybudget.app</span>
        </div>
        <div className="bg-zinc-800/80 rounded-xl p-4">
          <p className="text-sm text-zinc-200 leading-relaxed italic">"{roastText}"</p>
        </div>
        <div className="flex gap-3">
          <div className="bg-orange-500/20 rounded-xl px-3 py-2 text-center flex-1">
            <p className="text-xs text-zinc-400">Total Spent</p>
            <p className="font-black text-orange-400">{totalSpend}</p>
          </div>
          <div className="bg-zinc-800 rounded-xl px-3 py-2 text-center flex-1">
            <p className="text-xs text-zinc-400">Top Category</p>
            <p className="font-black text-white">{topCategory}</p>
          </div>
        </div>
        <p className="text-center text-xs text-zinc-600">AI-powered financial roasting 🔥</p>
      </div>

      {/* Action buttons */}
      <div className="space-y-2">
        <div className="grid grid-cols-2 gap-3">
          {/* WhatsApp */}
          <button
            type="button"
            onClick={() =>
              window.open(
                `https://wa.me/?text=${encodeURIComponent(shareText)}`,
                "_blank"
              )
            }
            className="flex flex-col items-center justify-center gap-2 py-4 rounded-2xl bg-[#25D366]/10 border border-[#25D366]/40 text-[#25D366] hover:bg-[#25D366]/25 hover:border-[#25D366] transition-colors duration-200 cursor-pointer min-h-[80px] active:scale-95"
          >
            <FaWhatsapp size={24} />
            <span className="text-xs font-medium">WhatsApp</span>
          </button>

          {/* Twitter/X */}
          <button
            type="button"
            onClick={() =>
              window.open(
                `https://twitter.com/intent/tweet?text=${encodeURIComponent(
                  shareText
                )}`,
                "_blank"
              )
            }
            className="flex flex-col items-center justify-center gap-2 py-4 rounded-2xl bg-zinc-800 border border-zinc-600 text-white hover:bg-zinc-700 hover:border-white transition-colors duration-200 cursor-pointer min-h-[80px] active:scale-95"
          >
            <FaXTwitter size={24} />
            <span className="text-xs font-medium">Twitter / X</span>
          </button>

          {/* Instagram */}
          <button
            type="button"
            onClick={() =>
              navigator.clipboard
                .writeText(shareText)
                .then(() => showToast("📸 Copied! Paste in Instagram"))
            }
            className="flex flex-col items-center justify-center gap-2 py-4 rounded-2xl bg-gradient-to-br from-[#833AB4]/10 via-[#FD1D1D]/10 to-[#F77737]/10 border border-pink-500/40 text-pink-400 hover:border-pink-400 hover:from-[#833AB4]/20 hover:via-[#FD1D1D]/20 hover:to-[#F77737]/20 transition-all duration-200 cursor-pointer min-h-[80px] active:scale-95"
          >
            <FaInstagram size={24} />
            <span className="text-xs font-medium">Instagram</span>
          </button>

          {/* Copy */}
          <button
            type="button"
            onClick={() =>
              navigator.clipboard
                .writeText(shareText)
                .then(() => showToast("✅ Copied!"))
            }
            className="flex flex-col items-center justify-center gap-2 py-4 rounded-2xl bg-zinc-800 border border-zinc-700 text-zinc-300 hover:bg-zinc-700 hover:border-zinc-500 hover:text-white transition-colors duration-200 cursor-pointer min-h-[80px] active:scale-95"
          >
            <FaCopy size={22} />
            <span className="text-xs font-medium">Copy Text</span>
          </button>
        </div>

        <button
          type="button"
          onClick={downloadCard}
          disabled={sharing}
          className={`w-full flex items-center justify-center gap-2 bg-orange-500 text-white py-2.5 rounded-xl text-sm font-medium transition-all duration-200 mt-1 ${
            sharing
              ? "opacity-50 cursor-not-allowed"
              : "hover:brightness-110 hover:scale-105 hover:shadow-lg hover:shadow-orange-500/30 active:scale-95 cursor-pointer"
          }`}
        >
          {sharing ? "⏳ Saving..." : "📸 Save Image"}
        </button>
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-[100] bg-zinc-900 border border-zinc-700 text-white text-sm px-5 py-2.5 rounded-full shadow-2xl whitespace-nowrap">
          {toast}
        </div>
      )}
    </div>
  );
}
