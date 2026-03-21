export interface GameDef {
  key: string;
  name: string;
  emoji: string;
  description: string;
  unlockRequirement: string;
  requiredChallenges: number; // number of completed savings challenges needed
}

export const GAMES: GameDef[] = [
  {
    key: "spin_wheel",
    name: "Spin the Wheel",
    emoji: "🎰",
    description: "Spin to unlock a weekly savings challenge",
    unlockRequirement: "Complete 1 savings challenge",
    requiredChallenges: 1,
  },
  {
    key: "swipe_save",
    name: "Swipe to Save",
    emoji: "🃏",
    description: "Tinder-style keep or cut your subscriptions",
    unlockRequirement: "Complete 2 savings challenges",
    requiredChallenges: 2,
  },
  {
    key: "spend_or_save",
    name: "Spend or Save?",
    emoji: "💸",
    description: "Fast decisions under pressure — buy or skip?",
    unlockRequirement: "Complete 2 savings challenges",
    requiredChallenges: 2,
  },
  {
    key: "budget_memory",
    name: "Budget Memory",
    emoji: "🧠",
    description: "Match spending categories — train your financial memory",
    unlockRequirement: "Complete 3 savings challenges",
    requiredChallenges: 3,
  },
  {
    key: "budget_puzzle",
    name: "Budget Puzzle",
    emoji: "🧩",
    description: "Unscramble spending categories to reveal your score",
    unlockRequirement: "Complete 4 savings challenges",
    requiredChallenges: 4,
  },
  {
    key: "budget_blaster",
    name: "Budget Blaster",
    emoji: "🎯",
    description: "Shoot the bad spending habits — Space Invaders style",
    unlockRequirement: "Complete 5 savings challenges",
    requiredChallenges: 5,
  },
];

export function getUnlockedGames(completedChallenges: number): string[] {
  return GAMES.filter(g => completedChallenges >= g.requiredChallenges).map(g => g.key);
}
