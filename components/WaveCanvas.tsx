"use client";

import { useEffect, useRef, type RefObject } from "react";

export type Progress = { scene: number; t: number };
export type Counts = { total: number; mine: number };

type Ctx = CanvasRenderingContext2D;

function h(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const glowCache = new Map<string, HTMLCanvasElement>();

function glowSprite(rgb: [number, number, number]): HTMLCanvasElement {
  const key = rgb.join(",");
  const hit = glowCache.get(key);
  if (hit) return hit;
  const cvs = document.createElement("canvas");
  cvs.width = 128;
  cvs.height = 128;
  const g = cvs.getContext("2d");
  if (g) {
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, `rgba(${key},1)`);
    grad.addColorStop(0.45, `rgba(${key},0.42)`);
    grad.addColorStop(1, `rgba(${key},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  }
  glowCache.set(key, cvs);
  return cvs;
}

function glow(c: Ctx, x: number, y: number, r: number, rgb: [number, number, number], alpha: number) {
  if (r <= 0 || alpha <= 0) return;
  const prev = c.globalAlpha;
  c.globalAlpha = prev * Math.min(1, alpha);
  c.drawImage(glowSprite(rgb), x - r, y - r, r * 2, r * 2);
  c.globalAlpha = prev;
}

function drawStars(c: Ctx, w: number, hh: number, count: number, seed: number, time: number) {
  for (let i = 0; i < count; i++) {
    const x = h(seed + i * 1.31) * w;
    const y = h(seed + i * 2.17 + 5) * hh * 0.55;
    const tw = 0.5 + 0.5 * Math.sin(time * (0.4 + h(i * 3.7) * 1.4) + i);
    const r = 0.5 + h(seed + i * 0.77) * 1.2;
    c.fillStyle = `rgba(255,238,214,${(0.12 + 0.5 * tw).toFixed(3)})`;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
}

function drawRidge(c: Ctx, w: number, hh: number, baseY: number, amp: number, seed: number, color: string) {
  c.beginPath();
  c.moveTo(-10, hh + 10);
  for (let x = -10; x <= w + 10; x += 10) {
    const u = x / w;
    const y = baseY - amp * (Math.sin(u * 5.2 + seed) * 0.55 + Math.sin(u * 11.7 + seed * 2.1) * 0.28 + Math.sin(u * 23 + seed * 3.3) * 0.12);
    c.lineTo(x, y);
  }
  c.lineTo(w + 10, hh + 10);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}

function drawPeaks(c: Ctx, w: number, hh: number, baseY: number, amp: number, seed: number, color: string) {
  const pts: { x: number; y: number }[] = [];
  c.beginPath();
  c.moveTo(-10, hh + 10);
  for (let x = -10; x <= w + 10; x += 6) {
    const u = x / w;
    const v = Math.abs(Math.sin(u * 3.6 + seed)) * 0.62 + Math.abs(Math.sin(u * 8.3 + seed * 1.9)) * 0.38;
    const y = baseY - v * amp;
    c.lineTo(x, y);
    pts.push({ x, y });
  }
  c.lineTo(w + 10, hh + 10);
  c.closePath();
  c.fillStyle = color;
  c.fill();
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
  c.strokeStyle = "rgba(205,225,248,0.32)";
  c.lineWidth = 1.2;
  c.stroke();
}

function drawSnow(c: Ctx, w: number, hh: number, count: number, time: number, speed: number, seed: number) {
  for (let i = 0; i < count; i++) {
    const sp = speed * (0.5 + h(i + seed) * 0.8);
    const y = ((h(seed + i * 2.53) * (hh + 40) + time * sp) % (hh + 40)) - 20;
    const x = (((h(seed + i * 1.73) * (w + 60) - time * sp * 0.35) % (w + 60)) + w + 60) % (w + 60) - 30;
    const r = 0.8 + h(seed + i * 4.1) * 1.6;
    c.fillStyle = `rgba(220,236,255,${(0.22 + h(i * 7.9) * 0.42).toFixed(3)})`;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
}

function drawRain(c: Ctx, w: number, hh: number, count: number, time: number) {
  c.lineWidth = 1;
  for (let i = 0; i < count; i++) {
    const sp = 900 + h(i * 2.3) * 700;
    const x = (((h(i * 1.7) * (w + 200) - time * sp * 0.28) % (w + 200)) + w + 200) % (w + 200) - 100;
    const y = ((h(i * 3.1) * (hh + 100) + time * sp) % (hh + 100)) - 50;
    const len = 14 + h(i * 5.3) * 18;
    c.strokeStyle = `rgba(185,200,235,${(0.08 + h(i * 4.4) * 0.18).toFixed(3)})`;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x - len * 0.22, y + len);
    c.stroke();
  }
}

function drawWave(c: Ctx, w: number, hh: number, time: number, o: { y: number; amp: number; color: string; phase: number; width?: number }) {
  c.save();
  c.lineJoin = "round";
  c.beginPath();
  for (let x = 0; x <= w; x += 6) {
    const y = o.y + Math.sin(x * 0.016 + time * 1.05 + o.phase) * o.amp + Math.sin(x * 0.006 - time * 0.55 + o.phase) * o.amp * 0.7;
    if (x === 0) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.strokeStyle = o.color;
  c.globalAlpha = 0.28;
  c.lineWidth = (o.width ?? 1.5) + 4;
  c.stroke();
  c.globalAlpha = 1;
  c.lineWidth = o.width ?? 1.5;
  c.stroke();
  c.restore();
}

// ---------- Scene 0 · 封面 ----------
function sceneCover(c: Ctx, w: number, hh: number, t: number, time: number) {
  const sky = c.createLinearGradient(0, 0, 0, hh);
  sky.addColorStop(0, "#02040a");
  sky.addColorStop(0.55, "#150a0c");
  sky.addColorStop(0.82, "#40120c");
  sky.addColorStop(1, "#0d0606");
  c.fillStyle = sky;
  c.fillRect(0, 0, w, hh);
  glow(c, w * 0.5, hh * 0.82, hh * 0.75, [214, 68, 36], 0.2);
  drawStars(c, w, hh, 150, 2.3, time);
  const drift = t * hh * 0.02;
  drawRidge(c, w, hh, hh * 0.74 + drift, hh * 0.06, 1.3, "#0c0a10");
  drawRidge(c, w, hh, hh * 0.83 + drift * 1.4, hh * 0.05, 4.1, "#07070c");
  const wallBase = (x: number) => hh * (0.8 + t * 0.015) - hh * 0.035 * Math.sin((x / w) * 4.2 + 0.8) - hh * 0.012 * Math.sin((x / w) * 17 + 2);
  c.beginPath();
  for (let x = 0; x <= w; x += 8) { const y = wallBase(x); if (x === 0) c.moveTo(x, y); else c.lineTo(x, y); }
  c.strokeStyle = "rgba(8,6,8,0.95)";
  c.lineWidth = 10;
  c.stroke();
  c.strokeStyle = "rgba(255,140,90,0.16)";
  c.lineWidth = 1;
  c.stroke();
  for (let k = 0; k < 5; k++) {
    const x = w * (0.12 + k * 0.19);
    const y = wallBase(x);
    c.fillStyle = "#08060a";
    c.fillRect(x - 9, y - 24, 18, 26);
    c.fillRect(x - 11, y - 28, 5, 5);
    c.fillRect(x - 2.5, y - 28, 5, 5);
    c.fillRect(x + 6, y - 28, 5, 5);
    const fl = 0.5 + 0.5 * Math.sin(time * 3 + k * 1.7);
    glow(c, x, y - 30, 26 + fl * 10, [255, 150, 80], 0.35 + 0.2 * fl);
  }
  const tx = w * 0.12;
  const ty = wallBase(tx) - 34;
  for (let k = 0; k < 5; k++) {
    const ph = (time * 0.09 + k * 0.2) % 1;
    c.beginPath();
    c.arc(tx, ty, 20 + ph * hh * 0.5, Math.PI, Math.PI * 2);
    c.strokeStyle = `rgba(255,130,80,${(0.45 * (1 - ph)).toFixed(3)})`;
    c.lineWidth = 1.6;
    c.stroke();
  }
  drawRidge(c, w, hh, hh * 0.96, hh * 0.05, 7.7, "#020306");
  drawWave(c, w, hh, time, { y: hh * 0.6, amp: 7, color: "rgba(255,200,130,0.6)", phase: t * 2, width: 1.6 });
}

// ---------- Scene 1 · 1930 龙冈 ----------
function sceneLonggang(c: Ctx, w: number, hh: number, t: number, time: number) {
  const u = hh / 800;
  const sky = c.createLinearGradient(0, 0, 0, hh);
  sky.addColorStop(0, "#03060e");
  sky.addColorStop(0.55, "#0a1422");
  sky.addColorStop(0.8, "#16283c");
  sky.addColorStop(1, "#070c14");
  c.fillStyle = sky;
  c.fillRect(0, 0, w, hh);
  drawStars(c, w, hh, 90, 11.3, time);
  drawRidge(c, w, hh, hh * 0.71, hh * 0.05, 2.4, "#0a1320");
  drawRidge(c, w, hh, hh * 0.8, hh * 0.035, 5.6, "#060c15");
  const g = c.createLinearGradient(0, hh * 0.82, 0, hh);
  g.addColorStop(0, "rgba(22,38,58,0.95)");
  g.addColorStop(1, "#050910");
  c.fillStyle = g;
  c.fillRect(0, hh * 0.82, w, hh * 0.18);
  c.fillStyle = "rgba(140,180,220,0.16)";
  c.fillRect(0, hh * 0.82, w, 1.5);
  const tx = w * 0.2;
  const ty = hh * 0.82;
  c.fillStyle = "#03060b";
  c.beginPath();
  c.moveTo(tx - 120 * u, ty);
  c.lineTo(tx, ty - 110 * u);
  c.lineTo(tx + 120 * u, ty);
  c.closePath();
  c.fill();
  c.fillRect(tx - 120 * u, ty - 6 * u, 240 * u, 8 * u);
  const tentGlow = c.createLinearGradient(tx, ty - 80 * u, tx, ty);
  tentGlow.addColorStop(0, "rgba(255,150,70,0.35)");
  tentGlow.addColorStop(1, "rgba(255,120,50,0)");
  c.fillStyle = tentGlow;
  c.beginPath();
  c.moveTo(tx - 26 * u, ty);
  c.lineTo(tx, ty - 58 * u);
  c.lineTo(tx + 26 * u, ty);
  c.closePath();
  c.fill();
  const bx = w * 0.64;
  const by = hh * 0.83;
  glow(c, bx, by - 20 * u, 170 * u, [255, 130, 50], 0.42);
  for (let k = 0; k < 3; k++) {
    const fh = (26 + 10 * Math.sin(time * 9 + k * 1.7)) * u;
    const fx = bx + (k - 1) * 9 * u;
    c.fillStyle = k === 1 ? "rgba(255,220,150,0.9)" : "rgba(255,140,60,0.85)";
    c.beginPath();
    c.moveTo(fx - 8 * u, by);
    c.quadraticCurveTo(fx - 10 * u, by - fh * 0.6, fx + 3 * Math.sin(time * 7 + k) * u, by - fh);
    c.quadraticCurveTo(fx + 10 * u, by - fh * 0.6, fx + 8 * u, by);
    c.closePath();
    c.fill();
  }
  c.fillStyle = "#0a0605";
  c.beginPath();
  c.ellipse(bx, by + 2 * u, 34 * u, 9 * u, 0, 0, Math.PI * 2);
  c.fill();
  c.fillRect(bx - 4 * u, by, 8 * u, 34 * u);
  const rx = w * 0.455;
  const ry = hh * 0.76;
  c.fillStyle = "#080b11";
  c.fillRect(rx - 14 * u, ry + 56 * u, 150 * u, 46 * u);
  c.strokeStyle = "rgba(255,160,90,0.12)";
  c.lineWidth = 1;
  c.strokeRect(rx - 14 * u, ry + 56 * u, 150 * u, 46 * u);
  c.fillStyle = "#0c0f16";
  c.fillRect(rx, ry, 122 * u, 58 * u);
  c.strokeStyle = "rgba(255,180,110,0.28)";
  c.strokeRect(rx, ry, 122 * u, 58 * u);
  glow(c, rx + 34 * u, ry + 28 * u, 42 * u, [255, 170, 80], 0.55);
  c.fillStyle = "#ffcf82";
  c.beginPath();
  c.arc(rx + 34 * u, ry + 29 * u, 12 * u, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#0c0f16";
  c.beginPath();
  c.arc(rx + 34 * u, ry + 29 * u, 8 * u, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "#ffcf82";
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(rx + 34 * u, ry + 29 * u);
  c.lineTo(rx + 34 * u + 7 * u * Math.cos(-0.6), ry + 29 * u + 7 * u * Math.sin(-0.6));
  c.stroke();
  for (let k = 0; k < 3; k++) {
    c.fillStyle = "#2a2018";
    c.beginPath();
    c.arc(rx + (68 + k * 17) * u, ry + 40 * u, 5 * u, 0, Math.PI * 2);
    c.fill();
  }
  const blink = (Math.sin(time * 6.3) > 0.3 && Math.sin(time * 1.7) > -0.6) ? 1 : 0.15;
  glow(c, rx + 96 * u, ry + 14 * u, 12 * u, [255, 90, 60], 0.9 * blink);
  c.fillStyle = `rgba(255,110,70,${0.5 + 0.5 * blink})`;
  c.beginPath();
  c.arc(rx + 96 * u, ry + 14 * u, 2.6 * u, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "rgba(200,190,170,0.45)";
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(rx + 102 * u, ry);
  c.lineTo(rx + 118 * u, ry - 88 * u);
  c.stroke();
  for (let k = 0; k < 3; k++) {
    const ph = (time * 0.35 + k * 0.33) % 1;
    c.beginPath();
    c.arc(rx + 118 * u, ry - 88 * u, 8 + ph * 90 * u, -Math.PI * 0.85, -Math.PI * 0.2);
    c.strokeStyle = `rgba(255,150,100,${(0.35 * (1 - ph)).toFixed(3)})`;
    c.lineWidth = 1.4;
    c.stroke();
  }
  c.save();
  c.setLineDash([26, 9, 4, 9]);
  c.beginPath();
  for (let x = 0; x <= w; x += 6) {
    const y = hh * 0.5 + Math.sin(x * 0.016 + time * 0.9 + t * 3) * 6 + Math.sin(x * 0.006 + time * 0.4) * 7;
    if (x === 0) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.strokeStyle = "rgba(255,180,110,0.16)";
  c.lineWidth = 5;
  c.stroke();
  c.strokeStyle = "rgba(255,180,110,0.5)";
  c.lineWidth = 1.4;
  c.stroke();
  c.restore();
  drawSnow(c, w, hh, 130, time, 55, 7.3);
}

// ---------- Scene 2 · 1931 瑞金 ----------
function sceneRuijin(c: Ctx, w: number, hh: number, t: number, time: number) {
  const u = hh / 800;
  const sky = c.createLinearGradient(0, 0, 0, hh);
  sky.addColorStop(0, "#120606");
  sky.addColorStop(0.45, "#3c110c");
  sky.addColorStop(0.72, "#8a2c12");
  sky.addColorStop(0.8, "#2a0e0a");
  sky.addColorStop(1, "#0a0505");
  c.fillStyle = sky;
  c.fillRect(0, 0, w, hh);
  glow(c, w * 0.72, hh * 0.7, hh * 0.55, [255, 150, 70], 0.32);
  drawStars(c, w, hh, 60, 21.4, time);
  drawRidge(c, w, hh, hh * 0.72, hh * 0.04, 3.1, "#260e0c");
  drawRidge(c, w, hh, hh * 0.8, hh * 0.035, 8.2, "#120707");
  const bx = w * 0.34;
  const by = hh * 0.8;
  const bw = 360 * u;
  const bh = 120 * u;
  c.fillStyle = "#0b0606";
  c.fillRect(bx - bw / 2, by - bh, bw, bh);
  const roof = (yTop: number, spread: number) => {
    c.beginPath();
    c.moveTo(bx - bw / 2 - spread, by - bh + 6 * u);
    c.quadraticCurveTo(bx - bw / 2 + 20 * u, by - bh - 8 * u, bx - bw / 2 + 40 * u, yTop);
    c.lineTo(bx + bw / 2 - 40 * u, yTop);
    c.quadraticCurveTo(bx + bw / 2 - 20 * u, by - bh - 8 * u, bx + bw / 2 + spread, by - bh + 6 * u);
    c.lineTo(bx + bw / 2 + spread, by - bh + 14 * u);
    c.lineTo(bx - bw / 2 - spread, by - bh + 14 * u);
    c.closePath();
    c.fill();
  };
  c.fillStyle = "#0d0707";
  roof(by - bh - 44 * u, 46 * u);
  roof(by - bh - 76 * u, 24 * u);
  c.fillStyle = "#1f0d0a";
  c.fillRect(bx - bw / 2 + 46 * u, by - bh - 82 * u, bw - 92 * u, 6 * u);
  for (let k = 0; k < 5; k++) {
    const wx = bx - bw / 2 + (52 + k * 60) * u;
    const wy = by - bh + 38 * u;
    const fl = 0.75 + 0.25 * Math.sin(time * 2.3 + k * 1.3);
    glow(c, wx + 18 * u, wy + 24 * u, 44 * u, [255, 190, 100], 0.55 * fl);
    c.fillStyle = `rgba(255,205,130,${(0.85 * fl).toFixed(3)})`;
    c.fillRect(wx, wy, 36 * u, 48 * u);
    c.fillStyle = "rgba(60,24,10,0.75)";
    c.fillRect(wx + 16 * u, wy, 3 * u, 48 * u);
    c.fillRect(wx, wy + 22 * u, 36 * u, 3 * u);
  }
  const ax = w * 0.12;
  const ay = by + 6 * u;
  const topY = hh * 0.26;
  c.strokeStyle = "rgba(30,20,18,0.95)";
  c.lineWidth = 3 * u;
  c.beginPath();
  c.moveTo(ax, ay);
  c.lineTo(ax, topY);
  c.stroke();
  c.lineWidth = 1.4 * u;
  for (let k = 0; k < 4; k++) {
    const yy = topY + (30 + k * 42) * u;
    c.beginPath();
    c.moveTo(ax - (22 - k * 4) * u, yy);
    c.lineTo(ax + (22 - k * 4) * u, yy);
    c.stroke();
  }
  glow(c, ax, topY, 20 * u, [255, 210, 140], 0.8);
  for (let k = 0; k < 6; k++) {
    const ph = ((time * 0.12 + k * 0.166) % 1);
    c.beginPath();
    c.arc(ax, topY, 12 + ph * hh * 0.55, 0, Math.PI * 2);
    c.strokeStyle = `rgba(255,190,110,${(0.38 * (1 - ph)).toFixed(3)})`;
    c.lineWidth = 1.4;
    c.stroke();
  }
  for (let i = 0; i < 46; i++) {
    const px = bx + (h(i * 1.9) - 0.5) * bw * 0.9 + Math.sin(time * 0.8 + i) * 12 * u;
    const prog = ((time * (0.05 + h(i * 3.3) * 0.05) + h(i * 2.7)) % 1);
    const py = by - bh - prog * hh * 0.42;
    c.fillStyle = `rgba(255,170,90,${((1 - prog) * 0.7).toFixed(3)})`;
    c.beginPath();
    c.arc(px, py, (1.2 + h(i * 4.1) * 1.6) * u, 0, Math.PI * 2);
    c.fill();
  }
  drawRidge(c, w, hh, hh * 0.93, hh * 0.03, 6.3, "#060303");
  drawWave(c, w, hh, time, { y: hh * 0.56, amp: 6, color: "rgba(255,195,120,0.55)", phase: 1.7 + t * 2 });
}

// ---------- Scene 3 · 1934 长征 ----------
function sceneChangzheng(c: Ctx, w: number, hh: number, t: number, time: number) {
  const u = hh / 800;
  const sky = c.createLinearGradient(0, 0, 0, hh);
  sky.addColorStop(0, "#050a13");
  sky.addColorStop(0.5, "#101e2f");
  sky.addColorStop(0.7, "#22374c");
  sky.addColorStop(1, "#0a1320");
  c.fillStyle = sky;
  c.fillRect(0, 0, w, hh);
  drawStars(c, w, hh, 50, 31.7, time);
  drawPeaks(c, w, hh, hh * 0.7, hh * 0.26, 1.4, "#152839");
  drawPeaks(c, w, hh, hh * 0.78, hh * 0.2, 3.8, "#0c1a27");
  drawRidge(c, w, hh, hh * 0.88, hh * 0.05, 2.2, "#0a1622");
  const path = (x: number) => hh * (0.9 - 0.26 * Math.pow(Math.max(0, x / w), 1.2) - 0.02 * Math.sin((x / w) * Math.PI * 3));
  c.beginPath();
  for (let x = 0; x <= w; x += 12) { const y = path(x); if (x === 0) c.moveTo(x, y); else c.lineTo(x, y); }
  c.strokeStyle = "rgba(200,225,245,0.2)";
  c.lineWidth = 2;
  c.stroke();
  for (let i = 0; i < 16; i++) {
    const prog = (i / 16 + time * 0.012) % 1;
    const x = prog * w * 0.86 + w * 0.02;
    const y = path(x) - 3 * u;
    glow(c, x, y, 12 * u, [255, 180, 100], 0.5);
    c.fillStyle = "rgba(255,205,140,0.95)";
    c.beginPath();
    c.arc(x, y, 2.2 * u, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "rgba(6,10,16,0.9)";
    c.fillRect(x - 1.2 * u, y, 2.4 * u, 7 * u);
  }
  for (let i = 0; i < 180; i++) {
    const sp = 240 + h(i * 2.7) * 420;
    const x = (((h(i * 1.3) * (w + 200) - time * sp) % (w + 200)) + w + 200) % (w + 200) - 100;
    const y = (h(i * 3.9) * hh + Math.sin(time * 1.5 + i) * 10) % hh;
    const len = 4 + h(i * 5.1) * 16;
    c.strokeStyle = `rgba(210,230,250,${(0.12 + h(i * 6.3) * 0.3).toFixed(3)})`;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x - len, y + len * 0.25);
    c.stroke();
  }
  c.save();
  c.beginPath();
  let pen = false;
  for (let x = 0; x <= w; x += 5) {
    const uu = x / w;
    const ph = (((uu * 2.3 - time * 0.14 + t * 0.4) % 1) + 1) % 1;
    const y = hh * 0.5 + Math.sin(x * 0.012 + time * 0.8) * 9 + Math.sin(x * 0.004 - time * 0.4) * 14 - uu * 24;
    if (ph < 0.1) { pen = false; continue; }
    if (!pen) { c.moveTo(x, y); pen = true; } else c.lineTo(x, y);
  }
  c.strokeStyle = "rgba(186,222,255,0.14)";
  c.lineWidth = 5;
  c.stroke();
  c.strokeStyle = "rgba(186,222,255,0.6)";
  c.lineWidth = 1.5;
  c.stroke();
  c.restore();
}

// ---------- Scene 4 · 1940 延安 ----------
function sceneYanan(c: Ctx, w: number, hh: number, t: number, time: number) {
  const u = hh / 800;
  const sky = c.createLinearGradient(0, 0, 0, hh);
  sky.addColorStop(0, "#0c0705");
  sky.addColorStop(0.45, "#30160a");
  sky.addColorStop(0.7, "#733810");
  sky.addColorStop(0.82, "#1c0d07");
  sky.addColorStop(1, "#0a0504");
  c.fillStyle = sky;
  c.fillRect(0, 0, w, hh);
  glow(c, w * 0.32, hh * 0.68, hh * 0.5, [255, 160, 70], 0.3);
  drawStars(c, w, hh, 40, 41.2, time);
  drawRidge(c, w, hh, hh * 0.73, hh * 0.045, 9.1, "#170c07");
  const px = w * 0.26;
  const py = hh * 0.7;
  for (let k = 0; k < 5; k++) {
    const tw = (56 - k * 9) * u;
    const th = 26 * u;
    const y = py - (k + 1) * th;
    c.fillStyle = "#0a0604";
    c.fillRect(px - tw / 2, y, tw, th);
    c.beginPath();
    c.moveTo(px - tw / 2 - 9 * u, y + 4 * u);
    c.quadraticCurveTo(px - tw / 2 - 2 * u, y, px - tw / 2 + 6 * u, y - 5 * u);
    c.lineTo(px + tw / 2 - 6 * u, y - 5 * u);
    c.quadraticCurveTo(px + tw / 2 + 2 * u, y, px + tw / 2 + 9 * u, y + 4 * u);
    c.closePath();
    c.fill();
  }
  const topY = py - 5 * 26 * u - 8 * u;
  c.fillStyle = "#0a0604";
  c.beginPath();
  c.moveTo(px - 3 * u, topY);
  c.lineTo(px, topY - 26 * u);
  c.lineTo(px + 3 * u, topY);
  c.closePath();
  c.fill();
  glow(c, px, topY - 26 * u, 16 * u, [255, 210, 140], 0.8);
  for (let k = 0; k < 6; k++) {
    const ph = ((time * 0.1 + k * 0.166) % 1);
    c.beginPath();
    c.arc(px, topY - 26 * u, 20 + ph * hh * 0.8, -Math.PI * 0.95, -Math.PI * 0.05);
    c.strokeStyle = `rgba(255,200,120,${(0.42 * (1 - ph)).toFixed(3)})`;
    c.lineWidth = 1.6;
    c.stroke();
  }
  const caveBase = hh * 0.82;
  c.fillStyle = "#100905";
  c.beginPath();
  c.moveTo(0, caveBase + 60 * u);
  c.lineTo(0, caveBase + 10 * u);
  c.quadraticCurveTo(w * 0.25, caveBase - 34 * u, w * 0.52, caveBase + 6 * u);
  c.lineTo(w * 0.52, caveBase + 60 * u);
  c.closePath();
  c.fill();
  for (let k = 0; k < 4; k++) {
    const cx = w * (0.05 + k * 0.105);
    const cy = caveBase - 6 * u + Math.sin(k * 1.3) * 6 * u;
    const cw = 58 * u;
    const chh = 64 * u;
    c.fillStyle = "#070403";
    c.beginPath();
    c.moveTo(cx, cy + chh);
    c.lineTo(cx, cy + cw / 2);
    c.arc(cx + cw / 2, cy + cw / 2, cw / 2, Math.PI, 0);
    c.lineTo(cx + cw, cy + chh);
    c.closePath();
    c.fill();
    const fl = 0.75 + 0.25 * Math.sin(time * 1.9 + k * 1.1);
    c.fillStyle = `rgba(255,190,100,${(0.75 * fl).toFixed(3)})`;
    c.beginPath();
    c.moveTo(cx + 8 * u, cy + chh - 12 * u);
    c.lineTo(cx + 8 * u, cy + cw / 2 + 4 * u);
    c.arc(cx + cw / 2, cy + cw / 2 + 4 * u, cw / 2 - 8 * u, Math.PI, 0);
    c.lineTo(cx + cw - 8 * u, cy + chh - 12 * u);
    c.closePath();
    c.fill();
    glow(c, cx + cw / 2, cy + chh - 26 * u, 60 * u, [255, 170, 80], 0.25 * fl);
  }
  for (let i = 0; i < 36; i++) {
    const prog = ((time * (0.02 + h(i * 2.1) * 0.03) + h(i * 4.3)) % 1);
    const x = h(i * 1.7) * w + Math.sin(time * 0.5 + i) * 20;
    const y = hh * 0.86 - prog * hh * 0.5;
    c.fillStyle = `rgba(255,205,140,${(0.35 * (1 - prog)).toFixed(3)})`;
    c.beginPath();
    c.arc(x, y, 1.4 * u, 0, Math.PI * 2);
    c.fill();
  }
  drawWave(c, w, hh, time, { y: hh * 0.56, amp: 8, color: "rgba(255,200,125,0.6)", phase: 3.1 + t * 2 });
}

// ---------- Scene 5 · 1948 上海 ----------
function sceneShanghai(c: Ctx, w: number, hh: number, t: number, time: number) {
  const u = hh / 800;
  const sky = c.createLinearGradient(0, 0, 0, hh);
  sky.addColorStop(0, "#04060e");
  sky.addColorStop(0.5, "#0e1224");
  sky.addColorStop(0.72, "#1c1732");
  sky.addColorStop(1, "#07070e");
  c.fillStyle = sky;
  c.fillRect(0, 0, w, hh);
  glow(c, w * 0.8, hh * 0.25, hh * 0.3, [120, 130, 220], 0.14);
  drawStars(c, w, hh, 30, 51.9, time);
  const base = hh * 0.7;
  for (let i = 0; i < 42; i++) {
    const bx = (i / 42) * w * 1.06 - 10;
    const bw = (w / 42) * 0.86;
    const bh = (30 + h(i * 3.1) * 120) * u;
    c.fillStyle = "#05060d";
    c.fillRect(bx, base - bh, bw, bh + 20);
    if (h(i * 5.7) > 0.72) {
      c.fillStyle = `rgba(255,205,130,${(0.25 + 0.25 * Math.sin(time * 0.7 + i)).toFixed(3)})`;
      c.fillRect(bx + bw * 0.3, base - bh + 10 * u, 2.5 * u, 3.5 * u);
    }
  }
  c.fillStyle = "#06070f";
  c.beginPath();
  c.moveTo(0, hh * 0.8);
  c.lineTo(0, hh * 0.7);
  c.lineTo(w * 0.28, hh * 0.68);
  c.lineTo(w * 0.52, hh * 0.74);
  c.lineTo(w * 0.77, hh * 0.71);
  c.lineTo(w, hh * 0.77);
  c.lineTo(w, hh);
  c.lineTo(0, hh);
  c.closePath();
  c.fill();
  const wx = w * 0.565;
  const wy = hh * 0.56;
  const ww = 30 * u;
  const wh = 40 * u;
  glow(c, wx + ww / 2, wy + wh / 2, 110 * u, [255, 185, 90], 0.45);
  c.fillStyle = "rgba(255,205,125,0.92)";
  c.fillRect(wx, wy, ww, wh);
  c.fillStyle = "rgba(20,12,8,0.9)";
  c.beginPath();
  c.arc(wx + ww / 2, wy + wh * 0.42, ww * 0.17, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.ellipse(wx + ww / 2, wy + wh * 0.95, ww * 0.36, wh * 0.36, 0, Math.PI, Math.PI * 2);
  c.fill();
  c.strokeStyle = "rgba(30,14,8,0.9)";
  c.lineWidth = 2.2 * u;
  c.strokeRect(wx, wy, ww, wh);
  c.beginPath();
  c.moveTo(wx + ww / 2, wy);
  c.lineTo(wx + ww / 2, wy + wh);
  c.moveTo(wx, wy + wh * 0.45);
  c.lineTo(wx + ww, wy + wh * 0.45);
  c.stroke();
  const dash = Math.sin(time * 0.9) > 0;
  const on = dash ? (Math.sin(time * 5.2) > -0.2) : (Math.sin(time * 5.2) > 0.5);
  glow(c, wx + ww / 2, wy - 14 * u, 26 * u, [255, 120, 80], on ? 0.6 : 0);
  c.fillStyle = `rgba(255,150,100,${on ? 0.95 : 0.12})`;
  c.beginPath();
  c.arc(wx + ww / 2, wy - 14 * u, 3 * u, 0, Math.PI * 2);
  c.fill();
  c.save();
  c.translate(w * 0.06, hh * 0.7);
  c.rotate(Math.sin(time * 0.22) * 0.25 - 0.6);
  const sl = c.createLinearGradient(0, 0, hh * 0.9, 0);
  sl.addColorStop(0, "rgba(200,190,255,0.10)");
  sl.addColorStop(1, "rgba(200,190,255,0)");
  c.fillStyle = sl;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(hh * 0.9, -hh * 0.07);
  c.lineTo(hh * 0.9, hh * 0.07);
  c.closePath();
  c.fill();
  c.restore();
  drawRain(c, w, hh, 220, time);
  const pr = c.createLinearGradient(0, hh * 0.86, 0, hh);
  pr.addColorStop(0, "rgba(255,170,100,0)");
  pr.addColorStop(0.5, "rgba(255,170,100,0.07)");
  pr.addColorStop(1, "rgba(255,170,100,0)");
  c.fillStyle = pr;
  c.fillRect(0, hh * 0.86, w, hh * 0.14);
  c.save();
  c.beginPath();
  for (let x = wx; x <= w; x += 5) {
    const k = (x - wx) / (w - wx);
    const y = hh * 0.5 - k * hh * 0.04 + Math.sin(x * 0.016 + time * 1.3) * 6 * (0.5 + k) + Math.sin(x * 0.005 - time * 0.6) * 8;
    if (x === wx) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.strokeStyle = "rgba(255,140,100,0.16)";
  c.lineWidth = 6;
  c.stroke();
  c.strokeStyle = "rgba(255,140,100,0.62)";
  c.lineWidth = 1.6;
  c.stroke();
  c.restore();
}

// ---------- Scene 6 · 1949 开国大典 ----------
function scene1949(c: Ctx, w: number, hh: number, t: number, time: number) {
  const u = hh / 800;
  const sky = c.createLinearGradient(0, 0, 0, hh);
  sky.addColorStop(0, "#120506");
  sky.addColorStop(0.45, "#3a0f0c");
  sky.addColorStop(0.72, "#8f2b14");
  sky.addColorStop(0.82, "#2a0c08");
  sky.addColorStop(1, "#0a0404");
  c.fillStyle = sky; c.fillRect(0, 0, w, hh);
  glow(c, w * 0.5, hh * 0.74, hh * 0.6, [255, 150, 70], 0.3);
  drawStars(c, w, hh, 50, 71.3, time);
  for (let k = 0; k < 4; k++) {
    const bx = w * (0.2 + h(k * 2.3 + 71) * 0.6);
    const by = hh * (0.14 + h(k * 3.7 + 13) * 0.2);
    const ph = ((time * 0.22 + k * 0.27) % 1);
    if (ph < 0.62) {
      const rad = ph * 150 * u;
      const a = 1 - ph / 0.62;
      c.save();
      c.strokeStyle = `rgba(255,${k % 2 ? 200 : 150},110,${(0.55 * a).toFixed(3)})`;
      c.lineWidth = 1.4;
      for (let i = 0; i < 18; i++) {
        const ang = (i / 18) * Math.PI * 2 + k;
        c.beginPath();
        c.moveTo(bx + Math.cos(ang) * rad * 0.35, by + Math.sin(ang) * rad * 0.35);
        c.lineTo(bx + Math.cos(ang) * rad, by + Math.sin(ang) * rad);
        c.stroke();
      }
      c.restore();
    }
  }
  const cx = w * 0.34;
  const baseY = hh * 0.8;
  const wallW = w * 0.5;
  const wallH = 96 * u;
  c.fillStyle = "#120607";
  c.fillRect(cx - wallW / 2, baseY - wallH, wallW, wallH);
  for (let k = 0; k < 5; k++) {
    const ax = cx - wallW / 2 + wallW * (0.5 + (k - 2) * 0.16);
    c.fillStyle = "rgba(40,12,10,0.9)";
    c.beginPath();
    c.moveTo(ax - 15 * u, baseY);
    c.lineTo(ax - 15 * u, baseY - 34 * u);
    c.arc(ax, baseY - 34 * u, 15 * u, Math.PI, 0);
    c.lineTo(ax + 15 * u, baseY);
    c.closePath();
    c.fill();
  }
  const hallW = wallW * 0.62;
  const hallH = 84 * u;
  const hallY = baseY - wallH - hallH;
  c.fillStyle = "#150807";
  c.fillRect(cx - hallW / 2, hallY, hallW, hallH);
  c.fillStyle = "rgba(255, 180, 100, 0.22)";
  for (let k = 0; k < 9; k++) {
    const colX = cx - hallW / 2 + 8 * u + k * ((hallW - 16 * u) / 8);
    c.fillRect(colX, hallY + 6 * u, 3 * u, hallH - 10 * u);
  }
  c.fillStyle = "#0b0405";
  const roof = (ry: number, rw: number, rh: number) => {
    c.beginPath();
    c.moveTo(cx - rw / 2, ry);
    c.quadraticCurveTo(cx - rw / 2 + 20 * u, ry - 8 * u, cx - rw / 2 + 46 * u, ry - rh);
    c.lineTo(cx + rw / 2 - 46 * u, ry - rh);
    c.quadraticCurveTo(cx + rw / 2 - 20 * u, ry - 8 * u, cx + rw / 2, ry);
    c.closePath();
    c.fill();
  };
  roof(hallY, hallW + 46 * u, 34 * u);
  roof(hallY - 52 * u, hallW - 24 * u, 26 * u);
  c.fillStyle = "#0b0405";
  c.fillRect(cx - hallW / 2 + 40 * u, hallY - 104 * u, hallW - 80 * u, 20 * u);
  for (let k = 0; k < 8; k++) {
    const lx = cx - hallW / 2 + 18 * u + k * ((hallW - 36 * u) / 7);
    const fl = 0.7 + 0.3 * Math.sin(time * 2.2 + k);
    glow(c, lx, hallY + 26 * u, 22 * u, [255, 150, 70], 0.55 * fl);
    c.fillStyle = `rgba(255, 120, 60, ${(0.85 * fl).toFixed(3)})`;
    c.beginPath();
    c.ellipse(lx, hallY + 26 * u, 5.5 * u, 8 * u, 0, 0, Math.PI * 2);
    c.fill();
  }
  const horn = (x: number, dir: number) => {
    c.strokeStyle = "rgba(12,8,8,0.95)";
    c.lineWidth = 3 * u;
    c.beginPath();
    c.moveTo(x, hh);
    c.lineTo(x, hh * 0.5);
    c.stroke();
    c.fillStyle = "#0c0707";
    c.beginPath();
    c.moveTo(x, hh * 0.5);
    c.lineTo(x + dir * 46 * u, hh * 0.44);
    c.lineTo(x + dir * 46 * u, hh * 0.56);
    c.closePath();
    c.fill();
    glow(c, x + dir * 40 * u, hh * 0.5, 18 * u, [255, 180, 100], 0.5);
    for (let k = 0; k < 3; k++) {
      const ph = (time * 0.3 + k * 0.33) % 1;
      c.beginPath();
      if (dir > 0) c.arc(x + dir * 46 * u, hh * 0.5, 18 + ph * 110 * u, -0.6, 0.6);
      else c.arc(x + dir * 46 * u, hh * 0.5, 18 + ph * 110 * u, Math.PI - 0.6, Math.PI + 0.6);
      c.strokeStyle = `rgba(255,190,110,${(0.35 * (1 - ph)).toFixed(3)})`;
      c.lineWidth = 1.4;
      c.stroke();
    }
  };
  horn(w * 0.08, 1);
  horn(w * 0.86, -1);
  for (let i = 0; i < 320; i++) {
    const x = h(i * 1.7 + 3) * w;
    const y = hh * (0.84 + h(i * 2.9 + 9) * 0.15);
    const tw = 0.5 + 0.5 * Math.sin(time * (1.5 + h(i * 3.3) * 2) + i);
    c.fillStyle = `rgba(255, 205, 130, ${(0.25 + 0.4 * tw).toFixed(3)})`;
    c.beginPath();
    c.arc(x, y, (1 + h(i * 4.7) * 1.6) * u, 0, Math.PI * 2);
    c.fill();
    if (h(i * 6.1) > 0.9) {
      c.fillStyle = "rgba(230, 50, 40, 0.7)";
      c.fillRect(x - 4 * u, y - 13 * u, 8 * u, 5 * u);
    }
  }
  drawRidge(c, w, hh, hh * 0.97, hh * 0.03, 16.7, "#050304");
  drawWave(c, w, hh, time, { y: hh * 0.55, amp: 8, color: "rgba(255,205,135,0.65)", phase: 6.2 + t * 2 });
}

// ---------- Scene 7 · 1987 广州 ----------
function scene1987(c: Ctx, w: number, hh: number, t: number, time: number) {
  const u = hh / 800;
  const sky = c.createLinearGradient(0, 0, 0, hh);
  sky.addColorStop(0, "#04040d");
  sky.addColorStop(0.5, "#0f0c26");
  sky.addColorStop(0.78, "#2c1250");
  sky.addColorStop(1, "#0a0614");
  c.fillStyle = sky; c.fillRect(0, 0, w, hh);
  glow(c, w * 0.72, hh * 0.74, hh * 0.5, [150, 90, 255], 0.22);
  drawStars(c, w, hh, 40, 81.7, time);
  c.save();
  c.strokeStyle = "rgba(120, 225, 255, 0.10)";
  c.lineWidth = 1;
  const R = 46 * u;
  for (let row = -1; row < 12; row++) {
    for (let col = -1; col < 26; col++) {
      const hx = col * R * 1.732 + (row % 2 ? R * 0.866 : 0);
      const hy = row * R * 1.5 - 20;
      if (hy > hh * 0.75 || hx > w + R) continue;
      c.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i + Math.PI / 6;
        const px = hx + Math.cos(a) * R * 0.92;
        const py = hy + Math.sin(a) * R * 0.92;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.closePath();
      c.stroke();
    }
  }
  c.restore();
  const base = hh * 0.78;
  const neon = ["#3ee0ff", "#ff4f9e", "#ffd15c", "#8b7bff"];
  for (let i = 0; i < 26; i++) {
    const bw = (w / 26) * 0.86;
    const bx = (i / 26) * w + 4;
    const bh = (60 + h(i * 3.1 + 3) * 190) * u;
    c.fillStyle = "#070812";
    c.fillRect(bx, base - bh, bw, bh + hh * 0.3);
    c.fillStyle = neon[i % neon.length];
    c.globalAlpha = 0.55 + 0.25 * Math.sin(time * 1.3 + i);
    c.fillRect(bx + 2, base - bh, bw - 4, 1.6);
    c.globalAlpha = 1;
    for (let k = 0; k < 5; k++) {
      if (h(i * 7.7 + k) > 0.6) {
        c.fillStyle = `rgba(255, 220, 160, ${(0.25 + 0.3 * Math.sin(time + i + k)).toFixed(3)})`;
        c.fillRect(bx + 4 + (k % 2) * (bw * 0.45), base - bh + 14 + k * 16 * u, 3.5 * u, 6 * u);
      }
    }
  }
  const px = w * 0.68;
  const py = hh * 0.55;
  const bw2 = 120 * u;
  const bh2 = 210 * u;
  glow(c, px + bw2 / 2, py + bh2 / 2, 190 * u, [120, 225, 255], 0.22);
  c.fillStyle = "#0c1020";
  c.strokeStyle = "rgba(150, 225, 255, 0.55)";
  c.lineWidth = 2 * u;
  c.beginPath();
  c.moveTo(px + 12 * u, py);
  c.arcTo(px + bw2, py, px + bw2, py + bh2, 12 * u);
  c.arcTo(px + bw2, py + bh2, px, py + bh2, 12 * u);
  c.arcTo(px, py + bh2, px, py, 12 * u);
  c.arcTo(px, py, px + bw2, py, 12 * u);
  c.closePath();
  c.fill();
  c.stroke();
  c.strokeStyle = "rgba(190, 210, 230, 0.7)";
  c.lineWidth = 4 * u;
  c.beginPath();
  c.moveTo(px + bw2 - 16 * u, py);
  c.lineTo(px + bw2 - 16 * u, py - 60 * u);
  c.stroke();
  glow(c, px + bw2 - 16 * u, py - 60 * u, 14 * u, [140, 230, 255], 0.8);
  c.fillStyle = "rgba(110, 230, 200, 0.55)";
  c.fillRect(px + 14 * u, py + 18 * u, bw2 - 28 * u, 42 * u);
  c.fillStyle = "rgba(4, 20, 18, 0.6)";
  c.fillRect(px + 20 * u, py + 24 * u, bw2 - 52 * u, 4 * u);
  c.fillRect(px + 20 * u, py + 34 * u, bw2 - 70 * u, 4 * u);
  for (let r = 0; r < 4; r++) {
    for (let k = 0; k < 3; k++) {
      c.fillStyle = "rgba(200, 220, 240, 0.35)";
      c.beginPath();
      c.arc(px + 28 * u + k * 30 * u, py + 86 * u + r * 26 * u, 6 * u, 0, Math.PI * 2);
      c.fill();
    }
  }
  for (let k = 0; k < 4; k++) {
    const ph = (time * 0.45 + k * 0.25) % 1;
    c.beginPath();
    c.arc(px + bw2 - 16 * u, py - 60 * u, 12 + ph * 110 * u, -Math.PI * 0.8, Math.PI * 0.1);
    c.strokeStyle = `rgba(120, 225, 255, ${(0.42 * (1 - ph)).toFixed(3)})`;
    c.lineWidth = 1.5;
    c.stroke();
  }
  const tx = w * 0.12;
  c.strokeStyle = "rgba(160, 190, 215, 0.5)";
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(tx - 14 * u, base);
  c.lineTo(tx, hh * 0.42);
  c.lineTo(tx + 14 * u, base);
  c.stroke();
  for (let k = 1; k < 5; k++) {
    const yy = base - (base - hh * 0.42) * (k / 5);
    const ww = 14 * u * (k / 5);
    c.beginPath();
    c.moveTo(tx - ww, yy);
    c.lineTo(tx + ww, yy);
    c.stroke();
  }
  glow(c, tx, hh * 0.42, 16 * u, [255, 90, 160], 0.8);
  const gr = c.createLinearGradient(0, hh * 0.9, 0, hh);
  gr.addColorStop(0, "rgba(120, 225, 255, 0)");
  gr.addColorStop(0.5, "rgba(120, 225, 255, 0.08)");
  gr.addColorStop(1, "rgba(120, 225, 255, 0)");
  c.fillStyle = gr; c.fillRect(0, hh * 0.9, w, hh * 0.1);
  drawWave(c, w, hh, time, { y: hh * 0.48, amp: 7, color: "rgba(140,220,255,0.55)", phase: 5.4 + t * 2 });
  drawWave(c, w, hh, time, { y: hh * 0.52, amp: 5, color: "rgba(255,140,190,0.35)", phase: 2.2 + t });
}

// ---------- Scene 8 · 2026 此刻 ----------
function sceneToday(c: Ctx, w: number, hh: number, t: number, time: number, counts: Counts) {
  const u = hh / 800;
  const sky = c.createLinearGradient(0, 0, 0, hh);
  sky.addColorStop(0, "#030713");
  sky.addColorStop(0.35, "#0e1228");
  sky.addColorStop(0.6, "#3a1a24");
  sky.addColorStop(0.72, "#a04a22");
  sky.addColorStop(0.8, "#1a0c0e");
  sky.addColorStop(1, "#06060c");
  c.fillStyle = sky;
  c.fillRect(0, 0, w, hh);
  glow(c, w * 0.68, hh * 0.71, hh * 0.62, [255, 165, 85], 0.4);
  drawStars(c, w, hh, 80, 61.4, time);
  drawRidge(c, w, hh, hh * 0.72, hh * 0.045, 12.1, "#1f1524");
  drawRidge(c, w, hh, hh * 0.8, hh * 0.035, 14.6, "#150f18");
  const wallY = (x: number) => hh * 0.775 - hh * 0.05 * Math.sin((x / w) * 3.6 + 0.6) - hh * 0.016 * Math.sin((x / w) * 13 + 1.3);
  c.save();
  c.beginPath();
  for (let x = -10; x <= w + 10; x += 6) { const y = wallY(x); if (x === -10) c.moveTo(x, y); else c.lineTo(x, y); }
  c.lineJoin = "round";
  c.strokeStyle = "rgba(255,170,80,0.10)";
  c.lineWidth = 26;
  c.stroke();
  c.strokeStyle = "rgba(255,170,80,0.22)";
  c.lineWidth = 12;
  c.stroke();
  c.strokeStyle = "rgba(255,220,150,0.85)";
  c.lineWidth = 2.4;
  c.stroke();
  c.restore();
  const N = 72;
  const lit = Math.max(16, Math.min(N, 16 + Math.floor(counts.total * 0.9)));
  for (let i = 0; i < N; i++) {
    const x = ((i + 0.5) / N) * w;
    const y = wallY(x) - 5;
    const pulse = 0.75 + 0.25 * Math.sin(time * 2 + i * 0.5);
    if (i < lit) {
      glow(c, x, y, 16, [255, 190, 100], 0.22);
      c.fillStyle = `rgba(255,214,140,${(0.75 * pulse).toFixed(3)})`;
    } else {
      c.fillStyle = "rgba(255,180,100,0.10)";
    }
    c.fillRect(x - 2.5, y - 6, 5, 12);
  }
  for (let k = 0; k < 6; k++) {
    const x = w * (0.09 + k * 0.164);
    const y = wallY(x);
    c.fillStyle = "rgba(10,8,12,0.9)";
    c.fillRect(x - 8, y - 26, 16, 26);
    c.fillStyle = "rgba(255,215,150,0.9)";
    c.fillRect(x - 8, y - 26, 16, 2);
    glow(c, x, y - 30, 18, [255, 190, 100], 0.6 * (0.7 + 0.3 * Math.sin(time * 2.2 + k)));
  }
  const mine = Math.min(6, counts.mine);
  for (let k = 0; k < mine; k++) {
    const x = w * (0.09 + k * 0.164);
    const y = wallY(x) - 44;
    const pulse = 0.6 + 0.4 * Math.sin(time * 3 + k);
    glow(c, x, y, 20, [120, 225, 255], 0.55 * pulse);
    c.fillStyle = `rgba(150,235,255,${(0.85 * pulse + 0.1).toFixed(3)})`;
    c.beginPath();
    c.arc(x, y, 3.4, 0, Math.PI * 2);
    c.fill();
  }
  const mast = (x: number) => {
    const base = hh * 0.86;
    const top = hh * 0.62;
    c.strokeStyle = "rgba(180,215,235,0.5)";
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(x - 12 * u, base);
    c.lineTo(x, top);
    c.lineTo(x + 12 * u, base);
    c.stroke();
    for (let k = 1; k < 5; k++) {
      const yy = base - (base - top) * (k / 5);
      const ww = 12 * u * (k / 5);
      c.beginPath();
      c.moveTo(x - ww, yy);
      c.lineTo(x + ww, yy);
      c.stroke();
    }
    glow(c, x, top, 16, [120, 225, 255], 0.8);
    for (let k = 0; k < 3; k++) {
      const ph = (time * 0.4 + k * 0.33) % 1;
      c.beginPath();
      c.arc(x, top, 10 + ph * 70 * u, Math.PI * 1.15, Math.PI * 1.85);
      c.strokeStyle = `rgba(120,225,255,${(0.45 * (1 - ph)).toFixed(3)})`;
      c.lineWidth = 1.4;
      c.stroke();
    }
  };
  mast(w * 0.14);
  mast(w * 0.9);
  const satProg = ((time * 0.035 + 0.15) % 1.25);
  const satX = satProg * w;
  const satY = hh * 0.16 - Math.sin(satProg * Math.PI) * hh * 0.06;
  c.save();
  const tr = c.createLinearGradient(satX - 120, satY, satX, satY);
  tr.addColorStop(0, "rgba(150,230,255,0)");
  tr.addColorStop(1, "rgba(150,230,255,0.5)");
  c.strokeStyle = tr;
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(satX - 120, satY + 10);
  c.lineTo(satX, satY);
  c.stroke();
  c.restore();
  glow(c, satX, satY, 14, [160, 235, 255], 0.9);
  c.fillStyle = "#d6f6ff";
  c.beginPath();
  c.arc(satX, satY, 2.2, 0, Math.PI * 2);
  c.fill();
  const cols = ["rgba(120,225,255,0.5)", "rgba(255,200,130,0.5)", "rgba(120,225,255,0.35)", "rgba(255,170,110,0.4)", "rgba(150,235,220,0.3)"];
  for (let k = 0; k < cols.length; k++) {
    c.save();
    c.beginPath();
    for (let x = 0; x <= w; x += 6) {
      const y = hh * (0.5 + k * 0.022) + Math.sin(x * (0.012 + k * 0.002) + time * (0.8 + k * 0.15) + k * 1.7) * (5 + k * 1.5) + Math.sin(x * 0.004 - time * 0.4 + k) * 10;
      if (x === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.strokeStyle = cols[k];
    c.globalAlpha = 0.26;
    c.lineWidth = 5;
    c.stroke();
    c.globalAlpha = 1;
    c.lineWidth = 1.3;
    c.stroke();
    c.restore();
  }
  for (let i = 0; i < 40; i++) {
    const prog = ((time * (0.05 + h(i * 2.3) * 0.06) + h(i * 4.1)) % 1);
    const x = h(i * 1.9) * w;
    const y = wallY(x) - prog * hh * 0.4;
    c.fillStyle = `rgba(255,205,140,${(0.6 * (1 - prog)).toFixed(3)})`;
    c.beginPath();
    c.arc(x, y, 1.2 + h(i * 3.3) * 1.2, 0, Math.PI * 2);
    c.fill();
  }
}

// ---------- Scene 8 · 1994 接入互联网 ----------
function scene1994(c: Ctx, w: number, hh: number, t: number, time: number) {
  const u = hh / 800;
  const sky = c.createLinearGradient(0, 0, 0, hh);
  sky.addColorStop(0, "#020611");
  sky.addColorStop(0.5, "#05202f");
  sky.addColorStop(0.78, "#0b3a44");
  sky.addColorStop(1, "#04101a");
  c.fillStyle = sky; c.fillRect(0, 0, w, hh);
  glow(c, w * 0.5, hh * 0.72, hh * 0.5, [60, 190, 210], 0.2);
  drawStars(c, w, hh, 36, 94.2, time);
  const hy = hh * 0.62;
  c.save();
  c.strokeStyle = "rgba(80, 220, 230, 0.15)";
  c.lineWidth = 1;
  for (let i = 0; i < 12; i++) {
    const y = hy + (hh - hy) * Math.pow(i / 11, 2.2);
    c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke();
  }
  for (let i = -12; i <= 12; i++) {
    c.beginPath(); c.moveTo(w / 2 + i * w * 0.012, hy); c.lineTo(w / 2 + i * w * 0.11, hh); c.stroke();
  }
  c.restore();
  for (let k = 0; k < 3; k++) {
    c.beginPath();
    for (let x = 0; x <= w; x += 8) {
      const xx = x / w;
      const y = hy + Math.sin(xx * Math.PI) * (-40 - k * 26) * u + Math.sin(xx * 5 + time * (0.5 + k * 0.2) + k) * 5 * u;
      if (x === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.strokeStyle = `rgba(120, 240, 230, ${(0.24 - k * 0.05).toFixed(3)})`;
    c.lineWidth = 1.3;
    c.stroke();
  }
  for (let k = 0; k < 9; k++) {
    const ph = (time * 0.16 + k / 9) % 1;
    const x = ph * w;
    const y = hy + Math.sin(ph * Math.PI) * -52 * u;
    glow(c, x, y, 10 * u, [150, 255, 235], 0.75);
  }
  const mx = w * 0.66, my = hh * 0.46;
  const mw = 300 * u, mh = 200 * u;
  glow(c, mx + mw / 2, my + mh / 2, 210 * u, [80, 230, 190], 0.16);
  c.fillStyle = "#0a1418";
  c.strokeStyle = "rgba(140, 230, 220, 0.5)";
  c.lineWidth = 2 * u;
  c.beginPath();
  c.roundRect(mx, my, mw, mh, 14 * u);
  c.fill(); c.stroke();
  c.fillStyle = "rgba(20, 60, 48, 0.85)";
  c.beginPath();
  c.roundRect(mx + 16 * u, my + 18 * u, mw - 32 * u, mh - 52 * u, 8 * u);
  c.fill();
  for (let i = 0; i < 7; i++) {
    const lineW = (mw - 60 * u) * (0.35 + h(i * 7.3) * 0.55);
    const typed = Math.min(1, Math.max(0, time * 0.22 - i * 0.12));
    c.fillStyle = `rgba(120, 255, 190, ${(0.35 + 0.25 * Math.sin(time * 2 + i)).toFixed(3)})`;
    c.fillRect(mx + 30 * u, my + 34 * u + i * 15 * u, lineW * typed, 4 * u);
  }
  c.fillStyle = "#0a1418";
  c.fillRect(mx + mw / 2 - 26 * u, my + mh - 4 * u, 52 * u, 14 * u);
  c.fillRect(mx + mw / 2 - 70 * u, my + mh + 8 * u, 140 * u, 8 * u);
  drawWave(c, w, hh, time, { y: hh * 0.44, amp: 6, color: "rgba(120, 240, 220, 0.35)", phase: 1.7 + t * 2 });
}

// ---------- Scene 9 · 2020 北斗三号 ----------
function scene2020(c: Ctx, w: number, hh: number, t: number, time: number) {
  const u = hh / 800;
  const sky = c.createLinearGradient(0, 0, 0, hh);
  sky.addColorStop(0, "#02040d");
  sky.addColorStop(0.55, "#0a1230");
  sky.addColorStop(0.85, "#0e1c3e");
  sky.addColorStop(1, "#04060f");
  c.fillStyle = sky; c.fillRect(0, 0, w, hh);
  drawStars(c, w, hh, 70, 122.4, time);
  const ex = w / 2, ey = hh * 1.62, er = hh * 0.95;
  const eg = c.createRadialGradient(ex, ey - er, er * 0.2, ex, ey, er);
  eg.addColorStop(0, "rgba(30, 70, 120, 0.9)");
  eg.addColorStop(0.6, "#081226");
  eg.addColorStop(1, "#03060f");
  c.beginPath(); c.arc(ex, ey, er, 0, Math.PI * 2); c.fillStyle = eg; c.fill();
  c.beginPath(); c.arc(ex, ey, er, Math.PI * 1.15, Math.PI * 1.85);
  c.strokeStyle = "rgba(110, 200, 255, 0.5)"; c.lineWidth = 2.5 * u; c.stroke();
  glow(c, w / 2, hh * 0.94, hh * 0.4, [70, 160, 255], 0.18);
  for (let i = 0; i < 46; i++) {
    const a = Math.PI * (1.18 + h(i * 3.3) * 0.64);
    const rr = er - 4 * u - h(i * 5.1) * 14 * u;
    const px = ex + Math.cos(a) * rr, py = ey + Math.sin(a) * rr;
    if (py > hh + 6 || py < 0) continue;
    c.fillStyle = `rgba(255, 214, 150, ${(0.25 + 0.35 * Math.sin(time * 1.5 + i)).toFixed(3)})`;
    c.beginPath(); c.arc(px, py, 1.1 * u, 0, Math.PI * 2); c.fill();
  }
  const ox = w / 2, oy = hh * 0.44;
  const orbits = [
    { rx: w * 0.44, ry: hh * 0.115, rot: -0.26, n: 8, speed: 0.07 },
    { rx: w * 0.34, ry: hh * 0.19, rot: 0.42, n: 9, speed: -0.1 },
    { rx: w * 0.47, ry: hh * 0.07, rot: 0.06, n: 7, speed: 0.12 }
  ];
  for (const o of orbits) {
    c.save();
    c.translate(ox, oy);
    c.rotate(o.rot);
    c.beginPath();
    c.ellipse(0, 0, o.rx, o.ry, 0, 0, Math.PI * 2);
    c.strokeStyle = "rgba(130, 200, 255, 0.15)";
    c.lineWidth = 1;
    c.stroke();
    for (let i = 0; i < o.n; i++) {
      const ang = (i / o.n) * Math.PI * 2 + time * o.speed;
      const sx = Math.cos(ang) * o.rx;
      const sy = Math.sin(ang) * o.ry;
      glow(c, sx, sy, 7 * u, [170, 225, 255], 0.7);
      c.fillStyle = "rgba(235, 246, 255, 0.9)";
      c.beginPath(); c.arc(sx, sy, 1.6 * u, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }
  const bx = w * 0.6, by = hh * 0.24;
  glow(c, bx, by, 26 * u, [255, 220, 150], 0.85);
  c.strokeStyle = "rgba(255, 232, 180, 0.55)";
  c.lineWidth = 1.2;
  c.beginPath(); c.moveTo(bx - 34 * u, by); c.lineTo(bx + 34 * u, by); c.moveTo(bx, by - 34 * u); c.lineTo(bx, by + 34 * u); c.stroke();
  c.fillStyle = "rgba(255, 244, 220, 0.95)";
  c.beginPath(); c.arc(bx, by, 2.6 * u, 0, Math.PI * 2); c.fill();
  drawWave(c, w, hh, time, { y: hh * 0.3, amp: 5, color: "rgba(140, 200, 255, 0.28)", phase: 3.1 + t * 2 });
}
function drawBurst(c: Ctx, w: number, hh: number, age: number) {
  const cx = w * 0.5;
  const cy = hh * 0.52;
  for (let k = 0; k < 3; k++) {
    const r = (age * 0.55 + k * 0.07) * hh;
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.strokeStyle = `rgba(255,205,140,${(0.5 * (1 - age) * (1 - k * 0.25)).toFixed(3)})`;
    c.lineWidth = 2 - k * 0.5;
    c.stroke();
  }
  glow(c, cx, cy, hh * 0.25 * (1 - age) + 40, [255, 190, 110], 0.35 * (1 - age));
}

type SceneFn = (c: Ctx, w: number, hh: number, t: number, time: number, counts: Counts) => void;
const SCENES: SceneFn[] = [sceneCover, sceneLonggang, sceneRuijin, sceneChangzheng, sceneYanan, sceneShanghai, scene1949, scene1987, scene1994, scene2020, sceneToday];

export default function WaveCanvas({ progressRef, countsRef, burstRef }: {
  progressRef: RefObject<Progress>;
  countsRef: RefObject<Counts>;
  burstRef: RefObject<{ scene: number; at: number } | null>;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const c = canvas.getContext("2d");
    if (!c) return;
    let w = window.innerWidth, hh = window.innerHeight, dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      hh = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(hh * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t0 = performance.now();
    let raf = 0;
    let paused = false;
    const smooth = { pos: 0, init: false };
    const loop = (now: number) => {
      if (paused) return;
      const time = reduce ? 0 : (now - t0) / 1000;
      const p = progressRef.current;
      const target = Math.max(0, Math.min(SCENES.length - 1, p.scene + Math.max(0, Math.min(1, p.t))));
      if (!smooth.init) { smooth.pos = target; smooth.init = true; }
      smooth.pos += (target - smooth.pos) * (reduce ? 1 : 0.09);
      const pos = Math.max(0, Math.min(SCENES.length - 1, smooth.pos));
      const scene = Math.min(SCENES.length - 1, Math.floor(pos));
      const t = Math.max(0, Math.min(1, pos - scene));
      const counts = countsRef.current;
      SCENES[scene](c, w, hh, t, time, counts);
      if (scene < SCENES.length - 1 && t > 0.4) {
        const f = Math.min(1, (t - 0.4) / 0.6);
        c.save();
        c.globalAlpha = f;
        SCENES[scene + 1](c, w, hh, 0, time, counts);
        c.restore();
      }
      const b = burstRef.current;
      if (b) {
        const age = (now - b.at) / 1500;
        if (age >= 0 && age < 1) drawBurst(c, w, hh, age);
        else if (age >= 1) burstRef.current = null;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const onVis = () => {
      if (document.hidden) {
        paused = true;
        cancelAnimationFrame(raf);
      } else if (paused) {
        paused = false;
        raf = requestAnimationFrame(loop);
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("resize", resize);
    };
  }, [progressRef, countsRef, burstRef]);

  return <canvas ref={ref} className="scene-canvas" aria-hidden="true" />;
}
