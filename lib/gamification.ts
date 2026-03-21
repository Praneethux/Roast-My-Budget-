import { Transaction } from "./types";

export interface BadgeDef {
  key: string;
  name: string;
  emoji: string;
  description: string;
  check: (transactions: Transaction[]) => boolean;
}

export const BADGE_DEFINITIONS: BadgeDef[] = [
  {
    key: "coffee_addict",
    name: "Coffee Addict",
    emoji: "☕",
    description: "Spent $50+ on coffee",
    check: (t) => t.filter(x => x.category === "Coffee").reduce((s, x) => s + x.amount, 0) >= 50,
  },
  {
    key: "stress_shopper",
    name: "Stress Shopper",
    emoji: "🛍️",
    description: "Made 3+ purchases while stressed",
    check: (t) => t.filter(x => x.mood === "stressed").length >= 3,
  },
  {
    key: "sad_spender",
    name: "Retail Therapist",
    emoji: "😢",
    description: "Spent $100+ while sad",
    check: (t) => t.filter(x => x.mood === "sad").reduce((s, x) => s + x.amount, 0) >= 100,
  },
  {
    key: "binge_buyer",
    name: "Binge Buyer",
    emoji: "🎰",
    description: "Added 10+ transactions in one session",
    check: (t) => t.length >= 10,
  },
  {
    key: "big_spender",
    name: "Big Spender",
    emoji: "💸",
    description: "Total spend over $500",
    check: (t) => t.reduce((s, x) => s + x.amount, 0) >= 500,
  },
  {
    key: "sub_hoarder",
    name: "Sub Hoarder",
    emoji: "📱",
    description: "Spent $30+ on subscriptions",
    check: (t) => t.filter(x => x.category === "Subscriptions").reduce((s, x) => s + x.amount, 0) >= 30,
  },
  {
    key: "mood_eater",
    name: "Mood Eater",
    emoji: "🍕",
    description: "Spent $80+ on food while emotional",
    check: (t) => t.filter(x => x.category === "Food" && x.mood !== "happy").reduce((s, x) => s + x.amount, 0) >= 80,
  },
  {
    key: "first_roast",
    name: "First Roasted",
    emoji: "🔥",
    description: "Got your first roast",
    check: () => true, // awarded manually on first roast
  },
];

export function getEarnedBadges(transactions: Transaction[]): BadgeDef[] {
  return BADGE_DEFINITIONS.filter(b => b.key !== "first_roast" && b.check(transactions));
}

export function calculateWeeklyScore(totalSpend: number, transactionCount: number, topMoodIsNegative: boolean): number {
  // Higher score = worse week (0 = perfect, 100 = disaster)
  let score = 0;
  if (totalSpend > 1000) score += 40;
  else if (totalSpend > 500) score += 30;
  else if (totalSpend > 200) score += 20;
  else if (totalSpend > 100) score += 10;

  if (transactionCount > 20) score += 30;
  else if (transactionCount > 10) score += 20;
  else if (transactionCount > 5) score += 10;

  if (topMoodIsNegative) score += 30;

  return Math.min(score, 100);
}

export function getScoreLabel(score: number): { label: string; color: string; emoji: string } {
  if (score >= 80) return { label: "Financial Disaster", color: "text-red-400", emoji: "💀" };
  if (score >= 60) return { label: "Rough Week", color: "text-orange-400", emoji: "😬" };
  if (score >= 40) return { label: "Could Be Worse", color: "text-yellow-400", emoji: "😅" };
  if (score >= 20) return { label: "Not Bad", color: "text-blue-400", emoji: "😊" };
  return { label: "Budget Hero", color: "text-green-400", emoji: "🏆" };
}
