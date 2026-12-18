"use client";

import { useEffect, useState } from "react";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useApp } from "./AppData";


/** تسجيلات جاهزة مختارة، تشتغل مباشرة بدون ما أحد يلصق رابط (وتقدرون تغيّرونها من «تغيير») */
const DEFAULTS: Record<string, string> = {};

/** يطلع رقم الفيديو من أي رابط يوتيوب (youtu.be، watch?v=، shorts، live، embed) */
export function youtubeId(url: string): string | null {
  const s = url.trim();
  const m = s.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/))([\w-]{11})/);
  return m ? m[1] : /^[\w-]{11}$/.test(s) ? s : null;
}

/** روابط الاستماع المشتركة بالمجموعة: circles/{cid}/shared/audio = { links: { slug: رقم الفيديو } } */
function useAudioLinks() {
  const { circle } = useApp();
  const [links, setLinks] = useState<Record<string, string> | null>(null);
  useEffect(() => onSnapshot(doc(db, "circles", circle.id, "shared", "audio"),
    (s) => setLinks((s.get("links") as Record<string, string> | undefined) ?? {}), () => setLinks({})), [circle.id]);
  const save = (slug: string, id: string | null) =>
    setDoc(doc(db, "circles", circle.id, "shared", "audio"), { links: { ...(links ?? {}), [slug]: id ?? "" }, at: serverTimestamp() });
  return { links, save };
}

/** خيار الاستماع فوق النص: مشغّل يوتيوب يشتغل وإنت تقرأ */
export default function Listen({ slug, title }: { slug: string; title: string }) {
  const { links, save } = useAudioLinks();
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(false);
  const [url, setUrl] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  if (links === null) return null;
  const id = links[slug] ?? DEFAULTS[slug] ?? "";
  const has = !!id;
  const search = `https://www.youtube.com/results?search_query=${encodeURIComponent(title)}`;

  async function submit() {
    const v = youtubeId(url);
    if (!v) { setErr("هذا ليس رابط يوتيوب. يُنسَخ الرابط من زرّ «مشاركة» في يوتيوب ثم يُلصَق هنا."); return; }
    setBusy(true); setErr("");
    try { await save(slug, v); setEdit(false); setUrl(""); setOpen(true); } catch { setErr("لم يُحفَظ الرابط. يُرجى المحاولة مرةً أخرى."); }
    setBusy(false);
  }

  const form = (
    <div className="mt-3 grid gap-2">
      <ol className="list-[arabic-indic] ps-5 text-sm leading-relaxed text-mute">
        <li><a href={search} target="_blank" rel="noopener noreferrer" className="font-semibold text-ahd underline">البحث في يوتيوب عن «{title}»</a></li>
        <li>في التسجيل المناسب: «مشاركة» ← «نسخ الرابط».</li>
        <li>ثم العودة إلى هنا ولصق الرابط، فيُحفَظ لكما معًا.</li>
      </ol>
      <div className="flex gap-2">
        <input value={url} onChange={(e) => setUrl(e.target.value)} inputMode="url" dir="ltr" placeholder="https://youtu.be/…" className="w-0 min-w-0 flex-1 rounded-xl border border-line bg-card px-3 py-2 text-sm" />
        <button onClick={submit} disabled={busy || !url.trim()} className="btn-solid shrink-0">حفظ</button>
      </div>
      {err && <p className="text-sm text-ashura">{err}</p>}
      {has && <button onClick={() => { setEdit(false); setErr(""); }} className="justify-self-start text-sm text-mute underline">إلغاء</button>}
    </div>
  );

  return (
    <section className="card mt-4 overflow-hidden p-4" aria-label="الاستماع">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ahd/15 text-xl" aria-hidden>🎧</span>
        <div className="flex-1 leading-tight">
          <b className="block">استماع لـ{title}</b>
          <small className="text-mute">{has ? "تشغيل التسجيل والقراءة معه" : "اختياري: أضِف تسجيلًا مرةً واحدة فيبقى لكم"}</small>
        </div>
        {has && !edit && <button onClick={() => setOpen((o) => !o)} className="btn-solid shrink-0">{open ? "إخفاء" : "▶ تشغيل"}</button>}
        {!has && !edit && <button onClick={() => setEdit(true)} className="btn shrink-0">إضافة</button>}
      </div>
      {edit && form}
      {id && open && !edit && (
        <>
          <div className="mt-3 aspect-video overflow-hidden rounded-2xl bg-black">
            <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${id}?playsinline=1&rel=0&autoplay=1`} title={title}
              allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
          </div>
          <button onClick={() => setEdit(true)} className="mt-2 text-xs text-mute underline">تغيير التسجيل</button>
        </>
      )}
    </section>
  );
}
