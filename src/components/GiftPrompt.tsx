"use client";

import { useG } from "./useG";
import { useEffect, useState } from "react";
import { collection, doc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useApp } from "./AppData";
import type { Kind } from "@/lib/types";

const NAMES: Record<Kind, string> = {
  ashura: "زيارة عاشوراء", ahd: "دعاء العهد", zahra: "تسبيحة الزهراء عليها السلام", layl: "صلاة الليل",
  riwaya: "الرواية", amal: "العمل", tawassul: "دعاء التوسل",
};
const MAHDI = "أُهدي ثوابها لصاحب الزمان عليه السلام";

/** لما يسوّي عمل فوق الحد اليومي للنقاط: المرة الزيادة هدية، ونسأله لمن يهدي ثوابها */
export default function GiftPrompt() {
  const G = useG();
  const { me, circle, circles } = useApp();
  const [g, setG] = useState<{ kind: Kind; day: string } | null>(null);
  const [mahdi, setMahdi] = useState(true);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [thanks, setThanks] = useState(false);

  useEffect(() => {
    const on = (e: Event) => { setG((e as CustomEvent).detail); setMahdi(true); setText(""); };
    window.addEventListener("ahdna:gift", on);
    return () => window.removeEventListener("ahdna:gift", on);
  }, []);
  useEffect(() => { if (!thanks) return; const t = setTimeout(() => setThanks(false), 2500); return () => clearTimeout(t); }, [thanks]);

  async function give() {
    if (!g) return;
    setBusy(true);
    try {
      // نفس الهدية بنفس رقمها في كل مجموعاتي
      const id = doc(collection(db, "circles", circle.id, "gifts")).id;
      const gift = () => ({ uid: me.id, kind: g.kind, day: g.day, mahdi, text: text.trim().slice(0, 300), at: serverTimestamp() });
      await setDoc(doc(db, "circles", circle.id, "gifts", id), gift());
      await Promise.all(circles.filter((c) => c !== circle.id).map((c) => setDoc(doc(db, "circles", c, "gifts", id), gift()).catch(() => {})));
      setG(null); setThanks(true);
    } catch { /* إذا ما انحفظ، القراءة نفسها محفوظة */ setG(null); }
    setBusy(false);
  }

  return (
    <>
      {g && (
        <div className="fixed inset-0 z-50 grid place-items-end bg-black/50 p-3 sm:place-items-center" role="dialog" aria-modal="true" aria-label="إهداء العمل" onClick={() => setG(null)}>
          <div className="card w-full max-w-md p-5" onClick={(e) => e.stopPropagation()}>
            <p className="text-center text-4xl" aria-hidden>🎁</p>
            <h2 className="mt-1 text-center font-serif text-2xl font-bold">هذه المرّة هدية</h2>
            <p className="mt-1 text-center text-sm text-mute">اكتملت نقاط {NAMES[g.kind]} لهذا اليوم، فلا نقاط لهذه المرّة. {G("أتحبّ أن تُهدي ثوابها؟", "أتحبّين أن تُهدي ثوابها؟")}</p>
            <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-ahd/60 bg-ahd/10 px-4 py-3">
              <input type="checkbox" checked={mahdi} onChange={(e) => setMahdi(e.target.checked)} className="h-5 w-5 accent-[var(--ahd)]" />
              <span className="font-serif text-lg font-semibold leading-snug">{MAHDI}</span>
            </label>
            <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={300} rows={3}
              placeholder={G("ويمكنك أن تكتب لمَن تُهديها أيضًا…", "ويمكنكِ أن تكتبي لمَن تُهدينها أيضًا…") + " (مثلًا: لروح الوالدين، للمؤمنين والمؤمنات)"}
              className="mt-3 w-full rounded-2xl border border-line bg-card px-4 py-3 text-base leading-relaxed" />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button className="btn-solid py-3" onClick={give} disabled={busy || (!mahdi && !text.trim())}>أُهديها 🤍</button>
              <button className="btn py-3" onClick={() => setG(null)}>لا، سجِّلها فقط</button>
            </div>
          </div>
        </div>
      )}
      {thanks && <div className="fixed inset-x-0 top-[calc(16px+env(safe-area-inset-top))] z-50 mx-auto w-fit rounded-full bg-band px-5 py-2.5 text-band-ink shadow-lg" role="status">تقبَّل الله 🤍 حُفِظت الهدية</div>}
    </>
  );
}
