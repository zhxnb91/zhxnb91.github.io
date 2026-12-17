"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ARTIFACTS, PEOPLE, TIMELINE } from "@/lib/archive";
import { unlock } from "@/lib/achievements";

const TABS = ["大事记", "人物志", "馆藏"] as const;
type Shot = { src: string; alt: string; title: string; credit?: string };

export default function Archive() {
  const [tab, setTab] = useState(0);
  const [shotIdx, setShotIdx] = useState<number | null>(null);

  const shots = useMemo<Shot[]>(() => {
    if (tab === 1) {
      return PEOPLE.filter((p) => p.img).map((p) => ({ src: p.img as string, alt: p.imgAlt ?? p.name, title: p.name, credit: p.credit }));
    }
    if (tab === 2) {
      return ARTIFACTS.filter((a) => a.img).map((a) => ({ src: a.img as string, alt: a.imgAlt ?? a.name, title: a.name, credit: a.credit }));
    }
    return [];
  }, [tab]);

  const open = shotIdx !== null ? shots[shotIdx] : null;

  const close = useCallback(() => setShotIdx(null), []);
  const step = useCallback((d: number) => {
    setShotIdx((i) => (i === null || shots.length === 0 ? null : (i + d + shots.length) % shots.length));
  }, [shots.length]);

  useEffect(() => {
    if (shotIdx === null) return;
    document.body.dataset.modal = "1";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    };
    const blockWheel = (e: WheelEvent) => { e.preventDefault(); };
    const blockTouch = (e: TouchEvent) => { e.preventDefault(); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", blockWheel, { passive: false });
    window.addEventListener("touchmove", blockTouch, { passive: false });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", blockWheel);
      window.removeEventListener("touchmove", blockTouch);
      delete document.body.dataset.modal;
    };
  }, [shotIdx, close, step]);

  const markTab = useCallback((i: number) => {
    try {
      const raw = localStorage.getItem("dbc:tabs");
      const arr: number[] = raw ? (JSON.parse(raw) as number[]) : [];
      if (!arr.includes(i)) arr.push(i);
      localStorage.setItem("dbc:tabs", JSON.stringify(arr));
      if ([0, 1, 2].every((k) => arr.includes(k))) unlock("archivist");
    } catch {}
  }, []);

  useEffect(() => {
    markTab(0);
  }, [markTab]);

  const openShot = (src: string) => {
    const i = shots.findIndex((s) => s.src === src);
    if (i >= 0) setShotIdx(i);
  };

  return (
    <div className="archive-wrap">
      <header className="archive-head">
        <div>
          <p className="quiz-kicker">ARCHIVE · 红色通信档案</p>
          <h2 className="archive-title">史料室</h2>
        </div>
        <div className="archive-tabs" role="tablist" aria-label="档案分类">
          {TABS.map((name, i) => (
            <button
              key={name}
              type="button"
              role="tab"
              aria-selected={tab === i}
              className={`archive-tab${tab === i ? " on" : ""}`}
              onClick={() => { setTab(i); setShotIdx(null); markTab(i); }}
            >
              {name}
            </button>
          ))}
        </div>
      </header>

      <div className="archive-body">
        {tab === 0 && (
          <ol className="timeline">
            {TIMELINE.map((t) => (
              <li key={t.date} className="timeline-row">
                <span className="timeline-date">{t.date}</span>
                <span className="timeline-title">{t.title}</span>
                <span className="timeline-text">{t.text}</span>
              </li>
            ))}
          </ol>
        )}

        {tab === 1 && (
          <div className="fact-grid fact-grid-people">
            {PEOPLE.map((p) => (
              <article key={p.name} className="fact-card fact-person">
                <div className="fact-top">
                  {p.img ? (
                    <figure className="person-pic">
                      <button type="button" className="thumb-btn" onClick={() => openShot(p.img as string)} aria-label={`放大查看：${p.name}`}>
                        <img src={p.img} alt={p.imgAlt ?? p.name} loading="lazy" />
                      </button>
                    </figure>
                  ) : (
                    <div className="person-pic person-pic-empty" aria-hidden="true"><span>{p.name.slice(0, 1)}</span></div>
                  )}
                  <div className="fact-info">
                    <div className="fact-head">
                      <span className="fact-name">{p.name}</span>
                      <span className="fact-meta">{p.years}</span>
                    </div>
                    <p className="fact-role">{p.role}</p>
                  </div>
                </div>
                <p className="fact-text">{p.bio}</p>
                {p.credit && <p className="fact-credit">{p.credit}</p>}
              </article>
            ))}
          </div>
        )}

        {tab === 2 && (
          <div className="fact-grid fact-grid-artifacts">
            {ARTIFACTS.map((a) => (
              <article key={a.name} className="fact-card fact-artifact">
                {a.img ? (
                  <figure className={`fact-thumb${a.imgFit === "contain" ? " contain" : ""}`}>
                    <button type="button" className="thumb-btn" onClick={() => openShot(a.img as string)} aria-label={`放大查看：${a.name}`}>
                      <img src={a.img} alt={a.imgAlt ?? a.name} loading="lazy" />
                    </button>
                  </figure>
                ) : (
                  <figure className="fact-thumb fact-thumb-empty"><span>暂无公开授权照片</span></figure>
                )}
                <div className="fact-head">
                  <span className="fact-name">{a.name}</span>
                  <span className="fact-meta">{a.year}</span>
                </div>
                <p className="fact-text">{a.desc}</p>
                {a.credit && <p className="fact-credit">{a.credit}</p>}
              </article>
            ))}
          </div>
        )}
      </div>

      {open && createPortal((
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`${open.title} · 图片放大`}
          onClick={(e) => { if (e.target === e.currentTarget) close(); }}
        >
          <button type="button" className="lightbox-close" onClick={close} aria-label="关闭放大图">×</button>
          {shots.length > 1 && (
            <>
              <button type="button" className="lightbox-nav prev" onClick={() => step(-1)} aria-label="上一张">‹</button>
              <button type="button" className="lightbox-nav next" onClick={() => step(1)} aria-label="下一张">›</button>
            </>
          )}
          <figure className="lightbox-figure">
            <img src={open.src} alt={open.alt} />
            <figcaption>
              <span className="lightbox-title">{open.title}</span>
              {open.credit && <span className="lightbox-credit">{open.credit}</span>}
            </figcaption>
          </figure>
        </div>
      ), document.body)}
    </div>
  );
}
