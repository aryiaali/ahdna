"use client";

import { useEffect, useState } from "react";

/**
 * صوت آلي: يقرأ النص بصوت الجهاز العربي (Web Speech API). ما يحتاج إنترنت ولا خادم.
 * يقرأ نصًّا واحدًا بس في نفس الوقت، والنص الطويل يتقسّم جملًا عشان بعض المتصفحات توقف بعد ثوانٍ.
 */
let current: string | null = null;
const subs = new Set<(id: string | null) => void>();
const setCurrent = (id: string | null) => { current = id; subs.forEach((f) => f(id)); };

function arVoice() {
  const vs = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("ar"));
  return vs.find((v) => /sa/i.test(v.lang)) ?? vs[0] ?? null;
}

export function stopSpeaking() {
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  setCurrent(null);
}

function speak(id: string, text: string) {
  stopSpeaking();
  const parts = text.replace(/\s+/g, " ").match(/[^.!?؟:\n،]{1,180}[.!?؟:\n،]?|\S.{0,179}/g) ?? [text];
  const voice = arVoice();
  setCurrent(id);
  parts.forEach((p, i) => {
    const u = new SpeechSynthesisUtterance(p.trim());
    u.lang = voice?.lang ?? "ar-SA";
    if (voice) u.voice = voice;
    u.rate = 0.95;
    if (i === parts.length - 1) u.onend = () => { if (current === id) setCurrent(null); };
    u.onerror = () => { if (current === id) setCurrent(null); };
    speechSynthesis.speak(u);
  });
}

export default function Speak({ id, text, className = "" }: { id: string; text: string; className?: string }) {
  const [now, setNow] = useState<string | null>(null);
  const [ok, setOk] = useState(true);
  useEffect(() => {
    if (typeof speechSynthesis === "undefined") { setOk(false); return; }
    subs.add(setNow); setNow(current);
    return () => { subs.delete(setNow); };
  }, []);
  // لما يطلع من الصفحة يوقف الصوت
  useEffect(() => () => { if (current === id) stopSpeaking(); }, [id]);
  if (!ok) return null;
  const on = now === id;
  return (
    <button type="button" onClick={() => (on ? stopSpeaking() : speak(id, text))} aria-pressed={on}
      aria-label={on ? "إيقاف القراءة الصوتية" : "الاستماع بالصوت الآلي"} title={on ? "إيقاف" : "استماع"}
      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs ${on ? "border-ahd bg-ahd/15 font-bold text-ahd" : "border-line text-mute"} ${className}`}>
      <span aria-hidden>{on ? "⏹" : "🔊"}</span>{on ? "إيقاف" : "استماع"}
    </button>
  );
}
