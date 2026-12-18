"use client";

import { useEffect, useState } from "react";
import { fmtNum } from "@/lib/dates";

/**
 * القراءة بدون إنترنت:
 * - OfflineBeat: يسجّل الـ service worker (public/sw.js) ويعرض شريطًا صغيرًا لما ينقطع الإنترنت.
 * - OfflineSettings: في «حسابي»، تحميل القرآن والأدعية والتفسير والأحكام كاملةً مسبقًا.
 */

const DATA = "ahdna-data";

function useOnline() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const f = () => setOn(navigator.onLine);
    f();
    addEventListener("online", f); addEventListener("offline", f);
    return () => { removeEventListener("online", f); removeEventListener("offline", f); };
  }, []);
  return on;
}

export function OfflineBeat() {
  const online = useOnline();
  useEffect(() => {
    // في التطوير الكود يتغيّر بدون بصمة فما نخزّنه
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const sw = navigator.serviceWorker;
    // تحديث تلقائي: لما ينزل إصدار جديد يتحكّم الـ SW الجديد، فنعيد التحميل مرّة
    // (بس لو كان فيه SW قديم — أوّل تثبيت ما يحتاج إعادة)، ولا نقاطع الكتابة.
    const hadCtrl = !!sw.controller;
    let reloaded = false, pending = false;
    const typing = () => {
      const a = document.activeElement as HTMLElement | null;
      return !!a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.isContentEditable);
    };
    const reload = () => {
      if (reloaded) return;
      if (typing()) { pending = true; return; }
      reloaded = true; location.reload();
    };
    const onCtrl = () => { if (hadCtrl) reload(); };
    const onOut = () => { if (pending) setTimeout(reload, 300); };
    let reg: ServiceWorkerRegistration | undefined;
    const check = () => { reg?.update().catch(() => {}); };
    const onVis = () => {
      if (document.visibilityState !== "visible") return;
      if (pending) reload(); else check();
    };
    sw.addEventListener("controllerchange", onCtrl);
    document.addEventListener("focusout", onOut);
    document.addEventListener("visibilitychange", onVis);
    sw.register("/sw.js").then((r) => { reg = r; }).catch(() => {});
    const t = setInterval(check, 5 * 60_000);
    return () => {
      clearInterval(t);
      sw.removeEventListener("controllerchange", onCtrl);
      document.removeEventListener("focusout", onOut);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);
  if (online) return null;
  return (
    <p role="status" className="fixed inset-x-0 top-[env(safe-area-inset-top)] z-[60] mx-auto w-fit rounded-b-xl border border-t-0 border-ahd/50 bg-card/95 px-3 py-1 text-xs shadow backdrop-blur">
      بدون إنترنت · المحفوظ على الجهاز متاح للقراءة
    </p>
  );
}

type Pack = { files: string[]; bytes: number };
type Packs = Record<"books" | "mizan" | "ahkam", Pack>;
const PACKS: { k: keyof Packs; t: string; d: string }[] = [
  { k: "books", t: "القرآن الكريم والأدعية", d: "المصحف، ومفاتيح الجنان، والصحيفة السجادية، والأعمال" },
  { k: "mizan", t: "تفسير الميزان", d: "المجلدات العشرون، لكلِّ آيات القرآن" },
  { k: "ahkam", t: "الأحكام الشرعية", d: "منهاج الصالحين، والمسائل المنتخبة، والاستفتاءات" },
];
const mb = (b: number) => (b / 1_048_576).toLocaleString("ar-SA", { maximumFractionDigits: b < 10_485_760 ? 1 : 0 });

type State = { saved: number; busy?: { done: number; total: number }; failed?: number };

export function OfflineSettings() {
  const online = useOnline();
  const [packs, setPacks] = useState<Packs | null>(null);
  const [st, setSt] = useState<Partial<Record<keyof Packs, State>>>({});
  const [ok, setOk] = useState(true);

  const count = async (p: Packs) => {
    const c = await caches.open(DATA);
    const have = new Set((await c.keys()).map((r) => new URL(r.url).pathname));
    setSt((s) => {
      const n = { ...s };
      for (const { k } of PACKS) n[k] = { ...n[k], saved: p[k].files.filter((f) => have.has(f)).length };
      return n;
    });
  };

  useEffect(() => {
    if (!("caches" in window) || !("serviceWorker" in navigator)) { setOk(false); return; }
    fetch("/offline-packs.json").then((r) => r.json()).then((p: Packs) => { setPacks(p); count(p); }).catch(() => setOk(false));
  }, []);

  const save = async (k: keyof Packs) => {
    if (!packs) return;
    navigator.storage?.persist?.().catch(() => {}); // يطلب من المتصفح ما يمسحها لما تضيق المساحة
    const reg = await navigator.serviceWorker.ready;
    const ch = new MessageChannel();
    setSt((s) => ({ ...s, [k]: { saved: s[k]?.saved ?? 0, busy: { done: 0, total: packs[k].files.length } } }));
    ch.port1.onmessage = (e) => {
      const { done, total, failed, end } = e.data;
      setSt((s) => ({ ...s, [k]: { saved: s[k]?.saved ?? 0, busy: end ? undefined : { done, total }, failed: end ? failed : undefined } }));
      if (end) count(packs);
    };
    reg.active?.postMessage({ type: "save-pack", files: packs[k].files }, [ch.port2]);
  };

  const remove = async (k: keyof Packs) => {
    if (!packs) return;
    const c = await caches.open(DATA);
    await Promise.all(packs[k].files.map((f) => c.delete(f)));
    count(packs);
  };

  return (
    <section className="card p-5" aria-labelledby="off-t">
      <h2 id="off-t" className="font-serif text-2xl font-bold">القراءة بدون إنترنت</h2>
      <p className="mt-1 text-sm text-mute">
        صفحات التطبيق تُحفَظ على الجهاز تلقائيًا، وكذلك كلُّ ما يُفتَح من الكتب. ويمكن تحميل هذه كاملةً مسبقًا لتُقرَأ في أيِّ وقت:
      </p>
      {!ok && <p className="mt-3 text-sm text-mute">هذا المتصفح لا يدعم الحفظ على الجهاز.</p>}
      {ok && !packs && <p className="mt-3 text-sm text-mute" role="status">جارٍ التحميل…</p>}
      {packs && (
        <ul className="mt-4 grid gap-3">
          {PACKS.map(({ k, t, d }) => {
            const p = packs[k], s = st[k], all = s && s.saved >= p.files.length;
            return (
              <li key={k} className="rounded-2xl border border-line p-3">
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <b className="block">{t}</b>
                    <small className="block text-xs text-mute">{d} · نحو {mb(p.bytes)} م.ب</small>
                  </div>
                  {s?.busy ? null : all ? (
                    <span className="flex items-center gap-2">
                      <span className="text-sm font-bold text-ahd">محفوظ ✓</span>
                      <button onClick={() => remove(k)} className="btn min-h-11 text-sm" aria-label={`حذف ${t} من الجهاز`}>حذف</button>
                    </span>
                  ) : (
                    <button onClick={() => save(k)} disabled={!online} className="btn-solid min-h-11 shrink-0 text-sm">
                      {s && s.saved > 0 ? "إكمال التحميل" : "تحميل"}
                    </button>
                  )}
                </div>
                {s?.busy && (
                  <div className="mt-2" role="status">
                    <div className="h-2 overflow-hidden rounded-full bg-empty" aria-hidden>
                      <div className="h-full bg-ahd transition-all" style={{ width: `${(s.busy.done / Math.max(1, s.busy.total)) * 100}%` }} />
                    </div>
                    <small className="mt-1 block text-xs text-mute">جارٍ التحميل… {fmtNum(s.busy.done)} من {fmtNum(s.busy.total)} ملف</small>
                  </div>
                )}
                {!!s?.failed && <small className="mt-1 block text-xs text-mute">لم يُحمَّل {fmtNum(s.failed)} ملف. يُرجى «إكمال التحميل» عند توفّر اتصال أفضل.</small>}
                {!all && !s?.busy && !!s?.saved && <small className="mt-1 block text-xs text-mute">محفوظ منه {fmtNum(s.saved)} من {fmtNum(p.files.length)} ملف</small>}
              </li>
            );
          })}
        </ul>
      )}
      {packs && !online && <p className="mt-3 text-xs text-mute">التحميل يحتاج اتصالًا بالإنترنت.</p>}
    </section>
  );
}
