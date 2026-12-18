"use client";

import { useEffect, useState } from "react";

/**
 * صوت حبّات المسباح: يُولَّد بالكود (Web Audio) بدون ملفات، فيشتغل بدون إنترنت.
 * طقّة الحبّة = ضربتان سريعتان (حبّة تضرب جارتها) من ضجيج مرشَّح + رنّة قصيرة.
 */

const KEY = "ahdna:beadSound";
let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

function ac() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
    noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.05), ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

export function soundOn() {
  try { return localStorage.getItem(KEY) !== "0"; } catch { return true; }
}

/** ضربة وحدة: t وقت البداية، v العلوّ، f تردّد الرنّة */
function clack(c: AudioContext, t: number, v: number, f: number) {
  const out = c.createGain();
  out.connect(c.destination);

  // الضربة: ضجيج قصير جدًا عبر مرشّح نطاق
  const src = c.createBufferSource();
  src.buffer = noise;
  const bp = c.createBiquadFilter();
  bp.type = "bandpass"; bp.frequency.value = f * 1.6; bp.Q.value = 1.2;
  const ng = c.createGain();
  ng.gain.setValueAtTime(v, t);
  ng.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
  src.connect(bp).connect(ng).connect(out);
  src.start(t); src.stop(t + 0.05);

  // رنّة الحبّة: نغمة قصيرة تخفت بسرعة
  const o = c.createOscillator();
  o.type = "sine"; o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(f * 0.92, t + 0.06);
  const og = c.createGain();
  og.gain.setValueAtTime(v * 0.35, t);
  og.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
  o.connect(og).connect(out);
  o.start(t); o.stop(t + 0.08);
}

function chime(c: AudioContext, t: number, f: number, v = 0.12) {
  const o = c.createOscillator(), g = c.createGain();
  o.type = "sine"; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + 1);
}

/** tap: حبّة عادية · step: نهاية مرحلة · done: اكتمل الذكر */
export function bead(kind: "tap" | "step" | "done" = "tap") {
  if (!soundOn()) return;
  const c = ac();
  if (!c) return;
  const t = c.currentTime + 0.005;
  const f = 2100 + Math.random() * 500; // كل حبّة تختلف شوي
  clack(c, t, 0.5, f);
  clack(c, t + 0.016 + Math.random() * 0.01, 0.22, f * 1.12);
  if (kind === "step") chime(c, t + 0.05, 880);
  if (kind === "done") { chime(c, t + 0.05, 660); chime(c, t + 0.25, 880); chime(c, t + 0.45, 1320, 0.1); }
}

export function useBeadSound() {
  const [on, setOn] = useState(true);
  useEffect(() => setOn(soundOn()), []);
  const toggle = () => {
    const v = !on;
    setOn(v);
    try { localStorage.setItem(KEY, v ? "1" : "0"); } catch {}
    if (v) bead();
  };
  return { on, toggle };
}
