"use client";

import { useEffect, useState } from "react";

/**
 * صوت حبّات المسباح: يُولَّد بالكود (Web Audio) بدون ملفات، فيشتغل بدون إنترنت.
 * طقّة الحبّة = ضربتان ناعمتان (حبّة تلمس جارتها) من ضجيج مرشَّح + رنّة دافية خفيفة.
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

/** ضربة وحدة ناعمة: t وقت البداية، v العلوّ، f تردّد الرنّة */
function clack(c: AudioContext, t: number, v: number, f: number) {
  // مرشّح يقصّ الحدّة العالية فيطلع الصوت دافي مثل حبّات خشب/كهرمان
  const soft = c.createBiquadFilter();
  soft.type = "lowpass"; soft.frequency.value = 2600; soft.Q.value = 0.5;
  soft.connect(c.destination);

  // الضربة: ضجيج قصير بدخول ناعم بدل الطقّة الحادّة
  const src = c.createBufferSource();
  src.buffer = noise;
  const bp = c.createBiquadFilter();
  bp.type = "bandpass"; bp.frequency.value = f * 1.3; bp.Q.value = 0.9;
  const ng = c.createGain();
  ng.gain.setValueAtTime(0.0001, t);
  ng.gain.exponentialRampToValueAtTime(v, t + 0.003);
  ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
  src.connect(bp).connect(ng).connect(soft);
  src.start(t); src.stop(t + 0.05);

  // رنّة الحبّة: خفيفة ودافية
  const o = c.createOscillator();
  o.type = "sine"; o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(f * 0.95, t + 0.08);
  const og = c.createGain();
  og.gain.setValueAtTime(0.0001, t);
  og.gain.exponentialRampToValueAtTime(v * 0.4, t + 0.004);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  o.connect(og).connect(soft);
  o.start(t); o.stop(t + 0.1);
}

function chime(c: AudioContext, t: number, f: number, v = 0.05) {
  const o = c.createOscillator(), g = c.createGain();
  o.type = "sine"; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + 1.3);
}

/** tap: حبّة عادية · step: نهاية مرحلة · done: اكتمل الذكر */
export function bead(kind: "tap" | "step" | "done" = "tap") {
  if (!soundOn()) return;
  const c = ac();
  if (!c) return;
  const t = c.currentTime + 0.005;
  const f = 1300 + Math.random() * 250; // كل حبّة تختلف شوي
  clack(c, t, 0.16, f);
  clack(c, t + 0.02 + Math.random() * 0.01, 0.06, f * 1.08);
  if (kind === "step") chime(c, t + 0.06, 660);
  if (kind === "done") { chime(c, t + 0.06, 523); chime(c, t + 0.3, 659); chime(c, t + 0.55, 784, 0.04); }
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
