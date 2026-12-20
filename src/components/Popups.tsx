"use client";

import { useEffect, useRef, useState } from "react";
import { collection, deleteDoc, doc, getDoc, onSnapshot, query, serverTimestamp, Timestamp, updateDoc, where, writeBatch } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useApp } from "./AppData";
import Avatar, { displayName } from "./Avatar";
import { pingPush } from "@/lib/push";
import { toJpeg } from "./Gallery";

/**
 * رسائل منبثقة خاصة: صاحبة المجموعة تختار مَن تطلع له الرسالة وتكتبها،
 * فتطلع له نافذة لما يفتح التطبيق (مثل مفاجأة سيد محمد). ما يشوفها إلا اللي اختارتهم.
 * circles/{cid}/popups/{id} = { from, to: [uid], text, mode: "once" | "every", at, showAt?, seen: { uid: true } }
 * showAt: وقت ظهورها (اختياري). قبله ما تطلع للمستلم. photo: صورة JPEG اختيارية داخل المستند نفسه.
 * hideAt: وقت اختفائها (اختياري). بعده ما تطلع، وتنحذف من قاعدة البيانات مع أول تشغيل للتذكيرات.
 * voice: true لو معها تسجيل صوتي، والتسجيل نفسه في circles/{cid}/popvoice/{نفس الرقم} = { from, audio } (كبير، فبمستند لحاله)
 */

type Popup = { id: string; from: string; to: string[]; text: string; mode: "once" | "every"; at: number; show: number; hide: number; photo: string | null; voice: boolean; seen: Record<string, boolean> };
const SESSION = "ahdna:popupsShown";

const read = (d: { id: string; get: (k: string) => unknown }): Popup => ({
  id: d.id, from: String(d.get("from") ?? ""), to: (d.get("to") as string[]) ?? [], text: String(d.get("text") ?? ""),
  mode: d.get("mode") === "every" ? "every" : "once", at: (d.get("at") as Timestamp | null)?.toMillis() ?? Date.now(),
  seen: (d.get("seen") as Record<string, boolean>) ?? {},
  hide: (d.get("hideAt") as Timestamp | null)?.toMillis() ?? Infinity,
  voice: d.get("voice") === true,
  photo: typeof d.get("photo") === "string" ? (d.get("photo") as string) : null,
  show: (d.get("showAt") as Timestamp | null)?.toMillis() ?? (d.get("at") as Timestamp | null)?.toMillis() ?? Date.now(),
});
const VOICE_MAX = 900000; // حروف base64 (تقريبًا دقيقة ونص)
const REC_SECONDS = 90;
const toDataUrl = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(r.error); r.readAsDataURL(b); });
const fmtSec = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`.replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]);

/** التسجيل الصوتي نفسه، يتحمّل بس لما تطلع الرسالة */
function Voice({ cid, id }: { cid: string; id: string }) {
  const [src, setSrc] = useState<string | null | undefined>(undefined);
  useEffect(() => { getDoc(doc(db, "circles", cid, "popvoice", id)).then((d) => setSrc((d.get("audio") as string) ?? null), () => setSrc(null)); }, [cid, id]);
  // يشتغل أول ما تنفتح الرسالة. الجوال أحيانًا يمنع الصوت قبل أي لمسة، فيشتغل مع أول لمسة على الشاشة
  const ref = useRef<HTMLAudioElement>(null);
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!src || !el) return;
    el.play().then(() => setBlocked(false), () => setBlocked(true));
    const go = () => { if (el.paused && !el.ended && el.currentTime === 0) el.play().then(() => setBlocked(false), () => {}); };
    document.addEventListener("pointerdown", go, { once: true, capture: true });
    return () => { document.removeEventListener("pointerdown", go, { capture: true }); el.pause(); };
  }, [src]);
  if (src === null) return <p className="mt-3 text-sm text-mute">تعذّر تحميل التسجيل الصوتي.</p>;
  if (!src) return <div className="mt-3 h-12 animate-pulse rounded-full bg-empty" aria-label="تحميل التسجيل الصوتي" />;
  return (
    <>
      <audio ref={ref} controls autoPlay playsInline src={src} className="mt-3 w-full" aria-label="تسجيل صوتي مع الرسالة" onPlay={() => setBlocked(false)} />
      {blocked && <button type="button" onClick={() => ref.current?.play().catch(() => {})} className="btn mt-2 min-h-11 w-full text-base">▶ استماع للرسالة</button>}
    </>
  );
}

const when = (ms: number) => new Intl.DateTimeFormat("ar", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }).format(ms);
/** قيمة حقل datetime-local بتوقيت الجهاز */
const localInput = (ms: number) => { const d = new Date(ms - new Date(ms).getTimezoneOffset() * 60000); return d.toISOString().slice(0, 16); };

/** النافذة عند المستلم */
export function PopupInbox() {
  const { me, members, circle } = useApp();
  const [list, setList] = useState<Popup[]>([]);
  const [shown, setShown] = useState<string[]>([]);
  useEffect(() => {
    const q = query(collection(db, "circles", circle.id, "popups"), where("to", "array-contains", me.id));
    return onSnapshot(q, (s) => setList(s.docs.map(read).sort((a, b) => a.show - b.show)), () => {});
  }, [circle.id, me.id]);
  useEffect(() => { try { setShown(JSON.parse(sessionStorage.getItem(SESSION) || "[]")); } catch {} }, []);
  // لو التطبيق مفتوح وجا وقت رسالة مجدولة، تطلع بوقتها
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const next = list.flatMap((p) => [p.show, p.hide]).filter((t) => t > now && t < Infinity).sort((a, b) => a - b)[0];
    if (!next) return;
    const t = setTimeout(() => setNow(Date.now()), Math.min(next - now + 500, 2 ** 31 - 1));
    return () => clearTimeout(t);
  }, [list, now]);
  useEffect(() => { const f = () => document.visibilityState === "visible" && setNow(Date.now()); document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f); }, []);

  // «مرة وحدة»: لين ما يقفلها. «كل ما يفتح التطبيق»: مرة بكل فتحة
  const cur = list.find((p) => p.show <= now && p.hide > now && (p.mode === "once" ? !p.seen[me.id] : !shown.includes(p.id)));
  if (!cur) return null;
  const from = members.find((m) => m.id === cur.from);
  const close = () => {
    const next = [...shown, cur.id];
    setShown(next);
    try { sessionStorage.setItem(SESSION, JSON.stringify(next)); } catch {}
    if (!cur.seen[me.id]) updateDoc(doc(db, "circles", circle.id, "popups", cur.id), { [`seen.${me.id}`]: true }).catch(() => {});
  };
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="pop-t" className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={close}>
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl bg-card text-center shadow-xl" onClick={(e) => e.stopPropagation()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {cur.photo && <img src={cur.photo} alt="صورة مع الرسالة" className="max-h-[55vh] w-full object-cover" />}
        <div className="p-6">
        {from && !cur.photo && <div className="mx-auto w-fit"><Avatar p={from} size={64} /></div>}
        <p id="pop-t" className={`${cur.photo ? "" : "mt-3 "}text-sm text-mute`}>رسالة من {from ? displayName(from, me.id) : "أحد أفراد المجموعة"} 💌</p>
        {cur.voice && <Voice cid={circle.id} id={cur.id} />}
        {cur.text && <p className="mt-3 whitespace-pre-line font-serif text-xl leading-relaxed">{cur.text}</p>}
        <button autoFocus onClick={close} aria-label="إغلاق الرسالة" className="mt-5 w-full rounded-2xl bg-band py-3 text-lg font-bold text-band-ink">🤍</button>
        </div>
      </div>
    </div>
  );
}

/** في «حسابي»: لصاحبة المجموعة بس */
export function PopupComposer() {
  const { me, members, circle, circles } = useApp();
  const others = members.filter((m) => m.id !== me.id);
  const [to, setTo] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [mode, setMode] = useState<"once" | "every">("once");
  const [later, setLater] = useState(false);
  const [at, setAt] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [life, setLife] = useState<number>(0); // بالدقائق، ٠ = ما تختفي، -١ = وقت أحدّده
  const [until, setUntil] = useState("");
  const [shrinking, setShrinking] = useState(false);
  const [voice, setVoice] = useState<string | null>(null);
  const [rec, setRec] = useState(0); // ثواني التسجيل، ٠ = ما يسجّل
  const recRef = useRef<MediaRecorder | null>(null);
  useEffect(() => () => { recRef.current?.stream.getTracks().forEach((t) => t.stop()); }, []);
  async function startRec() {
    setMsg("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"].find((t) => MediaRecorder.isTypeSupported?.(t));
      const r = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 48000 });
      const parts: Blob[] = [];
      r.ondataavailable = (e) => e.data.size && parts.push(e.data);
      r.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        recRef.current = null; setRec(0);
        const url = await toDataUrl(new Blob(parts, { type: r.mimeType || type || "audio/mp4" }));
        if (url.length > VOICE_MAX) { setMsg("التسجيل أطول من المسموح. يُرجى تسجيل رسالةٍ أقصر."); return; }
        setVoice(url);
      };
      recRef.current = r; r.start(); setRec(1);
    } catch { setMsg("لم يُسمَح باستخدام الميكروفون. يُرجى السماح له من إعدادات المتصفّح."); }
  }
  const stopRec = () => recRef.current?.state === "recording" && recRef.current.stop();
  useEffect(() => {
    if (!rec) return;
    if (rec > REC_SECONDS) { stopRec(); return; }
    const t = setTimeout(() => setRec((n) => (n ? n + 1 : 0)), 1000);
    return () => clearTimeout(t);
  }, [rec]);
  async function pickAudio(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const url = await toDataUrl(f).catch(() => "");
    if (!url.startsWith("data:audio/")) { setMsg("الملف ليس ملفًّا صوتيًّا."); return; }
    if (url.length > VOICE_MAX) { setMsg("الملف الصوتي كبير. يُرجى اختيار ملفٍ أقصر (دقيقة تقريبًا)."); return; }
    setVoice(url);
  }
  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setShrinking(true); setMsg("");
    try { setPhoto(await toJpeg(f, 1400, 700000)); } catch { setMsg("تعذّر تجهيز الصورة. يُرجى اختيار صورةٍ أخرى."); }
    setShrinking(false);
  }
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [sent, setSent] = useState<Popup[]>([]);
  const owner = circle.owner === me.id;
  useEffect(() => {
    if (!owner) return;
    const q = query(collection(db, "circles", circle.id, "popups"), where("from", "==", me.id));
    return onSnapshot(q, (s) => setSent(s.docs.map(read).sort((a, b) => b.at - a.at)), () => {});
  }, [owner, circle.id, me.id]);
  if (!owner || !others.length) return null;

  const name = (id: string) => displayName(members.find((m) => m.id === id), me.id);
  const toggle = (id: string) => setTo((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  async function send(e: React.FormEvent) {
    e.preventDefault();
    const v = text.trim();
    if ((!v && !voice) || !to.length || rec) return;
    const showAt = later ? new Date(at).getTime() : 0;
    if (later && !(showAt > Date.now())) { setMsg("اختاري وقتًا قادمًا لظهور الرسالة."); return; }
    const start = later ? showAt : Date.now();
    const hideAt = life > 0 ? start + life * 60000 : life < 0 ? new Date(until).getTime() : 0;
    if (life < 0 && !(hideAt > start)) { setMsg("وقت الاختفاء لازم يكون بعد وقت الظهور."); return; }
    setBusy(true); setMsg("");
    try {
      const ref = doc(collection(db, "circles", circle.id, "popups"));
      const b = writeBatch(db);
      b.set(ref, { from: me.id, to, text: v, mode, at: serverTimestamp(), seen: {}, ...(photo ? { photo } : {}), ...(voice ? { voice: true } : {}), ...(later ? { showAt: Timestamp.fromMillis(showAt) } : {}), ...(hideAt ? { hideAt: Timestamp.fromMillis(hideAt) } : {}) });
      if (voice) b.set(doc(db, "circles", circle.id, "popvoice", ref.id), { from: me.id, audio: voice });
      await b.commit();
      if (!later) pingPush(circles, circle.id);
      setText(""); setTo([]); setLater(false); setAt(""); setPhoto(null); setVoice(null); setLife(0); setUntil("");
      setMsg(later ? `جُدوِلت الرسالة، وتظهر ${when(showAt)} ✓` : "أُرسِلت الرسالة ✓");
    } catch { setMsg("لم تُرسَل الرسالة. يُرجى المحاولة مرةً أخرى."); }
    setBusy(false);
  }

  return (
    <section className="card grid gap-4 p-5" aria-labelledby="pc-t">
      <div>
        <h2 id="pc-t" className="font-serif text-2xl font-bold">رسالة خاصة منبثقة</h2>
        <p className="mt-1 text-sm text-mute">اختاري مَن تظهر له، فتطلع له نافذة لما يفتح التطبيق، ولا يراها غيره.</p>
      </div>
      <form className="grid gap-3" onSubmit={send}>
        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-semibold">تظهر لـ</legend>
          {others.map((m) => (
            <label key={m.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl border border-line px-3 py-2">
              <input type="checkbox" checked={to.includes(m.id)} onChange={() => toggle(m.id)} className="h-5 w-5 accent-[var(--ahd)]" />
              <Avatar p={m} size={32} />
              <span className="font-medium">{displayName(m, me.id)}</span>
            </label>
          ))}
        </fieldset>
        <label className="grid gap-1">
          <span className="text-sm font-semibold">الرسالة {voice && <span className="font-normal text-mute">(اختيارية مع التسجيل)</span>}</span>
          <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} rows={4} required={!voice}
            className="w-full rounded-2xl border border-line bg-card px-4 py-3 text-base leading-relaxed" />
        </label>
        <fieldset className="grid grid-cols-2 gap-1 rounded-xl bg-empty p-1">
          <legend className="sr-only">متى تظهر</legend>
          {([["once", "مرةً واحدة"], ["every", "كلّما فتح التطبيق"]] as const).map(([v, l]) => (
            <button key={v} type="button" onClick={() => setMode(v)} aria-pressed={mode === v}
              className={`min-h-11 rounded-lg text-sm font-medium ${mode === v ? "bg-card shadow-sm" : "text-mute"}`}>{l}</button>
          ))}
        </fieldset>
        <div className="grid gap-2">
          <span className="text-sm font-semibold">صورة (اختيارية)</span>
          {photo ? (
            <div className="relative overflow-hidden rounded-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo} alt="الصورة المختارة" className="max-h-64 w-full object-cover" />
              <button type="button" onClick={() => setPhoto(null)} className="btn absolute end-2 top-2 min-h-11 bg-card/90 text-sm">إزالة الصورة</button>
            </div>
          ) : (
            <label className="btn min-h-11 cursor-pointer justify-center text-sm">
              {shrinking ? "تجهيز الصورة…" : "📷 إضافة صورة"}
              <input type="file" accept="image/*" onChange={pick} className="sr-only" disabled={shrinking} />
            </label>
          )}
        </div>
        <div className="grid gap-2">
          <span className="text-sm font-semibold">تسجيل صوتي (اختياري)</span>
          {voice ? (
            <div className="grid gap-2">
              <audio controls src={voice} className="w-full" aria-label="التسجيل الصوتي المختار" />
              <button type="button" onClick={() => setVoice(null)} className="btn min-h-11 text-sm">حذف التسجيل</button>
            </div>
          ) : rec ? (
            <button type="button" onClick={stopRec} className="btn min-h-11 justify-center gap-2 border-red-500/60 text-sm" aria-live="polite">
              <span className="h-3 w-3 animate-pulse rounded-full bg-red-500" aria-hidden /> إيقاف التسجيل · {fmtSec(rec - 1)}
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={startRec} className="btn min-h-11 justify-center text-sm">🎙️ تسجيل</button>
              <label className="btn min-h-11 cursor-pointer justify-center text-sm">
                🎵 ملف صوتي
                <input type="file" accept="audio/*" onChange={pickAudio} className="sr-only" />
              </label>
            </div>
          )}
          {rec > 0 && <p className="text-xs text-mute">يتوقّف التسجيل تلقائيًّا بعد دقيقةٍ ونصف.</p>}
        </div>
        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-semibold">وقت الظهور</legend>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-empty p-1">
            {([[false, "الآن"], [true, "في وقتٍ أحدّده"]] as const).map(([v, l]) => (
              <button key={l} type="button" aria-pressed={later === v}
                onClick={() => { setLater(v); if (v && !at) setAt(localInput(Date.now() + 60 * 60000)); }}
                className={`min-h-11 rounded-lg text-sm font-medium ${later === v ? "bg-card shadow-sm" : "text-mute"}`}>{l}</button>
            ))}
          </div>
          {later && (
            <label className="grid gap-1">
              <span className="text-sm text-mute">التاريخ والساعة</span>
              <input type="datetime-local" value={at} min={localInput(Date.now())} onChange={(e) => setAt(e.target.value)} required
                className="min-h-11 w-full rounded-2xl border border-line bg-card px-4 py-2 text-base" />
            </label>
          )}
        </fieldset>
        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-semibold">تختفي بعد</legend>
          <div className="flex flex-wrap gap-1 rounded-xl bg-empty p-1">
            {([[0, "لا تختفي"], [60, "ساعة"], [1440, "يوم"], [4320, "٣ أيام"], [10080, "أسبوع"], [-1, "وقت أحدّده"]] as const).map(([v, l]) => (
              <button key={v} type="button" aria-pressed={life === v}
                onClick={() => { setLife(v); if (v < 0 && !until) setUntil(localInput((later && at ? new Date(at).getTime() : Date.now()) + 24 * 60 * 60000)); }}
                className={`min-h-11 flex-1 whitespace-nowrap rounded-lg px-2 text-sm font-medium ${life === v ? "bg-card shadow-sm" : "text-mute"}`}>{l}</button>
            ))}
          </div>
          {life < 0 && (
            <label className="grid gap-1">
              <span className="text-sm text-mute">تختفي في</span>
              <input type="datetime-local" value={until} min={localInput(Date.now())} onChange={(e) => setUntil(e.target.value)} required
                className="min-h-11 w-full rounded-2xl border border-line bg-card px-4 py-2 text-base" />
            </label>
          )}
        </fieldset>
        <button className="btn-solid py-3" disabled={busy || shrinking || rec > 0 || (!text.trim() && !voice) || !to.length || (later && !at)}>{later ? "جدولة الرسالة" : "إرسال"}</button>
        {msg && <p role="status" className="text-sm text-mute">{msg}</p>}
      </form>

      {sent.length > 0 && (
        <div className="grid gap-2">
          <h3 className="text-sm font-semibold">رسائلكِ المرسلة</h3>
          <ul className="grid gap-2">
            {sent.map((p) => (
              <li key={p.id} className="rounded-2xl bg-empty/50 p-3">
                <p className="line-clamp-2 text-sm">{p.photo ? "📷 " : ""}{p.voice ? "🎙️ " : ""}{p.text || (p.voice ? "تسجيل صوتي" : "")}</p>
                <p className="mt-1 text-xs text-mute">
                  إلى {p.to.map((id) => `${name(id)}${p.seen[id] ? " ✓ قرأها" : ""}`).join("، ")} · {p.mode === "once" ? "مرةً واحدة" : "كلّما فتح التطبيق"}
                </p>
                <p className="mt-1 text-xs text-mute">
                  {p.show > Date.now() ? `⏰ تظهر ${when(p.show)}` : `ظهرت ${when(p.show)}`}
                  {p.hide < Infinity && (p.hide > Date.now() ? ` · تختفي ${when(p.hide)}` : " · اختفت")}
                </p>
                <button onClick={() => { if (p.voice) deleteDoc(doc(db, "circles", circle.id, "popvoice", p.id)).catch(() => {}); deleteDoc(doc(db, "circles", circle.id, "popups", p.id)).catch(() => {}); }}
                  className="btn mt-2 min-h-11 text-sm">{p.mode === "every" ? "إيقافها وحذفها" : "حذف"}</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
