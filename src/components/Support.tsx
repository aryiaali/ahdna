"use client";

import { useEffect, useRef, useState } from "react";
import { addDoc, collection, limit, onSnapshot, orderBy, query, serverTimestamp, type Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useApp } from "./AppData";
import { displayName } from "./Avatar";

type Note = { id: string; uid: string; text: string; at: Timestamp | null };
const CHIPS = ["أنا فخورة فيك 🤍", "الله يقوّيك", "أنا معك دايماً", "ادعيلي", "تعبان اليوم", "احتاج أسمع صوتك"];
export const SEEN_KEY = "ahdna:notesSeen";

export default function Support() {
  const { me, members } = useApp();
  const [notes, setNotes] = useState<Note[]>([]);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = query(collection(db, "notes"), orderBy("at", "desc"), limit(200));
    return onSnapshot(q, (s) => {
      setNotes(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Note, "id">) })).reverse());
      try { localStorage.setItem(SEEN_KEY, String(Date.now())); } catch {}
    }, () => setErr("تعذّر تحميل الرسائل."));
  }, []);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [notes.length]);

  const send = async (t: string) => {
    const v = t.trim().slice(0, 1000);
    if (!v) return;
    setText(""); setErr("");
    try { await addDoc(collection(db, "notes"), { uid: me.id, text: v, at: serverTimestamp() }); }
    catch { setErr("ما انرسلت، حاول مرة ثانية."); setText(v); }
  };
  const who = (uid: string) => displayName(members.find((m) => m.id === uid), me.id);
  const time = (t: Timestamp | null) => t ? t.toDate().toLocaleString("ar-SA", { weekday: "short", hour: "numeric", minute: "2-digit" }) : "…";

  return (
    <main>
      <header className="bg-band px-4 pb-8 pt-[calc(24px+env(safe-area-inset-top))] text-band-ink">
        <div className="mx-auto max-w-3xl">
          <h1 className="font-serif text-4xl font-bold sm:text-5xl">دعم نفسي</h1>
          <p className="mt-2 text-sm text-band-mute">مساحة خاصة لكم انتم الاثنين، كل واحد يكتب للثاني 🤍</p>
        </div>
      </header>
      <section className="mx-auto max-w-3xl px-4 py-5">
        <div className="grid gap-3">
          {notes.length === 0 && <p className="text-center text-mute">لا توجد رسائل بعد. اكتب أول كلمة طيبة 🤍</p>}
          {notes.map((n) => {
            const mine = n.uid === me.id;
            return (
              <div key={n.id} className={`max-w-[85%] rounded-2xl border px-4 py-3 ${mine ? "ms-auto border-ahd/40 bg-card" : "me-auto border-line bg-empty"}`}>
                <small className="block text-xs text-mute">{mine ? "أنا" : who(n.uid)} · {time(n.at)}</small>
                <p className="mt-1 whitespace-pre-wrap text-lg leading-relaxed">{n.text}</p>
              </div>
            );
          })}
          <div ref={end} />
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          {CHIPS.map((c) => <button key={c} onClick={() => send(c)} className="rounded-full border border-line bg-card px-3 py-2 text-sm">{c}</button>)}
        </div>
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); send(text); }}>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={1000} placeholder="اكتب رسالتك…" aria-label="رسالتك"
            className="min-h-14 flex-1 rounded-2xl border border-line bg-card px-4 py-3 text-lg" />
          <button className="rounded-2xl bg-band px-5 font-bold text-band-ink" disabled={!text.trim()}>إرسال</button>
        </form>
        {err && <p className="mt-2 text-sm text-ashura" role="alert">{err}</p>}
      </section>
    </main>
  );
}
