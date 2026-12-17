import { shareCanvas } from "@/lib/share";

type Ctx = CanvasRenderingContext2D;

function make(w: number, h: number) {
  const cvs = document.createElement("canvas");
  cvs.width = w;
  cvs.height = h;
  const c = cvs.getContext("2d");
  if (!c) throw new Error("canvas unavailable");
  return { cvs, c };
}

function frame(c: Ctx, w: number, h: number) {
  const bg = c.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#080404");
  bg.addColorStop(0.55, "#1e0b09");
  bg.addColorStop(1, "#090404");
  c.fillStyle = bg;
  c.fillRect(0, 0, w, h);
  const rg = c.createRadialGradient(w / 2, h * 0.34, 0, w / 2, h * 0.34, h * 0.62);
  rg.addColorStop(0, "rgba(214, 58, 42, 0.30)");
  rg.addColorStop(1, "rgba(214, 58, 42, 0)");
  c.fillStyle = rg;
  c.fillRect(0, 0, w, h);
  c.strokeStyle = "rgba(240, 180, 88, 0.45)";
  c.lineWidth = 2;
  c.strokeRect(26, 26, w - 52, h - 52);
  c.strokeStyle = "rgba(240, 180, 88, 0.18)";
  c.lineWidth = 1;
  c.strokeRect(38, 38, w - 76, h - 76);
}

function centerText(c: Ctx, text: string, x: number, y: number, font: string, color: string) {
  c.font = font;
  c.fillStyle = color;
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.fillText(text, x, y);
}

function star(c: Ctx, cx: number, cy: number, r: number, color: string) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.42;
    const px = cx + Math.cos(ang) * rr;
    const py = cy + Math.sin(ang) * rr;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
  c.fillStyle = color;
  c.fill();
}

function today(): string {
  const d = new Date();
  const p = (x: number) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function download(cvs: HTMLCanvasElement, filename: string) {
  const a = document.createElement("a");
  a.href = cvs.toDataURL("image/png");
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

const SERIF = '"Noto Serif SC", "Songti SC", "SimSun", serif';
const SANS = '"Noto Sans SC", "Microsoft YaHei", sans-serif';
const MONO = '"Cascadia Mono", "Consolas", "Courier New", monospace';

export type QuizCardData = { score: number; correct: number; total: number; seconds: number; name: string; mode?: "classic" | "timed" };

export function buildQuizCard(d: QuizCardData): HTMLCanvasElement {
  const W = 640, H = 880;
  const { cvs, c } = make(W, H);
  frame(c, W, H);
  centerText(c, d.mode === "timed" ? "电波长城 · 60 秒挑战" : "电波长城 · 红色通信小考", W / 2, 120, `500 20px ${MONO}`, "rgba(240,180,88,0.75)");
  centerText(c, String(d.score), W / 2, 400, `900 220px ${SERIF}`, "#f0b458");
  centerText(c, "/ 100", W / 2, 452, `600 26px ${MONO}`, "rgba(244,232,210,0.55)");
  centerText(c, d.mode === "timed" ? `答对 ${d.correct} 题 · 用时 ${d.seconds} 秒` : `答对 ${d.correct} / ${d.total} 题 · 用时 ${d.seconds} 秒`, W / 2, 530, `600 26px ${SANS}`, "#f4e8d2");
  centerText(c, `呼号 · ${d.name}`, W / 2, 604, `600 24px ${SANS}`, "rgba(240,180,88,0.9)");
  c.strokeStyle = "rgba(240,180,88,0.3)";
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(W / 2 - 150, 652);
  c.lineTo(W / 2 + 150, 652);
  c.stroke();
  centerText(c, "红色电波 · 1930 → 2026", W / 2, 700, `500 18px ${MONO}`, "rgba(244,232,210,0.45)");
  centerText(c, today(), W / 2, 792, `500 18px ${MONO}`, "rgba(244,232,210,0.35)");
  return cvs;
}

export function downloadQuizCard(d: QuizCardData) {
  const cvs = buildQuizCard(d);
  download(cvs, `${d.mode === "timed" ? "电波长城-限时挑战" : "电波长城-成绩"}-${d.score}.png`);
}

export async function shareQuizCard(d: QuizCardData) {
  const cvs = buildQuizCard(d);
  const label = d.mode === "timed" ? "限时挑战" : "红色通信小考";
  return shareCanvas(cvs, `${d.mode === "timed" ? "电波长城-限时挑战" : "电波长城-成绩"}-${d.score}.png`, `电波长城 · ${label}`, `我在电波长城${label}拿了 ${d.score} 分，来试试？`);
}

export function buildBadgeCard(d: { serial: string; total?: number }): HTMLCanvasElement {
  const W = 640, H = 880;
  const { cvs, c } = make(W, H);
  frame(c, W, H);
  centerText(c, "电波长城 · 通信兵徽章", W / 2, 120, `500 20px ${MONO}`, "rgba(240,180,88,0.75)");
  c.save();
  c.translate(W / 2, 340);
  c.beginPath();
  c.arc(0, 0, 132, 0, Math.PI * 2);
  c.strokeStyle = "rgba(240,180,88,0.75)";
  c.lineWidth = 4;
  c.stroke();
  c.beginPath();
  c.arc(0, 0, 112, 0, Math.PI * 2);
  c.strokeStyle = "rgba(240,180,88,0.3)";
  c.lineWidth = 2;
  c.stroke();
  star(c, 0, 0, 78, "#f0b458");
  c.restore();
  centerText(c, "通 信 兵", W / 2, 570, `900 64px ${SERIF}`, "#f8ecd7");
  centerText(c, `${d.total ?? 10} 段电波，全部接通`, W / 2, 630, `600 24px ${SANS}`, "rgba(244,232,210,0.72)");
  centerText(c, d.serial, W / 2, 706, `600 24px ${MONO}`, "rgba(240,180,88,0.9)");
  centerText(c, today(), W / 2, 792, `500 18px ${MONO}`, "rgba(244,232,210,0.35)");
  return cvs;
}

export function downloadBadgeCard(d: { serial: string; total?: number }) {
  download(buildBadgeCard(d), `电波长城-通信兵徽章-${d.serial.replace(/[^0-9A-Za-z]/g, "")}.png`);
}

export async function shareBadgeCard(d: { serial: string; total?: number }) {
  const cvs = buildBadgeCard(d);
  return shareCanvas(cvs, `电波长城-通信兵徽章-${d.serial.replace(/[^0-9A-Za-z]/g, "")}.png`, "电波长城 · 通信兵徽章", `${d.total ?? 10} 段电波全部接通，我拿到了通信兵徽章。`);
}
