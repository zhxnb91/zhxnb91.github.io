"use client";

import { useEffect, useRef, useState } from "react";
import { QUIZ } from "@/lib/quiz";
import { dailyQuestion, todayStr, type DailyQuestion } from "@/lib/daily";
import { downloadQuizCard, shareQuizCard } from "@/lib/sharecard";
import { unlock } from "@/lib/achievements";

type PlayQuestion = { q: string; options: string[]; answer: number; note: string };
type Result = { score: number; correct: number; total: number; durationMs: number };
type Mode = "classic" | "timed";
type DailyState = { last: string; streak: number; done: string; correct: boolean; note?: string; answerText?: string };

const LS_NAME = "dbc:quizName";
const LS_BEST = "dbc:quizBest";
const LS_BEST_TIMED = "dbc:quizBestTimed";
const LS_DAILY = "dbc:daily";
const TIMED_MS = 60000;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function yesterdayOf(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() - 1);
  return dt.toISOString().slice(0, 10);
}

function timedScore(questions: PlayQuestion[], answers: number[]): number {
  let streak = 0;
  let score = 0;
  answers.forEach((a, i) => {
    if (a === questions[i]?.answer) {
      streak += 1;
      score += 10 + Math.min(10, (streak - 1) * 2);
    } else {
      streak = 0;
    }
  });
  return score;
}

function timedCombo(questions: PlayQuestion[], answers: number[]): number {
  let streak = 0;
  for (let i = 0; i < answers.length; i++) {
    if (answers[i] === questions[i]?.answer) streak += 1;
    else streak = 0;
  }
  return streak;
}

export default function Quiz() {
  const [phase, setPhase] = useState<"idle" | "playing" | "done">("idle");
  const [mode, setMode] = useState<Mode>("classic");
  const [questions, setQuestions] = useState<PlayQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [name, setName] = useState("");
  const [best, setBest] = useState<{ classic: number | null; timed: number | null }>({ classic: null, timed: null });
  const [deadline, setDeadline] = useState(0);
  const [clock, setClock] = useState(TIMED_MS);
  const [daily, setDaily] = useState<DailyQuestion | null>(null);
  const [dailySt, setDailySt] = useState<DailyState | null>(null);

  const finishingRef = useRef(false);
  const modeRef = useRef<Mode>("classic");
  const answersRef = useRef<number[]>([]);
  const questionsRef = useRef<PlayQuestion[]>([]);
  const phaseRef = useRef(phase);
  const startedAtRef = useRef(0);
  phaseRef.current = phase;

  useEffect(() => {
    try {
      const n = localStorage.getItem(LS_NAME);
      if (n) setName(n);
      const b = localStorage.getItem(LS_BEST);
      const bt = localStorage.getItem(LS_BEST_TIMED);
      setBest({
        classic: b !== null && Number.isFinite(Number(b)) ? Number(b) : null,
        timed: bt !== null && Number.isFinite(Number(bt)) ? Number(bt) : null
      });
      const raw = localStorage.getItem(LS_DAILY);
      if (raw) setDailySt(JSON.parse(raw) as DailyState);
    } catch {}
    setDaily(dailyQuestion(todayStr()));
  }, []);

  const finish = () => {
    if (finishingRef.current) return;
    finishingRef.current = true;
    const finalAnswers = answersRef.current;
    const qs = questionsRef.current;
    const m = modeRef.current;
    let correct = 0;
    let score = 0;
    if (m === "timed") {
      let streak = 0;
      finalAnswers.forEach((a, i) => {
        if (a === qs[i]?.answer) {
          streak += 1;
          correct += 1;
          score += 10 + Math.min(10, (streak - 1) * 2);
        } else {
          streak = 0;
        }
      });
    } else {
      qs.forEach((q, i) => { if (finalAnswers[i] === q.answer) correct += 1; });
      score = correct * 10;
    }
    const durationMs = Math.max(0, Date.now() - startedAtRef.current);
    const r: Result = { score, correct, total: qs.length, durationMs };
    setResult(r);
    setPhase("done");
    if (m === "timed") {
      unlock("sprinter");
      setBest((prev) => {
        const nb = prev.timed === null || r.score > prev.timed ? r.score : prev.timed;
        try { localStorage.setItem(LS_BEST_TIMED, String(nb)); } catch {}
        return { ...prev, timed: nb };
      });
    } else {
      if (r.score === 100) unlock("perfect");
      setBest((prev) => {
        const nb = prev.classic === null || r.score > prev.classic ? r.score : prev.classic;
        try { localStorage.setItem(LS_BEST, String(nb)); } catch {}
        return { ...prev, classic: nb };
      });
    }
    window.setTimeout(() => { finishingRef.current = false; }, 0);
  };

  useEffect(() => {
    if (phase !== "playing" || mode !== "timed") return;
    const timer = window.setInterval(() => {
      const left = deadline - Date.now();
      setClock(left);
      if (left <= 0) {
        window.clearInterval(timer);
        finish();
      }
    }, 150);
    return () => window.clearInterval(timer);
  }, [phase, mode, deadline]);

  const start = (m: Mode) => {
    const ids = shuffle([...QUIZ.keys()]);
    const chosen = m === "timed" ? ids : ids.slice(0, Math.min(10, QUIZ.length));
    const qs: PlayQuestion[] = chosen.map((id) => {
      const q = QUIZ[id];
      const order = shuffle([...q.options.keys()]);
      return { q: q.q, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer), note: q.note };
    });
    modeRef.current = m;
    answersRef.current = [];
    questionsRef.current = qs;
    finishingRef.current = false;
    startedAtRef.current = Date.now();
    setMode(m);
    setQuestions(qs);
    setIdx(0);
    setAnswers([]);
    setPicked(null);
    setResult(null);
    setSubmitError("");
    if (m === "timed") {
      setDeadline(Date.now() + TIMED_MS);
      setClock(TIMED_MS);
    }
    setPhase("playing");
  };

  const q = questions[idx];

  const pick = (option: number) => {
    if (picked !== null) return;
    setPicked(option);
    const next = [...answersRef.current];
    next[idx] = option;
    answersRef.current = next;
    setAnswers(next);
    if (mode === "timed") {
      const cur = idx;
      window.setTimeout(() => {
        if (phaseRef.current !== "playing") return;
        if (cur + 1 >= questionsRef.current.length) finish();
        else {
          setIdx(cur + 1);
          setPicked(null);
        }
      }, 180);
    }
  };

  const next = () => {
    if (idx + 1 < questions.length) {
      setIdx(idx + 1);
      setPicked(null);
      return;
    }
    finish();
  };

  const answerDaily = (option: number) => {
    if (!daily) return;
    const correct = option === daily.answer;
    const st0: DailyState = dailySt ?? { last: "", streak: 0, done: "", correct: false };
    let rec: DailyState;
    if (correct) {
      const streak = st0.last === yesterdayOf(daily.date) ? st0.streak + 1 : 1;
      rec = { last: daily.date, streak, done: daily.date, correct: true, note: daily.note, answerText: daily.answerText };
      unlock("daily");
    } else {
      rec = { last: "", streak: 0, done: daily.date, correct: false, note: daily.note, answerText: daily.answerText };
    }
    setDailySt(rec);
    try { localStorage.setItem(LS_DAILY, JSON.stringify(rec)); } catch {}
  };

  const liveScore = mode === "timed" ? timedScore(questions, answers) : answers.reduce((s, a, i) => s + (a === questions[i]?.answer ? 10 : 0), 0);
  const combo = mode === "timed" ? timedCombo(questions, answers) : 0;
  const seconds = result ? Math.max(1, Math.round(result.durationMs / 1000)) : 0;
  const leftSec = Math.max(0, Math.ceil(clock / 1000));
  const answeredToday = !!daily && !!dailySt && dailySt.done === daily.date;
  const activeStreak = !dailySt || !daily ? 0 : dailySt.last === daily.date || dailySt.last === yesterdayOf(daily.date) ? dailySt.streak : 0;
  const cardName = name.trim() || "无名报务员";

  return (
    <div className="quiz-wrap">
      <div className="panel quiz-card">
        {phase === "idle" && (
          <>
            <p className="quiz-kicker">STATION 09 · 验电室</p>
            <h2 className="quiz-title">红色通信小考</h2>
            <p className="quiz-lead">两种玩法：普通场随机抽 10 题，每题 10 分；60 秒挑战抢答，连击越高单题加分越多。成绩只存在这台设备上。</p>
            <div className="quiz-modes">
              <button className="mode-btn" type="button" onClick={() => start("classic")}>
                <span className="mode-name">普通场</span>
                <span className="mode-desc">10 题 · 满分 100{best.classic !== null ? ` · 最好 ${best.classic}` : ""}</span>
              </button>
              <button className="mode-btn" type="button" onClick={() => start("timed")}>
                <span className="mode-name">60 秒挑战</span>
                <span className="mode-desc">抢答 · 连击加分{best.timed !== null ? ` · 最好 ${best.timed}` : ""}</span>
              </button>
            </div>
            {daily && (
              <div className="daily-box">
                <div className="daily-head">
                  <span className="daily-kicker">每日一题 · {daily.date}</span>
                  <span className="daily-streak">已连对 {activeStreak} 天</span>
                </div>
                {answeredToday && dailySt ? (
                  <>
                    <p className={`daily-result ${dailySt.correct ? "ok" : "no"}`}>
                      {dailySt.correct ? "答对了。" : "答错了。"}{dailySt.note}</p>
                    {!dailySt.correct && dailySt.answerText && <p className="daily-answer">正确答案：{dailySt.answerText}</p>}
                    <p className="daily-next">明天再来，连对天数接着涨。</p>
                  </>
                ) : (
                  <>
                    <p className="daily-q">{daily.q}</p>
                    <div className="daily-opts">
                      {daily.options.map((opt, i) => (
                        <button key={opt} type="button" className="daily-opt" onClick={() => answerDaily(i)}>
                          <span className="daily-key">{String.fromCharCode(65 + i)}</span>{opt}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </>
        )}

        {phase === "playing" && q && (
          <>
            <div className="quiz-head">
              {mode === "timed" ? (
                <span className={`quiz-clock${leftSec <= 10 ? " low" : ""}`}>⏱ {leftSec} 秒</span>
              ) : (
                <span>第 {idx + 1} / {questions.length} 题</span>
              )}
              <span className="quiz-score">得分 {liveScore}{mode === "timed" && combo >= 2 ? ` · 连击 ×${combo}` : ""}</span>
            </div>
            <div className="quiz-bar"><i style={{ width: mode === "timed" ? `${Math.max(0, Math.min(100, (clock / TIMED_MS) * 100))}%` : `${((idx + (picked !== null ? 1 : 0)) / questions.length) * 100}%` }} /></div>
            <h2 className="quiz-q">{q.q}</h2>
            <div className="quiz-options">
              {q.options.map((opt, i) => {
                const cls = picked === null ? "" : i === q.answer ? " right" : picked === i ? " wrong" : " dim";
                return (
                  <button key={opt} type="button" className={`quiz-opt${cls}`} onClick={() => pick(i)} disabled={picked !== null}>
                    <span className="quiz-key">{String.fromCharCode(65 + i)}</span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
            {picked !== null && mode === "classic" && (
              <div className={`quiz-feedback ${picked === q.answer ? "ok" : "no"}`}>
                <p>{picked === q.answer ? "答对了。" : "答错了。"}{q.note}</p>
                <button className="btn-quiz" type="button" onClick={next}>
                  {idx + 1 < questions.length ? "下一题 ▸" : "看成绩 ▸"}
                </button>
              </div>
            )}
          </>
        )}

        {phase === "done" && result && (
          <>
            <p className="quiz-kicker">{mode === "timed" ? "60 秒挑战 · 成绩单" : "成绩单"}</p>
            <div className="quiz-final">
              <span className="quiz-final-num">{result.score}</span>
              <span className="quiz-final-unit">{mode === "timed" ? "分" : "/ 100"}</span>
            </div>
            <p className="quiz-lead">
              {mode === "timed" ? `答对 ${result.correct} 题` : `答对 ${result.correct} / ${result.total} 题`} · 用时 {seconds} 秒
            </p>
            <div className="quiz-submit">
              <input
                className="quiz-name"
                value={name}
                onChange={(e) => { const v = e.target.value.slice(0, 8); setName(v); try { localStorage.setItem(LS_NAME, v); } catch {} }}
                maxLength={8}
                placeholder="留个呼号印在成绩图上（最多 8 字）"
                aria-label="呼号"
              />
            </div>
            {submitError && <p className="quiz-error">{submitError}</p>}
            <div className="quiz-actions">
              <button
                className="quiz-share"
                type="button"
                onClick={() => downloadQuizCard({ score: result.score, correct: result.correct, total: result.total, seconds, name: cardName, mode })}
              >保存成绩图 ⤓</button>
              <button
                className="quiz-share"
                type="button"
                onClick={() => void shareQuizCard({ score: result.score, correct: result.correct, total: result.total, seconds, name: cardName, mode })}
              >分享成绩 ↗</button>
              <button className="quiz-again" type="button" onClick={() => start(mode)}>再来一次 ↻</button>
            </div>
          </>
        )}
      </div>

      <div className="panel board">
        <div className="board-head">
          <span className="board-title">我的纪录</span>
          <span className="board-sub">本机 · 不上传</span>
        </div>
        <ul className="record-list">
          <li><span>普通场最好成绩</span><span className="record-val">{best.classic !== null ? `${best.classic} 分` : "—"}</span></li>
          <li><span>60 秒挑战最好成绩</span><span className="record-val">{best.timed !== null ? `${best.timed} 分` : "—"}</span></li>
          <li><span>每日一题连对</span><span className="record-val">{activeStreak} 天</span></li>
          <li><span>题库</span><span className="record-val">{QUIZ.length} 题</span></li>
        </ul>
        <p className="board-empty record-note">免费静态版：成绩、徽章、进度都只存在这台设备的浏览器里，不上传服务器。</p>
      </div>
    </div>
  );
}
