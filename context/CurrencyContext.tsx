"use client";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import { createClient } from "@/lib/supabase";
import {
  getCurrency,
  formatAmount as libFormatAmount,
  Currency,
} from "@/lib/currencies";

/* ── Types ─────────────────────────────────────────────────────────────── */
interface CurrencyContextValue {
  currency: string;            // ISO code e.g. "USD"
  setCurrency: (code: string) => void;
  currencyObj: Currency;       // full { code, symbol, name, flag }
  symbol: string;              // quick access e.g. "$"
  formatAmount: (amount: number) => string;
}

/* ── Context ────────────────────────────────────────────────────────────── */
const CurrencyContext = createContext<CurrencyContextValue | null>(null);

const DEFAULT_VALUE: CurrencyContextValue = (() => {
  const obj = getCurrency("USD");
  return {
    currency: "USD",
    setCurrency: async () => {},
    currencyObj: obj,
    symbol: obj.symbol,
    formatAmount: (amount: number) => libFormatAmount(amount, "USD"),
  };
})();

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  // Return safe defaults during hydration/cascade instead of throwing
  return ctx ?? DEFAULT_VALUE;
}

/* ── Provider ───────────────────────────────────────────────────────────── */
const LS_KEY = "rmb_currency";
const DEFAULT_CURRENCY = "USD";

interface Props {
  children: ReactNode;
  userId?: string | null;
}

export function CurrencyProvider({ children, userId }: Props) {
  const [currency, _setCurrency] = useState<string>(DEFAULT_CURRENCY);
  const supabase = createClient();

  /* ── Load: localStorage first, then Supabase profile ── */
  useEffect(() => {
    const saved = localStorage.getItem(LS_KEY);
    if (saved) _setCurrency(saved);

    if (!userId) return;

    void (async () => {
      try {
        const { data } = await supabase
          .from("user_profiles")
          .select("currency")
          .eq("id", userId)
          .maybeSingle();
        if (data?.currency) {
          _setCurrency(data.currency);
          localStorage.setItem(LS_KEY, data.currency);
        }
      } catch {/* table may not exist yet — graceful fallback */}
    })();
  }, [userId]);

  /* ── Persist: localStorage + Supabase ── */
  const setCurrency = useCallback(
    async (code: string) => {
      _setCurrency(code);
      localStorage.setItem(LS_KEY, code);

      if (!userId) return;
      try {
        await supabase.from("user_profiles").upsert(
          { id: userId, currency: code, updated_at: new Date().toISOString() },
          { onConflict: "id" }
        );
      } catch {/* ignore — non-critical */}
    },
    [userId]
  );

  const currencyObj = getCurrency(currency);

  const value: CurrencyContextValue = {
    currency,
    setCurrency,
    currencyObj,
    symbol: currencyObj.symbol,
    formatAmount: (amount: number) => libFormatAmount(amount, currency),
  };

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}
