"use client";

import { useEffect, useState } from "react";
import { addDoc, collection, deleteDoc, doc, onSnapshot, query, serverTimestamp, updateDoc, where, type Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useApp } from "./AppData";
import Avatar, { displayName } from "./Avatar";
import { pingPush } from "@/lib/push";

/**
 * رسائل منبثقة خاصة: صاحبة المجموعة تختار مَن تطلع له الرسالة وتكتبها،
 * فتطلع له نافذة لما يفتح التطبيق (مثل مفاجأة سيد محمد). ما يشوفها إلا اللي اختارتهم.
 * circles/{cid}/popups/{id} = { from, to: [uid], text, mode: "once" | "every", at, seen: { uid: true } }
 */

type Popup = { id: string; from: string; to: string[]; text: string; mode: "once" | "every"; at: number; seen: Record<string, boolean> };
const SESSION = "ahdna:popupsShown";

const read = (d: { id: string; get: (k: string) => unknown }): Popup => ({
  id: d.id, from: String(d.get("from") ?? ""), to: (d.get("to") as string[]) ?? [], text: String(d.get("text") ?? ""),
  mode: d.get("mode") === "every" ? "every" : "once", at: (d.get("at") as Timestamp | null)?.toMillis() ?? Date.now(),
  seen: (d.get("seen") as Record<string, boolean>) ?? {},
});

/** النافذة عند المستلم */
export function PopupInbox() {
  const { me, members, circle } = useApp();
  const [list, setList] = useState<Popup[]>([]);
  const [shown, setShown] = useState<string[]>([]);
  useEffect(() => {
    const q = query(collection(db, "circles", circle.id, "popups"), where("to", "array-contains", me.id));
    return onSnapshot(q, (s) => setList(s.docs.map(read).sort((a, b) => a.at - b.at)), () => {});
  }, [circle.id, me.id]);
  useEffect(() => { try { setShown(JSON.parse(sessionStorage.getItem(SESSION) || "[]")); } catch {} }, []);

  // «مرة وحدة»: لين ما يقفلها. «كل ما يفتح التطبيق»: مرة بكل فتحة
  const cur = list.find((p) => (p.mode === "once" ? !p.seen[me.id] : !shown.includes(p.id)));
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
      <div className="w-full max-w-md rounded-3xl bg-card p-6 text-center shadow-xl" onClick={(e) => e.stopPropagation()}>
        {from && <div className="mx-auto w-fit"><Avatar p={from} size={64} /></div>}
        <p id="pop-t" className="mt-3 text-sm text-mute">رسالة من {from ? displayName(from, me.id) : "أحد أفراد المجموعة"} 💌</p>
        <p className="mt-3 whitespace-pre-line font-serif text-xl leading-relaxed">{cur.text}</p>
        <button autoFocus onClick={close} aria-label="إغلاق الرسالة" className="mt-5 w-full rounded-2xl bg-band py-3 text-lg font-bold text-band-ink">🤍</button>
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
    if (!v || !to.length) return;
    setBusy(true); setMsg("");
    try {
      await addDoc(collection(db, "circles", circle.id, "popups"), { from: me.id, to, text: v, mode, at: serverTimestamp(), seen: {} });
      pingPush(circles, circle.id);
      setText(""); setTo([]); setMsg("أُرسِلت الرسالة ✓");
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
          <span className="text-sm font-semibold">الرسالة</span>
          <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} rows={4} required
            className="w-full rounded-2xl border border-line bg-card px-4 py-3 text-base leading-relaxed" />
        </label>
        <fieldset className="grid grid-cols-2 gap-1 rounded-xl bg-empty p-1">
          <legend className="sr-only">متى تظهر</legend>
          {([["once", "مرةً واحدة"], ["every", "كلّما فتح التطبيق"]] as const).map(([v, l]) => (
            <button key={v} type="button" onClick={() => setMode(v)} aria-pressed={mode === v}
              className={`min-h-11 rounded-lg text-sm font-medium ${mode === v ? "bg-card shadow-sm" : "text-mute"}`}>{l}</button>
          ))}
        </fieldset>
        <button className="btn-solid py-3" disabled={busy || !text.trim() || !to.length}>إرسال</button>
        {msg && <p role="status" className="text-sm text-mute">{msg}</p>}
      </form>

      {sent.length > 0 && (
        <div className="grid gap-2">
          <h3 className="text-sm font-semibold">رسائلكِ المرسلة</h3>
          <ul className="grid gap-2">
            {sent.map((p) => (
              <li key={p.id} className="rounded-2xl bg-empty/50 p-3">
                <p className="line-clamp-2 text-sm">{p.text}</p>
                <p className="mt-1 text-xs text-mute">
                  إلى {p.to.map((id) => `${name(id)}${p.seen[id] ? " ✓ قرأها" : ""}`).join("، ")} · {p.mode === "once" ? "مرةً واحدة" : "كلّما فتح التطبيق"}
                </p>
                <button onClick={() => deleteDoc(doc(db, "circles", circle.id, "popups", p.id)).catch(() => {})}
                  className="btn mt-2 min-h-11 text-sm">{p.mode === "every" ? "إيقافها وحذفها" : "حذف"}</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
