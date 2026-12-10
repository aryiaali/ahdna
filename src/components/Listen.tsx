"use client";

import { useEffect, useState } from "react";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useApp } from "./AppData";


/** تسجيلات جاهزة مختارة، تشتغل مباشرة بدون ما أحد يلصق رابط (وتقدرون تغيّرونها من «تغيير») */
const DEFAULTS: Record<string, string> = {};
/** ملفات صوت مرفوعة مع التطبيق نفسه (ما تنحفظ بالمستودع) */
const FILES: Record<string, { src: string; by: string }[]> = {
  ahd: [{ src: "/audio/ahd-67ac5d088fe2ff03.m4a", by: "علي بوحمد" }, { src: "/audio/ahd2-faab048aa7335303.m4a", by: "عبد الحي قمبر" }],
  ashura: [
    { src: "/audio/ash-qambar-af8aa54f35a8.m4a", by: "عبد الحي قمبر" },
    { src: "/audio/ash-quraish-9e0f830cb74a.m4a", by: "مرتضى قريش" },
    { src: "/audio/ash-fatlawi-9c17213b8bc5.m4a", by: "أحمد الفتلاوي" },
    { src: "/audio/ash-fani-3ea047cba187.m4a", by: "علي فاني" },
  ],
};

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
  const [pick, setPick] = useState(0);
  if (links === null) return null;
  const files = FILES[slug] ?? [];
  const file = files[Math.min(pick, files.length - 1)]?.src ?? "";
  const id = file ? "" : links[slug] ?? DEFAULTS[slug] ?? "";
  const has = !!(id || file);
  const search = `https://www.youtube.com/results?search_query=${encodeURIComponent(title)}`;

  async function submit() {
    const v = youtubeId(url);
    if (!v) { setErr("هذا ليس رابط يوتيوب. انسخ الرابط من زرِّ «مشاركة» في يوتيوب والصقه هنا."); return; }
    setBusy(true); setErr("");
    try { await save(slug, v); setEdit(false); setUrl(""); setOpen(true); } catch { setErr("لم يُحفَظ، حاوِل مرةً أخرى."); }
    setBusy(false);
  }

  const form = (
    <div className="mt-3 grid gap-2">
      <ol className="list-[arabic-indic] ps-5 text-sm leading-relaxed text-mute">
        <li><a href={search} target="_blank" rel="noopener noreferrer" className="font-semibold text-ahd underline">ابحث في يوتيوب عن «{title}»</a></li>
        <li>افتح التسجيل الذي يعجبك، واضغط «مشاركة» ثم «نسخ الرابط».</li>
        <li>عُد إلى هنا والصق الرابط، فيُحفَظ لكما معًا.</li>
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
          <small className="text-mute">{has ? "شغِّله واقرأ معه" : "اختياري: أضِف تسجيلًا مرةً واحدة فيبقى لكم"}</small>
        </div>
        {has && !edit && <button onClick={() => setOpen((o) => !o)} className="btn-solid shrink-0">{open ? "إخفاء" : "▶ تشغيل"}</button>}
        {!has && !edit && <button onClick={() => setEdit(true)} className="btn shrink-0">إضافة</button>}
      </div>
      {edit && form}
      {file && open && !edit && (
        <>
          {files.length > 1 && (
            <div className="mt-3 grid grid-cols-2 gap-2" role="radiogroup" aria-label="اختر الصوت">
              {files.map((f, i) => (
                <button key={i} role="radio" aria-checked={i === pick} onClick={() => setPick(i)}
                  className={`rounded-xl border px-3 py-2 text-sm font-semibold transition ${i === pick ? "border-ahd bg-ahd text-white" : "border-line text-mute"}`}>
                  {f.by}
                </button>
              ))}
            </div>
          )}
          <audio key={file} className="mt-3 w-full" src={file} controls autoPlay preload="none" aria-label={`${title} بصوت ${files[Math.min(pick, files.length - 1)]?.by}`} />
        </>
      )}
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
