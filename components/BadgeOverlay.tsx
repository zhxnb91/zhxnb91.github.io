"use client";

import { useEffect, useMemo } from "react";
import { downloadBadgeCard, shareBadgeCard } from "@/lib/sharecard";

function starPoints(cx: number, cy: number, R: number, r: number, n = 5) {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / n;
    const rad = i % 2 === 0 ? R : r;
    pts.push(`${(cx + Math.cos(ang) * rad).toFixed(1)},${(cy + Math.sin(ang) * rad).toFixed(1)}`);
  }
  return pts.join(" ");
}

export default function BadgeOverlay({ serial, total, onClose }: { serial: string; total: number; onClose: () => void }) {
  const star = useMemo(() => starPoints(100, 100, 56, 23), []);
  const sparks = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        left: 6 + Math.random() * 88,
        top: 8 + Math.random() * 84,
        delay: 0.2 + Math.random() * 1.4,
        dur: 1.6 + Math.random() * 1.6,
        size: 3 + Math.random() * 5
      })),
    []
  );

  useEffect(() => {
    document.body.dataset.modal = "1";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const block = (e: Event) => e.preventDefault();
    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", block, { passive: false });
    window.addEventListener("touchmove", block, { passive: false });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", block);
      window.removeEventListener("touchmove", block);
      delete document.body.dataset.modal;
    };
  }, [onClose]);

  return (
    <div
      className="badge-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="通信兵徽章"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="badge-stage">
        {sparks.map((s, i) => (
          <i
            key={i}
            className="badge-spark"
            style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size, animationDelay: `${s.delay}s`, animationDuration: `${s.dur}s` }}
            aria-hidden="true"
          />
        ))}
        <div className="badge-medal-big">
          <span className="badge-ripple" aria-hidden="true" />
          <span className="badge-ripple d2" aria-hidden="true" />
          <svg viewBox="0 0 200 200" className="medal-svg" aria-hidden="true">
            <circle cx="100" cy="100" r="92" className="medal-ring-outer" />
            <g className="medal-spin">
              <circle cx="100" cy="100" r="84" className="medal-dash" />
            </g>
            <circle cx="100" cy="100" r="74" className="medal-ring-inner" />
            <polygon points={star} className="medal-star" />
            <circle cx="100" cy="100" r="9" className="medal-core" />
          </svg>
        </div>
        <p className="bo-kicker">1930 → 2026 · {total} 段电波</p>
        <h2 className="bo-title">通信兵徽章</h2>
        <p className="bo-sub">{total} 段电波，全部接通 · {serial}</p>
        <div className="bo-actions">
          <button type="button" className="connect bo-btn" onClick={() => void shareBadgeCard({ serial, total })}>分享徽章 ↗</button>
          <button type="button" className="connect bo-btn" onClick={() => downloadBadgeCard({ serial, total })}>保存徽章图 ⤓</button>
          <button type="button" className="connect bo-btn" onClick={onClose}>收下徽章</button>
        </div>
      </div>
    </div>
  );
}
