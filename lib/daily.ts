import { QUIZ } from "@/lib/quiz";

export type DailyQuestion = {
  date: string;
  q: string;
  options: string[];
  answer: number;
  note: string;
  answerText: string;
};

export function todayStr(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Shanghai" });
}

function hash(s: string): number {
  let x = 2166136261;
  for (let i = 0; i < s.length; i++) {
    x ^= s.charCodeAt(i);
    x = Math.imul(x, 16777619);
  }
  return x >>> 0;
}

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function perm(n: number, seed: number): number[] {
  const rnd = mulberry(seed);
  const arr = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function dailyQuestion(date: string = todayStr()): DailyQuestion {
  const qi = hash("q:" + date) % QUIZ.length;
  const q = QUIZ[qi];
  const order = perm(q.options.length, hash("o:" + date));
  return {
    date,
    q: q.q,
    options: order.map((i) => q.options[i]),
    answer: order.indexOf(q.answer),
    note: q.note,
    answerText: q.options[q.answer]
  };
}
