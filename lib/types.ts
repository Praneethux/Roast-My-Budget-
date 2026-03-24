export type Mood = "happy" | "sad" | "stressed" | "bored" | "anxious" | "celebratory";
export type ToneMode = "SOFT" | "SAVAGE" | "MOTIVATIONAL";

export interface Transaction {
  id: string;
  category: string;
  amount: number;
  mood: Mood;
  note?: string;
  created_at: string;
  user_id?: string;
}

export interface RoastInput {
  total_spend: number;
  top_categories: { name: string; amount: number }[];
  mood_spending: { mood: string; amount: number }[];
  biggest_waste_category: string;
  weekly_trend: "up" | "down" | "flat";
  notes_summary: string;
  tone_mode: ToneMode;
  currency?: string;
}

export interface RoastRecord {
  id: string;
  roast_text: string;
  tone_mode: string;
  total_spend: number;
  created_at: string;
}

export interface Notification {
  id: string;
  message: string;
  type: string;
  read: boolean;
  created_at: string;
}
