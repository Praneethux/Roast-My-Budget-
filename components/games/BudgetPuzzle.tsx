"use client";
import { useState, useEffect } from "react";

const WORD_POOL = [
  "BUDGET","SAVINGS","EXPENSE","INCOME","INVEST","CREDIT",
  "DEBIT","WALLET","PAYMENT","INVOICE","BALANCE","CASHFLOW",
  "MORTGAGE","PENSION","DIVIDEND","INTEREST","COMPOUND","INFLATION",
  "PORTFOLIO","RETIREMENT","FRUGAL","SPLURGE","IMPULSE","REFUND",
  "SUBSCRIPTION","INSURANCE","TAXATION","PROPERTY","COMMODITY","CURRENCY",
  "EXCHANGE","DEPOSIT","WITHDRAW","TRANSFER","OVERDRAFT","DISCOUNT",
  "CASHBACK","LOYALTY","PREMIUM","FREEMIUM","REVENUE","PROFIT",
  "DEFICIT","SURPLUS","EQUITY","LIABILITY","ASSET","CAPITAL"
];

function getRandomWords(): string[] {
  return [...WORD_POOL].sort(() => Math.random() - 0.5).slice(0, 4);
}

function scrambleWord(word: string): string {
  let arr = word.split("");
  if (arr.length < 2) return word;
  do {
    arr = [...arr].sort(() => Math.random() - 0.5);
  } while (arr.join("") === word);
  return arr.join("");
}

interface Letter {
  char: string;
  id: number;
  selected: boolean;
}

interface Props {
  onClose: () => void;
}

export default function BudgetPuzzle({ onClose }: Props) {
  const [currentWords, setCurrentWords] = useState<string[]>(() => getRandomWords());
  const [wordIdx, setWordIdx] = useState(0);
  const [letters, setLetters] = useState<Letter[]>([]);
  const [answer, setAnswer] = useState<{ char: string; id: number }[]>([]);
  const [solved, setSolved] = useState<boolean[]>([false, false, false, false]);
  const [shake, setShake] = useState(false);
  const [score, setScore] = useState(0);

  useEffect(() => {
    resetWord();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wordIdx, currentWords]);

  function resetWord() {
    const word = currentWords[wordIdx];
    const scrambled = scrambleWord(word);
    const chars = scrambled.split("").map((char, i) => ({ char, id: i, selected: false }));
    setLetters(chars);
    setAnswer([]);
  }

  function handleSolvedWord() {
    const newSolved = [...solved];
    newSolved[wordIdx] = true;
    setSolved(newSolved);
    setScore(prev => prev + 10);

    const allSolved = newSolved.every(s => s);
    if (allSolved) {
      const nextWords = getRandomWords();
      setCurrentWords(nextWords);
      setSolved([false, false, false, false]);
      setWordIdx(0);
    } else {
      setWordIdx(prev => prev + 1);
    }
  }

  function selectLetter(letter: Letter) {
    if (letter.selected) return;
    const currentWord = currentWords[wordIdx];
    const newAnswer = [...answer, { char: letter.char, id: letter.id }];
    setAnswer(newAnswer);
    setLetters(prev => prev.map(l => (l.id === letter.id ? { ...l, selected: true } : l)));

    if (newAnswer.length === currentWord.length) {
      const attempt = newAnswer.map(l => l.char).join("");
      if (attempt === currentWord) {
        setTimeout(() => {
          handleSolvedWord();
        }, 350);
      } else {
        setShake(true);
        setTimeout(() => {
          setShake(false);
          resetWord();
        }, 400);
      }
    }
  }

  function removeLetter(idx: number) {
    const removed = answer[idx];
    if (!removed) return;
    setAnswer(prev => prev.filter((_, i) => i !== idx));
    setLetters(prev =>
      prev.map(l => (l.id === removed.id ? { ...l, selected: false } : l))
    );
  }

  const currentWord = currentWords[wordIdx] || "";

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <span className="text-zinc-400 text-sm">
          Word {wordIdx + 1}/4
        </span>
        <span className="text-orange-400 font-bold">Score: {score}</span>
      </div>

      {/* Progress indicators */}
      <div className="flex gap-2 justify-center">
        {currentWords.map((_w, i) => (
          <div
            key={_w + i}
            className={`h-2 flex-1 rounded-full transition-all duration-200 ${
              solved[i]
                ? "bg-green-500"
                : i === wordIdx
                ? "bg-orange-500"
                : "bg-zinc-700"
            }`}
          />
        ))}
      </div>

      {/* Answer boxes */}
      <div
        className={`flex flex-wrap gap-2 justify-center min-h-12 bg-zinc-800 rounded-2xl p-3 ${
          shake ? "animate-bounce" : ""
        }`}
      >
        {Array.from({ length: currentWord.length }).map((_, i) => {
          const filled = !!answer[i];
          return (
            <button
              key={i}
              type="button"
              onClick={() => filled && removeLetter(i)}
              className={`w-9 h-9 rounded-lg text-sm font-black border-2 transition-all duration-150 ${
                filled
                  ? "bg-orange-500 border-orange-400 text-white hover:bg-red-500 hover:border-red-400 hover:scale-110 cursor-pointer"
                  : "bg-zinc-700 border-zinc-600 text-transparent cursor-default"
              }`}
            >
              {answer[i]?.char || "_"}
            </button>
          );
        })}
      </div>

      {/* Scrambled letters */}
      <div className="flex flex-wrap gap-2 justify-center p-3">
        {letters.map(letter => (
          <button
            key={letter.id}
            type="button"
            onClick={() => selectLetter(letter)}
            disabled={letter.selected}
            className={`w-9 h-9 rounded-lg text-sm font-black border-2 transition-all duration-150 ${
              letter.selected
                ? "bg-zinc-800 border-zinc-700 text-zinc-700 cursor-not-allowed"
                : "bg-zinc-700 border-zinc-500 text-white hover:bg-zinc-600 hover:border-orange-400 hover:scale-110 hover:shadow-md hover:shadow-orange-400/20 active:scale-90 cursor-pointer"
            }`}
          >
            {letter.selected ? "" : letter.char}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={resetWord}
          className="flex-1 text-zinc-500 text-sm py-2 rounded-lg transition-all duration-200 hover:text-white hover:bg-zinc-700 active:scale-90 cursor-pointer"
        >
          🔄 Shuffle
        </button>
        <button
          type="button"
          onClick={() => {
            const next = getRandomWords();
            setCurrentWords(next);
            setSolved([false, false, false, false]);
            setWordIdx(0);
            setScore(0);
          }}
          className="flex-1 bg-orange-500 text-white text-sm py-2 rounded-lg transition-all duration-200 hover:bg-orange-600 hover:scale-105 hover:shadow-lg hover:shadow-orange-500/25 active:scale-95 cursor-pointer"
        >
          ✨ New Words
        </button>
      </div>
    </div>
  );
}
