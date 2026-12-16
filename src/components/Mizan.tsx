"use client";

import { useEffect, useMemo, useState } from "react";
import Speak, { stopSpeaking } from "./Speak";

/**
 * تفسير الميزان للعلامة الطباطبائي: كل سورة ملف /mizan/{رقم السورة}.json
 * فيه مقاطع [من آية، إلى آية، فقرات] بنص الكتاب (books.rafed.net) كما هو.
 */
type Passage = [number, number, string[]];
const cache: Record<number, Promise<Passage[]>> = {};
const load = (surah: number) =>
  (cache[surah] ??= fetch(`/mizan/${surah}.json`).then((r) => {
    if (!r.ok) throw new Error();
    return r.json();
  }).catch((e) => { delete cache[surah]; throw e; }));

const AR = "٠١٢٣٤٥٦٧٨٩";
export const toAr = (n: number) => String(n).replace(/\d/g, (d) => AR[+d]);
const fromAr = (s: string) => Number(s.replace(/[٠-٩]/g, (d) => String(AR.indexOf(d))));

/** نقسّم فقرة القرآن آيات: كل آية تنتهي بعلامة ﴿رقم﴾ */
export function splitAyat(p: string): { n: number | null; t: string }[] {
  const out: { n: number | null; t: string }[] = [];
  const re = /([^﴿]*?)﴿([٠-٩0-9]+)﴾/g;
  let m: RegExpExecArray | null, end = 0;
  while ((m = re.exec(p))) { out.push({ n: fromAr(m[2]), t: m[0] }); end = re.lastIndex; }
  if (end < p.length) out.push({ n: null, t: p.slice(end) });
  return out;
}

const STEP = 30;

export function MizanSheet({ surah, ayah, name, onClose }: { surah: number; ayah: number; name: string; onClose: () => void }) {
  const [ps, setPs] = useState<Passage[] | null>(null);
  const [err, setErr] = useState(false);
  const [shown, setShown] = useState(STEP);

  useEffect(() => {
    setPs(null); setErr(false); setShown(STEP);
    load(surah).then(setPs).catch(() => setErr(true));
  }, [surah]);

  // نوقف القراءة الصوتية ونرجّع التمرير لما تنقفل
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", esc); stopSpeaking(); };
  }, [onClose]);

  const p = useMemo(() => ps?.find(([a, b]) => a <= ayah && ayah <= b) ?? null, [ps, ayah]);
  const range = p ? (p[0] === p[1] ? `الآية ${toAr(p[0])}` : `الآيات ${toAr(p[0])}–${toAr(p[1])}`) : "";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50" onClick={onClose} role="dialog" aria-modal="true" aria-label="تفسير الميزان">
      <div onClick={(e) => e.stopPropagation()} className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-t-3xl border border-ahd/40 bg-card shadow-2xl">
        <div className="flex items-start gap-3 border-b border-ahd/20 p-4">
          <div className="flex-1">
            <p className="text-xs text-mute">الميزان في تفسير القرآن · العلامة الطباطبائي</p>
            <h2 className="font-serif text-xl font-bold text-ahd">{name}{range ? ` · ${range}` : ""}</h2>
          </div>
          {p && <Speak id={`mizan${surah}:${p[0]}`} text={p[2].slice(0, shown).join("\n")} />}
          <button onClick={onClose} aria-label="إغلاق" className="grid h-9 w-9 place-items-center rounded-full border border-ahd/30 text-lg">✕</button>
        </div>
        <div className="overflow-y-auto overscroll-contain p-4">
          {err && <p className="text-center text-mute">تعذّر تحميل التفسير، تأكَّد من اتصالك بالإنترنت</p>}
          {!err && !ps && <p className="text-center text-mute">جارِ التحميل…</p>}
          {ps && !p && <p className="text-center text-mute">ما لقينا تفسير هذه الآية</p>}
          {p && (
            <div className="grid gap-4">
              {p[2].slice(0, shown).map((t, i) => <p key={i} className="text-justify font-serif text-lg leading-[2]">{t}</p>)}
              {shown < p[2].length && (
                <button onClick={() => setShown((n) => n + STEP)} className="btn w-full">اعرض المزيد ({toAr(p[2].length - shown)} فقرة)</button>
              )}
              <p className="text-xs text-mute">المصدر: الميزان في تفسير القرآن، شبكة رافد (books.rafed.net)</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
