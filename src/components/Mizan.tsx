"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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

/** نوحّد الرسم العثماني والإملائي عشان نقارن الكلمات: نشيل التشكيل وعلامات المصحف ونوحّد الحروف */
const norm = (s: string) => s.normalize("NFC")
  .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
  .replace(/[ٱأإآ]/g, "ا").replace(/[ىی]/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
  .replace(/[^\u0621-\u064A\s]/g, " ").replace(/\s+/g, " ").trim();

/** الفقرة اللي تبدأ تفسير الآية: «قوله تعالى : …» وفيها كلمتين متتاليتين من أول الآية */
function findPara(paras: string[], ayahText: string): number {
  const w = norm(ayahText.replace(/﴿[^﴾]*﴾/g, "")).split(" ").filter((x) => x.length > 1);
  if (w.length < 2) return -1;
  const pairs = Array.from({ length: Math.min(4, w.length - 1) }, (_, i) => `${w[i]} ${w[i + 1]}`);
  for (const strict of [true, false]) {
    const i = paras.findIndex((p) => (!strict || /قوله\s*تعالى/.test(p.slice(0, 40))) && pairs.some((q) => norm(p.slice(0, 300)).includes(q)));
    if (i >= 0) return i;
  }
  return -1;
}

const STEP = 30;

export function MizanSheet({ surah, ayah: start, name, size, ayahText, onClose }: {
  surah: number; ayah: number; name: string; size: number;
  /** نص الآية من المصحف المفتوح (فاضي لو ما انعرف) */
  ayahText: (n: number) => string;
  onClose: () => void;
}) {
  const [ps, setPs] = useState<Passage[] | null>(null);
  const [err, setErr] = useState(false);
  const [ayah, setAyah] = useState(start);
  const [shown, setShown] = useState(STEP);
  const body = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => { setAyah(start); }, [start]);
  useEffect(() => {
    setPs(null); setErr(false);
    load(surah).then(setPs).catch(() => setErr(true));
  }, [surah]);

  // التركيز داخل النافذة، Esc يقفلها، ونرجّع التمرير والتركيز لما تنقفل
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", esc); stopSpeaking(); before?.focus?.(); };
  }, [onClose]);

  const k = useMemo(() => ps?.findIndex(([a, b]) => a <= ayah && ayah <= b) ?? -1, [ps, ayah]);
  const p = ps && k >= 0 ? ps[k] : null;
  const text = ayahText(ayah);
  const target = useMemo(() => (p && text ? findPara(p[2], text) : -1), [p, text]);
  const range = p ? (p[0] === p[1] ? `الآية ${toAr(p[0])}` : `الآيات ${toAr(p[0])}–${toAr(p[1])}`) : "";

  // نفتح على تفسير الآية المختارة مباشرة لو لقيناه
  useEffect(() => {
    setShown(Math.max(STEP, target + 10));
    const el = body.current;
    if (!el) return;
    requestAnimationFrame(() => {
      const t = target > 0 ? el.querySelector<HTMLElement>(`[data-mp="${target}"]`) : null;
      el.scrollTo({ top: t ? t.offsetTop - 12 : 0 });
    });
  }, [p, target]);

  const go = (d: -1 | 1) => { const q = ps?.[k + d]; if (q) setAyah(q[0]); };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="mizan-t">
      <div onClick={(e) => e.stopPropagation()} className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-t-3xl border border-ahd/40 bg-card shadow-2xl">
        <div className="mx-auto mt-2 h-1.5 w-12 rounded-full bg-ahd/30" aria-hidden />
        <div className="flex items-center gap-2 border-b border-ahd/20 px-4 pb-3 pt-2">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-mute">الميزان في تفسير القرآن · العلامة الطباطبائي</p>
            <h2 id="mizan-t" className="truncate font-serif text-xl font-bold text-ahd">{name}{range ? ` · ${range}` : ""}</h2>
          </div>
          {p && <Speak id={`mizan${surah}:${p[0]}`} text={p[2].slice(Math.max(0, target), shown).join("\n")} />}
          <button ref={closeBtn} onClick={onClose} aria-label="إغلاق التفسير" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-ahd/30 text-lg">✕</button>
        </div>
        <div ref={body} className="relative overflow-y-auto overscroll-contain p-4">
          {text && ayah === start && (
            <blockquote className="mb-4 rounded-2xl border border-ahd/30 bg-ahd/10 p-3 text-center font-serif leading-[2]" style={{ fontSize: size }}>
              {text}
            </blockquote>
          )}
          {err && <p className="text-center text-mute">تعذّر تحميل التفسير. يُرجى التحقّق من الاتصال بالإنترنت ثم المحاولة مجددًا</p>}
          {!err && !ps && <p className="text-center text-mute" role="status">جارٍ تحميل التفسير…</p>}
          {ps && !p && <p className="text-center text-mute">لم نجد تفسير هذه الآية</p>}
          {p && (
            <div className="grid gap-4">
              {target > 0 && <p className="text-center text-xs text-mute">↑ قبلها مقدّمة المقطع، وهنا تفسير الآية {toAr(ayah)}</p>}
              {p[2].slice(0, shown).map((t, i) => (
                <p key={i} data-mp={i} className={`text-justify font-serif leading-[2] ${i === target ? "-mx-2 rounded-xl border-s-4 border-ahd bg-ahd/10 px-2 py-1" : ""}`} style={{ fontSize: size - 3 }}>{t}</p>
              ))}
              {shown < p[2].length && (
                <button onClick={() => setShown((n) => n + STEP)} className="btn w-full">اعرض المزيد ({toAr(p[2].length - shown)} فقرة)</button>
              )}
              <nav aria-label="مقاطع التفسير" className="grid grid-cols-2 gap-2">
                <button onClick={() => go(-1)} disabled={k <= 0} className="btn disabled:opacity-40">→ الآيات السابقة</button>
                <button onClick={() => go(1)} disabled={!ps || k >= ps.length - 1} className="btn disabled:opacity-40">الآيات التالية ←</button>
              </nav>
              <p className="text-xs text-mute">المصدر: الميزان في تفسير القرآن، شبكة رافد (books.rafed.net)</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
