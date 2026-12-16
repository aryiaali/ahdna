"use client";

import { royalSrc, useRoyal } from "@/lib/royal";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "./AppData";
import Avatar, { displayName } from "./Avatar";
import { cloudOwners, useMahdiGifts } from "./GiftCloud";
import { fmtDay, fmtNum } from "@/lib/dates";
import { DEFAULTS as WIRD } from "@/lib/wird";
import type { Kind } from "@/lib/types";

export const GIFT_NAMES: Record<Kind, string> = {
  ashura: "زيارة عاشوراء", ahd: "دعاء العهد", zahra: "تسبيحة الزهراء", layl: "صلاة الليل",
  riwaya: "الروايات", amal: "الأعمال", tawassul: "دعاء التوسل",
};
const ICON: Record<Kind, string> = { ashura: "🕊️", ahd: "📜", zahra: "📿", layl: "🌙", riwaya: "📖", amal: "✨", tawassul: "🤲" };
// الصلاة على فاطمة من الورد نفسه (بدون «بعدد ما أحاط به علمك»)
const SALAWAT = (WIRD.find((w) => w.id === "fatima")?.text ?? "").replace(/\s*بعدد.*$/, "");

const GOLD = "#e9c46a";
// مسار الأعمال قدّام الغيمة (بإحداثيات صورة الغيمة 690×660): تطلع من ورا الغيمة يسار وتدخل ورا يمين
const ARC = "M52,440 C70,575 215,612 350,610 C500,608 622,560 640,415";
const ARC_DUR = 16;
// نقاط على المسار لما الحركة مطفية
const STILL = [[90, 540], [260, 604], [450, 604], [600, 535]];

function useReducedMotion() {
  const [r, setR] = useState(false);
  useEffect(() => { const m = matchMedia("(prefers-reduced-motion: reduce)"); setR(m.matches); const on = () => setR(m.matches); m.addEventListener("change", on); return () => m.removeEventListener("change", on); }, []);
  return r;
}

function Hero({ total, top, orbs }: { total: number; top: [Kind, number] | null; orbs: Kind[] }) {
  const royal = useRoyal();
  const still = useReducedMotion();
  return (
    <div className="relative mx-auto w-full max-w-[460px]" style={{ aspectRatio: "690 / 660" }}>
      <img src={royalSrc("/cloud/hero.webp", royal)} alt="صاحب الزمان عليه السلام فوق سحابة كرم" className="absolute inset-0 h-full w-full" />
      {/* العدد على الغيمة */}
      <div className="absolute text-center" style={{ left: "17%", top: "53%", width: "30%" }} aria-live="polite">
        <b className="karam-num block font-serif leading-none" style={{ fontSize: "clamp(56px, 19vw, 86px)" }}>{fmtNum(total)}</b>
        <b className="karam-num -mt-1 block font-serif text-[clamp(18px,6vw,26px)]">هدية مُهداة</b>
      </div>
      {top && (
        <p className="absolute text-center font-semibold leading-tight text-[#3e4a40] green-ink" style={{ left: "56%", top: "80%", width: "20%", fontSize: "clamp(10px, 3vw, 13px)" }}>
          {GIFT_NAMES[top[0]]}<br />×{fmtNum(top[1])}
        </p>
      )}
      {/* الأعمال تدور حول الغيمة */}
      <svg viewBox="0 0 690 660" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden>
        <defs>
          <radialGradient id="glass" cx="38%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fffbe6" stopOpacity="0.95" /><stop offset="45%" stopColor="#f4dc95" stopOpacity="0.55" /><stop offset="100%" stopColor="#b98b2e" stopOpacity="0.35" />
          </radialGradient>
          <filter id="txtShadow" x="-20%" y="-40%" width="140%" height="180%"><feDropShadow dx="0" dy="1.5" stdDeviation="2" floodColor="#082219" floodOpacity="0.95" /></filter>
          <filter id="orbGlow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="7" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>
        {orbs.map((k, i) => {
          const begin = `${-(ARC_DUR * i) / orbs.length}s`;
          const [sx, sy] = STILL[i % STILL.length];
          return (
            <g key={k} transform={still ? `translate(${sx} ${sy})` : undefined}
              style={still ? undefined : { offsetPath: `path("${ARC}")`, offsetRotate: "0deg", animation: `karam-orbit ${ARC_DUR}s linear ${begin} infinite` }}>
              <circle r="29" fill="url(#glass)" stroke={GOLD} strokeWidth="2.5" filter="url(#orbGlow)" />
              <circle r="29" fill="none" stroke="#fff7d6" strokeOpacity="0.6" strokeWidth="1" />
              <text y="10" textAnchor="middle" fontSize="26">{ICON[k]}</text>
              <text y="52" textAnchor="middle" fontSize="19" fontWeight="700" fill="#fff6dc" filter="url(#txtShadow)">{GIFT_NAMES[k]}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** صفحة سحابة كرم: الأعمال الزيادة المهداة لصاحب الزمان عليه السلام */
export default function Karam() {
  const royal = useRoyal();
  const { me, members } = useApp();
  const gifts = useMahdiGifts();
  const list = gifts ?? [];
  const byKind = new Map<Kind, number>();
  const byUid = new Map<string, number>();
  for (const g of list) { byKind.set(g.kind, (byKind.get(g.kind) ?? 0) + 1); byUid.set(g.uid, (byUid.get(g.uid) ?? 0) + 1); }
  const kinds = [...byKind].sort((a, b) => b[1] - a[1]);
  const orbs: Kind[] = (kinds.length ? kinds.map(([k]) => k) : (["zahra", "layl", "ahd"] as Kind[])).slice(0, 4);
  while (orbs.length < 3) for (const k of ["zahra", "layl", "ahd"] as Kind[]) if (!orbs.includes(k) && orbs.length < 3) orbs.push(k);
  const owners = cloudOwners(gifts);

  return (
    <main className="karam relative min-h-screen overflow-hidden pb-10 text-[#f3ead2]">
      <div className="fixed inset-0 -z-10" data-green-bg style={{ background: "radial-gradient(36rem 28rem at 50% 38%, #2c6150 0%, transparent 65%), linear-gradient(180deg, #0f3c2e 0%, #11402f 55%, #0c3226 100%)" }} aria-hidden />
      <img src={royalSrc("/cloud/corner.webp", royal)} alt="" aria-hidden className="karam-corner pointer-events-none absolute start-0 top-0 w-28 -scale-x-100 sm:w-36" />
      <img src={royalSrc("/cloud/corner.webp", royal)} alt="" aria-hidden className="karam-corner pointer-events-none absolute end-0 top-0 w-28 sm:w-36" />
      <div className="relative mx-auto max-w-xl px-4 pt-[calc(10px+env(safe-area-inset-top))]">
        <Link href="/log/" className="absolute start-3 top-[calc(10px+env(safe-area-inset-top))] z-10 grid h-10 w-10 place-items-center rounded-full border border-[#e9c46a]/40 bg-[#0f3c2e]/60 text-[#f1dc9e] green-chip" aria-label="رجوع">→</Link>
        <div className="pt-2 text-center">
          <h1 className="inline-flex items-center gap-1">
            <span className="karam-gold font-serif text-[44px] font-bold leading-tight">سَحابةُ كَرَم</span>
            <img src="/cloud/rain.webp" alt="" aria-hidden className="karam-rain h-14 w-16" />
          </h1>
          <p className="-mt-1 text-sm text-[#e5dcc0]">إهداء الأعمال الصالحة لصاحب الزمان (عج)</p>
        </div>

        {SALAWAT && (
          <div className="karam-ribbon mt-4">
            <p className="font-serif text-[19px] font-bold leading-relaxed text-[#f6dc8e]">{SALAWAT}</p>
          </div>
        )}

        <div className="-mx-2 mb-10 mt-2"><Hero total={list.length} top={kinds[0] ?? null} orbs={orbs} /></div>

        <section className="karam-stats mx-auto mt-2 max-w-md px-4 pb-4 pt-6 text-center" aria-label="إحصائيات الإهداءات">
          <h2 className="karam-pill">إحصائيات الإهداءات</h2>
          <p className="text-lg font-bold text-[#1d3b30] green-ink">العدد الكلي للهدايا: <span className="tabular-nums">{fmtNum(list.length)}</span> {list.length === 1 ? "هدية مهداة" : "هدايا مهداة"}</p>
          {kinds.length > 0 && (
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {kinds.map(([k, n]) => (
                <span key={k} className="rounded-xl border border-[#c9a54e]/60 bg-[#fffaf0] px-3 py-1 text-sm text-[#2a3d33] shadow-sm green-ink">{ICON[k]} {GIFT_NAMES[k]} <b className="tabular-nums">×{fmtNum(n)}</b></span>
              ))}
            </div>
          )}
          {members.length > 1 && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              {members.map((m) => (
                <div key={m.id} className="flex items-center gap-2 rounded-xl border border-[#c9a54e]/40 bg-white/70 px-2.5 py-1.5 text-start text-[#2a3d33] green-ink">
                  <Avatar p={m} size={26} />
                  <span className="min-w-0 flex-1 truncate text-sm">{displayName(m, me.id)}{owners.has(m.id) && <span className="ms-1" title="الأكثر إهداءً لصاحب الزمان" aria-label="الأكثر إهداءً">☁️</span>}</span>
                  <b className="tabular-nums">{fmtNum(byUid.get(m.id) ?? 0)}</b>
                </div>
              ))}
            </div>
          )}
        </section>

        <h2 className="mt-7 font-serif text-2xl font-bold text-[#f3ead2]">قائمة الهدايا المهداة</h2>
        {gifts === null ? null : list.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-[#e9c46a]/25 bg-[#123d30]/70 px-4 py-4 text-center text-sm leading-relaxed text-[#d9ceb0] green-chip">
            لا شيء فيها بعد. حين تؤدّون عملًا فوق الحدّ اليومي وتُهدون ثوابه لصاحب الزمان، يظهر هنا 🤍
          </p>
        ) : (
          <ul className="-mx-4 mt-3 flex snap-x gap-2 overflow-x-auto px-4 pb-2">
            {list.map((g) => {
              const who = members.find((m) => m.id === g.uid);
              return (
                <li key={g.id} className="w-40 shrink-0 snap-start rounded-2xl border border-[#e9c46a]/30 bg-[#123d30]/80 p-3 text-sm green-chip">
                  <div className="flex items-center gap-2">{who && <Avatar p={who} size={24} />}<b className="truncate">{who ? displayName(who, me.id) : ""}</b></div>
                  <p className="mt-1.5 font-semibold text-[#f3d98d]">{GIFT_NAMES[g.kind] ?? g.kind}</p>
                  {g.text && <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-[#d9ceb0]">{g.text}</p>}
                  <small className="mt-1.5 block text-[#bfb595]">☁️ {fmtDay(g.day, { day: "numeric", month: "long" })}</small>
                </li>
              );
            })}
          </ul>
        )}

        <p className="karam-ribbon mt-7 text-[15px] font-semibold text-[#f6dc8e]">شاركونا إهداء الأعمال الصالحة لصاحب الزمان (عج)</p>
      </div>
    </main>
  );
}
