import { toast } from "@/lib/share";

export type Achievement = { id: string; name: string; desc: string; mark: string };

export const ACHIEVEMENTS: Achievement[] = [
  { id: "signal", name: "通信兵", desc: "全部电波都接通，拿到徽章", mark: "★" },
  { id: "perfect", name: "满分王", desc: "红色通信小考答出 100 分", mark: "百" },
  { id: "sprinter", name: "快电键", desc: "完成一次 60 秒挑战", mark: "快" },
  { id: "archivist", name: "史料通", desc: "把史料室的三个标签都翻过", mark: "史" },
  { id: "listener", name: "守听者", desc: "开着声音一路走到尾声", mark: "听" },
  { id: "morse", name: "发报员", desc: "在隐藏发报机上敲出 SOS", mark: "发" },
  { id: "daily", name: "打卡人", desc: "每日一题答对一次", mark: "日" }
];

const KEY = "dbc:ach";

export function getUnlocked(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const arr: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(arr) ? arr.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function unlock(id: string) {
  if (typeof window === "undefined") return;
  const cur = getUnlocked();
  if (cur.includes(id)) return;
  cur.push(id);
  try { localStorage.setItem(KEY, JSON.stringify(cur)); } catch {}
  const a = ACHIEVEMENTS.find((x) => x.id === id);
  toast(`解锁成就「${a?.name ?? id}」${a?.mark ?? ""}`);
  window.dispatchEvent(new CustomEvent("dbc:ach"));
}
