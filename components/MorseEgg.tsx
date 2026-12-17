"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { playKey } from "@/lib/audio";
import { unlock } from "@/lib/achievements";

const GAP = 700;

export default function MorseEgg() {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [found, setFound] = useState(false);
  const pressStart = useRef<number | null>(null);
  const lastPress = useRef(0);
  const codeRef = useRef("");

  useEffect(() => {
    let buf = "";
    let last = 0;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.key.length !== 1) return;
      const now = performance.now();
      if (now - last > 1200) buf = "";
      last = now;
      buf = (buf + e.key.toLowerCase()).slice(-8);
      if (buf.endsWith("morse")) {
        buf = "";
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const push = useCallback((sym: "." | "-") => {
    const now = performance.now();
    const prev = codeRef.current;
    const sep = prev.length > 0 && now - lastPress.current > GAP && !prev.endsWith(" ") ? " " : "";
    const next = (prev + sep + sym).slice(-48);
    lastPress.current = now;
    codeRef.current = next;
    setCode(next);
    playKey(sym === "-");
    if (/\.\.\. --- \.\.\.$/.test(next)) {
      setFound(true);
      unlock("morse");
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.key === "." || e.key === "。") { e.preventDefault(); push("."); }
      else if (e.key === "-") { e.preventDefault(); push("-"); }
      else if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, push]);

  const startPress = () => { pressStart.current = performance.now(); };
  const endPress = () => {
    if (pressStart.current === null) return;
    const dur = performance.now() - pressStart.current;
    pressStart.current = null;
    push(dur >= 240 ? "-" : ".");
  };

  const reset = () => { setCode(""); codeRef.current = ""; setFound(false); };

  if (!open) return null;
  return (
    <div className="egg-panel" role="dialog" aria-label="隐藏发报机" onWheel={(e) => e.stopPropagation()}>
      <button type="button" className="egg-close" onClick={() => setOpen(false)} aria-label="关闭发报机">×</button>
      <p className="egg-kicker">EASTER EGG · 隐藏发报机</p>
      <p className="egg-code" aria-live="polite">{code ? code.split(" ").join("  ") : "· — · — · — ·"}</p>
      <button
        type="button"
        className="egg-key"
        onPointerDown={(e) => { if (e.pointerType === "mouse" && e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); startPress(); }}
        onPointerUp={endPress}
        onPointerCancel={() => { pressStart.current = null; }}
        onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); startPress(); } }}
        onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); endPress(); } }}
        aria-label="电报键：短按是点，长按是划"
      >
        <span>发 报</span>
      </button>
      <p className="egg-hint">短按是点，长按是划。也能按键盘的 . 和 - 键，敲出 SOS 试试。</p>
      {found && <p className="egg-found">SOS 收到！—— 回电来自 1930 · 龙冈</p>}
      <div className="egg-row">
        <button type="button" className="egg-mini" onClick={reset}>清空</button>
        <button type="button" className="egg-mini" onClick={() => setOpen(false)}>收起</button>
      </div>
    </div>
  );
}
