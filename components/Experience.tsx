"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import WaveCanvas, { type Counts, type Progress } from "./WaveCanvas";
import Archive from "./Archive";
import BadgeOverlay from "./BadgeOverlay";
import MorseEgg from "./MorseEgg";
import Quiz from "./Quiz";
import { CHAPTERS } from "@/lib/chapters";
import { playBurst, playFanfare, setAudioEnabled, setAudioScene } from "@/lib/audio";
import { downloadBadgeCard } from "@/lib/sharecard";
import { shareSite } from "@/lib/share";
import { ACHIEVEMENTS, getUnlocked, unlock } from "@/lib/achievements";

const LS_KEY = "dbc:connected";
const pad = (n: number) => String(n).padStart(2, "0");

export default function Experience() {
  const total = CHAPTERS.length;
  const screenCount = total + 4;

  const progressRef = useRef<Progress>({ scene: 0, t: 0 });
  const countsRef = useRef<Counts>({ total: 0, mine: 0 });
  const burstRef = useRef<{ scene: number; at: number } | null>(null);
  const screenRefs = useRef<(HTMLElement | null)[]>([]);
  const indexRef = useRef(0);
  const animRef = useRef<number | null>(null);
  const lockRef = useRef(false);
  const ignoreUntilRef = useRef(0);

  const [active, setActive] = useState(0);
  const [connected, setConnected] = useState<boolean[]>(() => CHAPTERS.map(() => false));
  const [soundOn, setSoundOn] = useState(false);
  const [serial, setSerial] = useState("No.0000");
  const [badgeOpen, setBadgeOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [ach, setAch] = useState<string[]>([]);

  const connectedRef = useRef(connected);
  connectedRef.current = connected;
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;
  const activeRef = useRef(active);
  activeRef.current = active;
  const mine = connected.filter(Boolean).length;
  countsRef.current = { total: mine, mine };

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        const arr: unknown = JSON.parse(raw);
        if (Array.isArray(arr)) {
          setConnected(CHAPTERS.map((_, i) => arr.includes(i)));
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      let s = localStorage.getItem("dbc:serial");
      if (!s) {
        s = `No.${Math.floor(1000 + Math.random() * 9000)}`;
        localStorage.setItem("dbc:serial", s);
      }
      setSerial(s);
    } catch {}
  }, []);

  useEffect(() => {
    let timer = 0;
    const onToast = (e: Event) => {
      const text = (e as CustomEvent<string>).detail;
      if (!text) return;
      setToast(text);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setToast(null), 2800);
    };
    window.addEventListener("dbc:toast", onToast);
    return () => {
      window.removeEventListener("dbc:toast", onToast);
      window.clearTimeout(timer);
    };
  }, []);


  useEffect(() => {
    setAch(getUnlocked());
    const onAch = () => setAch(getUnlocked());
    window.addEventListener("dbc:ach", onAch);
    return () => window.removeEventListener("dbc:ach", onAch);
  }, []);

  useEffect(() => {
    if (active === screenCount - 1 && soundRef.current) unlock("listener");
  }, [active, screenCount]);

  const applyIndex = useCallback((idx: number) => {
    const i = Math.max(0, Math.min(screenCount - 1, idx));
    indexRef.current = i;
    setActive(i);
    progressRef.current = { scene: Math.min(i, total), t: 0 };
    return i;
  }, [screenCount, total]);

  const snapTo = useCallback((target: number) => {
    const i = applyIndex(target);
    const el = screenRefs.current[i];
    const top = el ? el.offsetTop : i * window.innerHeight;
    if (animRef.current) window.cancelAnimationFrame(animRef.current);
    const from = window.scrollY;
    const dist = top - from;
    if (Math.abs(dist) < 2) {
      window.scrollTo(0, top);
      return;
    }
    const dur = Math.min(1100, Math.max(520, 420 + Math.abs(dist) * 0.35));
    const t0 = performance.now();
    lockRef.current = true;
    const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / dur);
      window.scrollTo(0, from + dist * ease(p));
      if (p < 1) {
        animRef.current = window.requestAnimationFrame(step);
      } else {
        animRef.current = null;
        window.scrollTo(0, top);
        lockRef.current = false;
        ignoreUntilRef.current = performance.now() + 260;
      }
    };
    animRef.current = window.requestAnimationFrame(step);
  }, [applyIndex]);

  useEffect(() => {
    const onScroll = () => {
      if (animRef.current) return;
      const vh = window.innerHeight || 1;
      const idx = Math.round(window.scrollY / vh);
      if (idx !== indexRef.current) applyIndex(idx);
      const target = indexRef.current * vh;
      if (Math.abs(window.scrollY - target) > 2) window.scrollTo(0, target);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [applyIndex]);

  useEffect(() => {
    let acc = 0;
    let last = 0;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      if (document.body.dataset.modal === "1") return;
      e.preventDefault();
      const now = performance.now();
      let d = e.deltaY;
      if (e.deltaMode === 1) d *= 16;
      else if (e.deltaMode === 2) d *= window.innerHeight;
      if (now - last > 220) acc = 0;
      last = now;
      if (lockRef.current || now < ignoreUntilRef.current) {
        acc = 0;
        return;
      }
      acc += d;
      if (Math.abs(acc) >= 24) {
        const dir = acc > 0 ? 1 : -1;
        acc = 0;
        snapTo(indexRef.current + dir);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (document.body.dataset.modal === "1") return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.key === " " && t && t.tagName === "BUTTON") return;
      if (e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey)) {
        e.preventDefault();
        snapTo(indexRef.current + 1);
      } else if (e.key === "ArrowUp" || e.key === "PageUp" || (e.key === " " && e.shiftKey)) {
        e.preventDefault();
        snapTo(indexRef.current - 1);
      } else if (e.key === "Home") {
        e.preventDefault();
        snapTo(0);
      } else if (e.key === "End") {
        e.preventDefault();
        snapTo(screenCount - 1);
      }
    };
    let touchY = 0;
    let touching = false;
    const onTouchStart = (e: TouchEvent) => {
      if (document.body.dataset.modal === "1") return;
      if (e.touches.length !== 1) return;
      touchY = e.touches[0].clientY;
      touching = true;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (touching && e.cancelable) e.preventDefault();
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (!touching) return;
      touching = false;
      const endY = e.changedTouches[0]?.clientY ?? touchY;
      const dy = touchY - endY;
      if (Math.abs(dy) > 42) snapTo(indexRef.current + (dy > 0 ? 1 : -1));
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [snapTo, screenCount]);

  useEffect(() => {
    if (soundOn) setAudioScene(Math.min(active, total));
  }, [active, soundOn, total]);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setAudioEnabled(next);
    if (next) setAudioScene(Math.min(activeRef.current, total));
  };

  const connect = (idx: number) => {
    if (connectedRef.current[idx]) return;
    const wasFull = connectedRef.current.every(Boolean);
    const next = connectedRef.current.map((v, i) => (i === idx ? true : v));
    connectedRef.current = next;
    setConnected(next);
    if (!wasFull && next.every(Boolean)) {
      setBadgeOpen(true);
      unlock("signal");
      if (soundRef.current) playFanfare();
    }
    try {
      const ids = next.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
      localStorage.setItem(LS_KEY, JSON.stringify(ids));
    } catch {}
    burstRef.current = { scene: idx + 1, at: performance.now() };
    if (soundRef.current) playBurst();
  };

  const ch = active >= 1 && active <= total ? CHAPTERS[active - 1] : null;

  return (
    <div className="exp">
      <WaveCanvas progressRef={progressRef} countsRef={countsRef} burstRef={burstRef} />

      <header className="hud">
        <div className="hud-brand">
          <span className="hud-mark" aria-hidden="true">◉</span>
          <span className="hud-name">电波长城</span>
          <span className="hud-sub">THE SIGNAL WALL · 1930—2026</span>
        </div>
        <div className="hud-right">
          <span className="hud-chapter">
            {ch
              ? `${pad(active)} / ${pad(total)} · ${ch.year} ${ch.place}`
              : active === 0
                ? "序 · 1930 —— 2026"
                : active === total + 1
                  ? "史料室 · 红色通信档案"
                  : active === total + 2
                    ? "验电室 · 红色通信小考"
                    : "尾声 · 光的长城"}
          </span>
          <button className="hud-btn" type="button" onClick={() => void shareSite()}>分享</button>
          <button className="hud-btn" type="button" onClick={toggleSound} aria-pressed={soundOn}>
            {soundOn ? "声音 开" : "声音 关"}
          </button>
        </div>
      </header>

      <nav className="rail" aria-label="章节导航">
        <button type="button" className={`rail-item rail-hero${active === 0 ? " on" : ""}`} onClick={() => snapTo(0)} aria-label="序章">
          <span className="rail-year">序</span>
          <i className="rail-pip" />
        </button>
        {CHAPTERS.map((item, i) => (
          <button
            key={item.id}
            type="button"
            className={`rail-item${active === i + 1 ? " on" : ""}${connected[i] ? " done" : ""}`}
            onClick={() => snapTo(i + 1)}
            aria-label={`${item.year} ${item.place} ${item.title}`}
          >
            <span className="rail-year">{item.year}</span>
            <i className="rail-pip" />
          </button>
        ))}
        <button type="button" className={`rail-item rail-archive${active === total + 1 ? " on" : ""}`} onClick={() => snapTo(total + 1)} aria-label="史料室">
          <span className="rail-year">史</span>
          <i className="rail-pip" />
        </button>
        <button type="button" className={`rail-item rail-quiz${active === total + 2 ? " on" : ""}`} onClick={() => snapTo(total + 2)} aria-label="答题">
          <span className="rail-year">答</span>
          <i className="rail-pip" />
        </button>
        <button type="button" className={`rail-item rail-end${active === screenCount - 1 ? " on" : ""}`} onClick={() => snapTo(screenCount - 1)} aria-label="尾声">
          <span className="rail-year">终</span>
          <i className="rail-pip" />
        </button>
      </nav>

      <main>
        <section className="panel-section hero" ref={(el) => { screenRefs.current[0] = el; }}>
          <div className="sticky">
            <div className="hero-inner">
              <p className="kicker">一条电波的长城 · 1930 → 2026</p>
              <h1 className="hero-title">电波长城</h1>
              <p className="hero-lead">
                一条电波，从龙冈的寒夜出发，走过雪山、窑洞和弄堂，一直连到今天。
                <br />
                滚动一下，一格格把它点亮。
              </p>
              <button className="scroll-cue" type="button" onClick={() => snapTo(1)}>
                往下走 <span aria-hidden="true">↓</span>
              </button>
              <p className="hero-note">{total} 章 · 大约三分钟 · 打开右上角的声音效果更好</p>
            </div>
          </div>
        </section>

        {CHAPTERS.map((chapter, i) => (
          <section className="panel-section chapter" key={chapter.id} ref={(el) => { screenRefs.current[i + 1] = el; }}>
            <div className="sticky">
              <div className={`chapter-card${i % 2 === 1 ? " right" : ""}`}>
                <div className="chapter-head">
                  <span className="chapter-year">{chapter.year}</span>
                  <span className="chapter-place">{chapter.place}</span>
                  <span className="chapter-no">{pad(i + 1)} / {pad(total)}</span>
                </div>
                <h2 className="chapter-title">{chapter.title}</h2>
                <p className="chapter-body">{chapter.body}</p>
                <p className="chapter-quote">「{chapter.quote}」</p>
                <div className="chapter-tags">
                  {chapter.facts.map((fact) => (
                    <span key={fact}>{fact}</span>
                  ))}
                </div>
                <button
                  className={`connect${connected[i] ? " done" : ""}`}
                  type="button"
                  onClick={() => void connect(i)}
                  disabled={connected[i]}
                >
                  {connected[i] ? "✓ 这段电波已接通" : chapter.connect}
                </button>
              </div>
            </div>
          </section>
        ))}

        <section className="panel-section archive" ref={(el) => { screenRefs.current[total + 1] = el; }}>
          <div className="sticky">
            <Archive />
          </div>
        </section>

        <section className="panel-section quiz" ref={(el) => { screenRefs.current[total + 2] = el; }}>
          <div className="sticky">
            <Quiz />
          </div>
        </section>

        <section className="outro" ref={(el) => { screenRefs.current[screenCount - 1] = el; }}>
          <div className="outro-inner">
            <p className="kicker">光的长城 · 此刻</p>
            <h2 className="outro-title">{mine >= total ? "光的长城" : mine > 0 ? `你点亮了 ${mine} 段` : "等第一束电波"}</h2>
            <p className="outro-sub">
              你接通了 <strong>{mine} / {total}</strong> 段。
              {mine >= total ? " 长城为你亮起。" : mine > 0 ? " 还差几段，继续往下走。" : " 往下滚，把它们一段段接通。"}
            </p>
            {mine >= total && (
              <div className="badge-card">
                <button type="button" className="badge-medal" aria-label="查看通信兵徽章" onClick={() => setBadgeOpen(true)}>★</button>
                <div className="badge-text">
                  <p className="badge-title">通信兵徽章</p>
                  <p className="badge-sub">{total} 段电波全部接通 · {serial}</p>
                </div>
                <button className="connect badge-btn" type="button" onClick={() => downloadBadgeCard({ serial, total })}>保存徽章图 ⤓</button>
              </div>
            )}
            <div className="outro-actions">
              <button className="connect" type="button" onClick={() => snapTo(0)}>回到开头 ↑</button>
            </div>
            <div className="outro-panels">
              <div className="panel ach-wall" aria-label="成就墙">
                <div className="board-head">
                  <span className="board-title">成就墙</span>
                  <span className="board-sub">{ach.length} / {ACHIEVEMENTS.length}</span>
                </div>
                <ul className="ach-list">
                  {ACHIEVEMENTS.map((a) => {
                    const got = ach.includes(a.id);
                    return (
                      <li key={a.id} className={`ach-chip${got ? " got" : ""}`} title={a.desc}>
                        <span className="ach-mark" aria-hidden="true">{got ? a.mark : "?"}</span>
                        <span className="ach-name">{a.name}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>
          <footer className="foot">电波长城 · 1930 → 今天 · 每一段都没有断<span className="foot-hint"> · 彩蛋：敲 morse</span></footer>
        </section>
      </main>
      {badgeOpen && <BadgeOverlay serial={serial} total={total} onClose={() => setBadgeOpen(false)} />}
      <MorseEgg />
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
