"use client";

import { royalSrc, useRoyal } from "@/lib/royal";
import LuxIcon from "./LuxIcon";
import { useEffect, useState } from "react";
import { pingPush } from "@/lib/push";
import { collection, doc, getDoc, limit, onSnapshot, orderBy, query, serverTimestamp, writeBatch, type Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useApp } from "./AppData";
import Link from "./Link";
import { displayName } from "./Avatar";
import { fmtNum } from "@/lib/dates";
import PushPrompt from "./PushPrompt";

type Pic = { id: string; uid: string; thumb: string; at: Timestamp | null };

/** هل أقدر أشوف المعرض؟ (المسموح لهم مكتوبين في private/gallery: آريا وسيد محمد بس) */
export function useGalleryAccess() {
  const { me, circle } = useApp();
  const [ok, setOk] = useState(false);
  useEffect(() => {
    setOk(false);
    getDoc(doc(db, "circles", circle.id, "private", "gallery"))
      .then((s) => setOk(((s.get("uids") as string[] | undefined) ?? []).includes(me.id)), () => setOk(false));
  }, [circle.id, me.id]);
  return ok;
}

const SEEN = "ahdna:gallerySeen";

/** فيه صورة جديدة من الثاني ما شفتها؟ */
function useNewPhotos(ok: boolean) {
  const { me, circle } = useApp();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!ok) return;
    const q = query(collection(db, "circles", circle.id, "gallery"), orderBy("at", "desc"), limit(20));
    return onSnapshot(q, (s) => {
      let seen = 0;
      try { seen = Number(localStorage.getItem(SEEN) || 0); } catch {}
      setN(s.docs.filter((d) => d.get("uid") !== me.id && ((d.get("at") as Timestamp | null)?.toMillis() ?? 0) > seen).length);
    }, () => {});
  }, [ok, circle.id, me.id]);
  return n;
}

/** يصغّر الصورة ويحوّلها JPEG أصغر من maxLen حرف */
export async function toJpeg(file: File, maxSide: number, maxLen: number): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    let side = maxSide;
    for (let tries = 0; tries < 8; tries++) {
      const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * k);
      c.height = Math.round(img.naturalHeight * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      for (const q of [0.85, 0.75, 0.65, 0.55]) {
        const out = c.toDataURL("image/jpeg", q);
        if (out.length < maxLen) return out;
      }
      side = Math.round(side * 0.8);
    }
    throw new Error("too big");
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** زر المعرض في الرئيسية (يطلع للمسموح لهم بس) */
export function GalleryTile() {
  const ok = useGalleryAccess();
  const fresh = useNewPhotos(ok);
  if (!ok) return null;
  return (
    <section className="mx-auto max-w-5xl px-4 pt-4" aria-label="معرضنا">
      <Link href="/gallery/" className="flex items-center gap-4 card p-4">
        <span className="relative shrink-0">
          <LuxIcon glyph="gallery" />
          {fresh > 0 && <span className="absolute -end-1 -top-1 h-4 w-4 rounded-full border-2 border-card bg-ashura" aria-hidden />}
        </span>
        <span className="flex-1 leading-tight">
          <b className="block font-serif text-2xl">معرضنا</b>
          <small className={fresh ? "font-semibold text-ashura" : "text-mute"}>{fresh ? `${fresh === 1 ? "صورة جديدة" : fresh === 2 ? "صورتان جديدتان" : `${fmtNum(fresh)} صور جديدة`} 📷` : "صوركما معًا في مكان واحد ❤️"}</small>
        </span>
        <span className="lux-chev text-2xl leading-none text-mute" aria-hidden>‹</span>
      </Link>
    </section>
  );
}

export default function Gallery() {
  const royal = useRoyal();
  const { me, members, circle, circles } = useApp();
  const ok = useGalleryAccess();
  const [checked, setChecked] = useState(false);
  const [pics, setPics] = useState<Pic[]>([]);
  const [busy, setBusy] = useState<{ i: number; n: number } | null>(null);
  const [err, setErr] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const [full, setFull] = useState<Record<string, string>>({});

  useEffect(() => { const t = setTimeout(() => setChecked(true), 2500); return () => clearTimeout(t); }, []);
  useEffect(() => {
    if (!ok) return;
    setChecked(true);
    const q = query(collection(db, "circles", circle.id, "gallery"), orderBy("at", "desc"));
    return onSnapshot(q, (s) => {
      setPics(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Pic, "id">) })));
      try { localStorage.setItem(SEEN, String(Date.now())); } catch {}
    }, () => setErr("تعذّر تحميل الصور. يُرجى التحقّق من الاتصال بالإنترنت ثم تحديث الصفحة."));
  }, [ok, circle.id]);

  const cur = open === null ? null : pics[open] ?? null;
  useEffect(() => {
    if (!cur || full[cur.id]) return;
    getDoc(doc(db, "circles", circle.id, "photos", cur.id))
      .then((s) => { const p = s.get("photo") as string | undefined; if (p) setFull((f) => ({ ...f, [cur.id]: p })); }, () => {});
  }, [cur, full, circle.id]);
  useEffect(() => { if (open !== null && open >= pics.length) setOpen(pics.length ? pics.length - 1 : null); }, [open, pics.length]);

  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    setErr("");
    const list = Array.from(files).filter((f) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name));
    let failed = 0;
    for (let i = 0; i < list.length; i++) {
      setBusy({ i: i + 1, n: list.length });
      try {
        const [photo, thumb] = await Promise.all([toJpeg(list[i], 1600, 900_000), toJpeg(list[i], 480, 140_000)]);
        const id = doc(collection(db, "circles", circle.id, "gallery")).id;
        const b = writeBatch(db);
        b.set(doc(db, "circles", circle.id, "gallery", id), { uid: me.id, thumb, at: serverTimestamp() });
        b.set(doc(db, "circles", circle.id, "photos", id), { uid: me.id, photo });
        await b.commit();
      } catch { failed++; }
    }
    setBusy(null);
    if (failed < list.length) pingPush(circles, circle.id);
    if (failed) setErr(failed === list.length ? "لم تُرفَع الصور. يُرجى المحاولة مرةً أخرى." : `لم يُرفَع ${fmtNum(failed)} من الصور. يُرجى إعادة اختيارها.`);
  };

  const remove = async (p: Pic) => {
    if (!confirm("حذف هذه الصورة؟ ستُحذَف لديكما معًا، ولا يمكن التراجع عن ذلك.")) return;
    try {
      const b = writeBatch(db);
      b.delete(doc(db, "circles", circle.id, "gallery", p.id));
      b.delete(doc(db, "circles", circle.id, "photos", p.id));
      await b.commit();
    } catch { setErr("لم تُحذَف الصورة. يُرجى المحاولة مرةً أخرى."); }
  };

  const who = (uid: string) => uid === me.id ? "أنا" : displayName(members.find((m) => m.id === uid), me.id);
  const when = (t: Timestamp | null) => t ? t.toDate().toLocaleDateString("ar-SA-u-ca-gregory", { day: "numeric", month: "long", year: "numeric" }) : "…";

  return (
    <main>
      <header className="bg-band px-4 pb-6 pt-[calc(24px+env(safe-area-inset-top))] text-band-ink">
        <div className="mx-auto max-w-3xl">
          <Link href="/" className="inline-flex min-h-11 items-center text-sm text-band-mute">→ الرئيسية</Link>
          <h1 className="mt-2 flex items-center gap-3 font-serif text-4xl font-bold"><img src={royalSrc("/gallery-icon.png", royal)} alt="" className="h-14 w-14 rounded-2xl shadow-md" />معرضنا</h1>
          <p className="mt-1 text-sm text-band-mute">صوركما معًا، لا يراها أحدٌ غيركما 🤍</p>
        </div>
      </header>

      <section className="mx-auto max-w-3xl px-4 py-5">
        {!ok ? (
          <p className="text-center text-mute">{checked ? "هذا المعرض خاص." : "لحظة…"}</p>
        ) : (
          <>
            <PushPrompt />
            <label className={`flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-ahd px-5 py-4 text-lg font-bold text-white on-ahd ${busy ? "pointer-events-none opacity-70" : ""}`}>
              {busy ? `جارٍ الرفع ${fmtNum(busy.i)} من ${fmtNum(busy.n)}…` : "＋ أضِف صورًا"}
              <input type="file" accept="image/*" multiple className="sr-only" disabled={!!busy}
                onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
            </label>
            {err && <p className="mt-3 text-sm text-ashura" role="alert">{err}</p>}
            {pics.length === 0 && !busy && <p className="mt-8 text-center text-mute">لا توجد صور بعد. أوّل صورة تضيفانها ستظهر هنا 🤍</p>}
            <ul className="mt-4 grid grid-cols-3 gap-1.5 sm:grid-cols-4">
              {pics.map((p, i) => (
                <li key={p.id}>
                  <button onClick={() => setOpen(i)} className="block aspect-square w-full overflow-hidden rounded-xl bg-empty" aria-label={`صورة من ${who(p.uid)}`}>
                    <img src={p.thumb} alt="" className="h-full w-full object-cover" loading="lazy" />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {cur && open !== null && (
        <div role="dialog" aria-modal="true" aria-label="الصورة" className="fixed inset-0 z-50 flex flex-col bg-black text-white">
          <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-[calc(12px+env(safe-area-inset-top))] text-sm">
            <button onClick={() => setOpen(null)} className="rounded-full bg-white/15 px-4 py-2">✕ إغلاق</button>
            <span className="text-white/70">{who(cur.uid)} · {when(cur.at)}</span>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center">
            <img src={full[cur.id] ?? cur.thumb} alt="" className="max-h-full max-w-full object-contain" />
            {open > 0 && <button onClick={() => setOpen(open - 1)} aria-label="السابقة" className="absolute right-2 rounded-full bg-white/15 px-3 py-2 text-2xl">›</button>}
            {open < pics.length - 1 && <button onClick={() => setOpen(open + 1)} aria-label="التالية" className="absolute left-2 rounded-full bg-white/15 px-3 py-2 text-2xl">‹</button>}
          </div>
          <div className="flex justify-center gap-3 px-4 pb-[calc(16px+env(safe-area-inset-bottom))] pt-3 text-sm">
            {full[cur.id] && <a href={full[cur.id]} download={`ahdna-${cur.id}.jpg`} className="rounded-full bg-white/15 px-4 py-2">⬇ حفظ</a>}
            {cur.uid === me.id && <button onClick={() => remove(cur)} className="rounded-full bg-ashura px-4 py-2 font-semibold">حذف</button>}
          </div>
        </div>
      )}
    </main>
  );
}
