"use client";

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
// كلمتين بسطرين داخل خرزة المدار
const ORB: Record<Kind, [string, string]> = {
  ashura: ["زيارة", "عاشوراء"], ahd: ["دعاء", "العهد"], zahra: ["تسبيحة", "الزهراء"], layl: ["صلاة", "الليل"],
  riwaya: ["الروايات", ""], amal: ["الأعمال", ""], tawassul: ["دعاء", "التوسل"],
};
// الصلاة على فاطمة من الورد نفسه (بدون «بعدد ما أحاط به علمك»)
const SALAWAT = (WIRD.find((w) => w.id === "fatima")?.text ?? "").replace(/\s*بعدد.*$/, "");

const GOLD = "#e9c46a";
const ARCH = "M112,300 V118 Q112,84 144,66 Q170,52 180,34 Q190,52 216,66 Q248,84 248,118 V300 Z";
const ARCH_OUT = "M100,300 V114 Q100,74 138,54 Q168,38 180,16 Q192,38 222,54 Q260,74 260,114 V300";
const OC = { x: 180, y: 326, rx: 146, ry: 46 };
const K = 0.5523;
const ORBIT = `M${OC.x},${OC.y - OC.ry} C${OC.x + K * OC.rx},${OC.y - OC.ry} ${OC.x + OC.rx},${OC.y - K * OC.ry} ${OC.x + OC.rx},${OC.y} C${OC.x + OC.rx},${OC.y + K * OC.ry} ${OC.x + K * OC.rx},${OC.y + OC.ry} ${OC.x},${OC.y + OC.ry} C${OC.x - K * OC.rx},${OC.y + OC.ry} ${OC.x - OC.rx},${OC.y + K * OC.ry} ${OC.x - OC.rx},${OC.y} C${OC.x - OC.rx},${OC.y - K * OC.ry} ${OC.x - K * OC.rx},${OC.y - OC.ry} ${OC.x},${OC.y - OC.ry} Z`;
const ORBIT_DUR = 26;

/** خرز المسبحة اللي تتدلّى على اليسار */
const ROSARY = Array.from({ length: 26 }, (_, i) => {
  const t = i / 25;
  const x = (1 - t) * (1 - t) * 92 + 2 * (1 - t) * t * 22 + t * t * 58;
  const y = (1 - t) * (1 - t) * 130 + 2 * (1 - t) * t * 200 + t * t * 270;
  return { x, y };
});

function useReducedMotion() {
  const [r, setR] = useState(false);
  useEffect(() => { const m = matchMedia("(prefers-reduced-motion: reduce)"); setR(m.matches); const on = () => setR(m.matches); m.addEventListener("change", on); return () => m.removeEventListener("change", on); }, []);
  return r;
}

function Puff({ cx, cy, s = 1, id }: { cx: number; cy: number; s?: number; id: string }) {
  return (
    <g transform={`translate(${cx} ${cy}) scale(${s})`} filter={`url(#${id})`}>
      <ellipse cx="0" cy="22" rx="118" ry="30" fill="url(#cloudFill)" />
      <circle cx="-70" cy="4" r="34" fill="url(#cloudFill)" />
      <circle cx="-26" cy="-18" r="46" fill="url(#cloudFill)" />
      <circle cx="28" cy="-22" r="50" fill="url(#cloudFill)" />
      <circle cx="76" cy="2" r="36" fill="url(#cloudFill)" />
    </g>
  );
}

function Hero({ total, top, orbs }: { total: number; top: [Kind, number] | null; orbs: Kind[] }) {
  const still = useReducedMotion();
  const pearls = 9;
  // الخرز والأعمال يدورون: بالنص الفوقاني ورا الغيمة، وبالنص التحتاني قدّامها
  const movers = (
    <>
      {Array.from({ length: pearls }, (_, i) => {
        const begin = `${-(ORBIT_DUR * i) / pearls}s`;
        return (
          <g key={`p${i}`}>
            <circle r={i % 3 ? 4 : 6} fill="url(#pearl)" opacity="0.95" cx={still ? OC.x + OC.rx * Math.cos((i / pearls) * Math.PI * 2) : 0} cy={still ? OC.y + OC.ry * Math.sin((i / pearls) * Math.PI * 2) : 0}>
              {!still && <animateMotion dur={`${ORBIT_DUR}s`} begin={begin} repeatCount="indefinite" path={ORBIT} />}
            </circle>
          </g>
        );
      })}
      {orbs.map((k, i) => {
        const frac = (i + 0.5) / orbs.length;
        const sx = OC.x + OC.rx * Math.cos(frac * Math.PI * 2 + 0.6), sy = OC.y + OC.ry * Math.sin(frac * Math.PI * 2 + 0.6);
        const [a, b] = ORB[k];
        return (
          <g key={k} transform={still ? `translate(${sx} ${sy})` : undefined}>
            <circle r="24" fill="url(#orbFill)" stroke={GOLD} strokeWidth="1.6" filter="url(#glow)" />
            <text textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#f6e3a6" y={b ? -2 : 4}>{a}</text>
            {b && <text textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#f6e3a6" y="11">{b}</text>}
            {!still && <animateMotion dur={`${ORBIT_DUR}s`} begin={`${-ORBIT_DUR * frac}s`} repeatCount="indefinite" path={ORBIT} />}
          </g>
        );
      })}
    </>
  );
  return (
    <svg viewBox="0 0 360 400" className="block w-full" role="img" aria-label={`سحابة كرم: ${fmtNum(total)} هدية مهداة لصاحب الزمان عليه السلام`}>
      <defs>
        <clipPath id="front"><rect x="0" y={OC.y} width="360" height={400 - OC.y} /></clipPath>
        <clipPath id="archClip"><path d={ARCH} /></clipPath>
        <radialGradient id="cloudFill" cx="50%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#ffffff" /><stop offset="70%" stopColor="#eef3f1" /><stop offset="100%" stopColor="#c9d8d2" />
        </radialGradient>
        <linearGradient id="goldTxt" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff3c4" /><stop offset="50%" stopColor="#f0c860" /><stop offset="100%" stopColor="#b8862a" />
        </linearGradient>
        <linearGradient id="goldNum" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e7b54a" /><stop offset="100%" stopColor="#8f5d12" />
        </linearGradient>
        <radialGradient id="pearl" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fffbe8" /><stop offset="55%" stopColor="#f3d98d" /><stop offset="100%" stopColor="#b98b2e" />
        </radialGradient>
        <radialGradient id="orbFill" cx="40%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#2c5a49" /><stop offset="100%" stopColor="#123a2d" />
        </radialGradient>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#000" floodOpacity="0.35" /></filter>
              </defs>

      {/* إطار مزخرف */}
      <rect x="8" y="6" width="344" height="388" rx="14" fill="none" stroke={GOLD} strokeOpacity="0.35" />
      <image href="/mawlid/corner.svg" x="10" y="8" width="54" height="54" opacity="0.7" />
      <image href="/mawlid/corner.svg" x="10" y="8" width="54" height="54" opacity="0.7" transform="translate(360 0) scale(-1 1)" />

      {/* القوس والصورة */}
      <path d={ARCH_OUT} fill="#0e3b2d" stroke={GOLD} strokeWidth="1.5" />
      <g clipPath="url(#archClip)">
        <rect x="100" y="20" width="160" height="290" fill="#cfe0e4" />
        <image href="/cloud/imam.webp" x="76" y="24" width="190" height="255" preserveAspectRatio="xMidYMid slice" />
      </g>
      <path d={ARCH} fill="none" stroke={GOLD} strokeWidth="2.5" filter="url(#glow)" />
      <text transform="translate(256 82) rotate(42)" textAnchor="middle" style={{ fontFamily: "var(--font-amiri), serif" }} fontSize="19" fontWeight="700" fill="url(#goldTxt)">يا صاحب الزمان</text>
      <text transform="translate(104 84) rotate(-42)" textAnchor="middle" style={{ fontFamily: "var(--font-amiri), serif" }} fontSize="17" fontWeight="700" fill="url(#goldTxt)">عجّل الله فرجه</text>

      {/* نجوم */}
      {[[60, 70], [300, 96], [318, 200], [44, 250], [270, 40], [86, 34]].map(([x, y], i) => (
        <path key={i} d={`M${x},${y - 5} L${x + 1.4},${y - 1.4} L${x + 5},${y} L${x + 1.4},${y + 1.4} L${x},${y + 5} L${x - 1.4},${y + 1.4} L${x - 5},${y} L${x - 1.4},${y - 1.4} Z`} fill="#fff4cc" className="karam-twinkle" style={{ animationDelay: `${i * 0.7}s` }} />
      ))}

      {/* المسبحة */}
      <path d={`M${ROSARY.map((p) => `${p.x},${p.y}`).join(" L")}`} stroke="#b98b2e" strokeWidth="1" fill="none" />
      {ROSARY.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="4.6" fill="url(#pearl)" />)}
      <path d="M58,272 l-6,24 h12 Z" fill="#c9972f" /><circle cx="58" cy="273" r="5.5" fill="url(#pearl)" />

      {/* المدار الخلفي */}
      <path d={ORBIT} fill="none" stroke={GOLD} strokeOpacity="0.55" strokeWidth="1.4" strokeDasharray="2 5" filter="url(#glow)" />

      {movers}

      {/* الغيمة الصغيرة والكبيرة */}
      <Puff cx={66} cy={300} s={0.36} id="soft" />
      <Puff cx={180} cy={316} s={0.88} id="soft" />
      <text x="180" y="322" textAnchor="middle" style={{ fontFamily: "var(--font-amiri), serif" }} fontSize="48" fontWeight="700" fill="url(#goldNum)">{fmtNum(total)}</text>
      <text x="180" y="343" textAnchor="middle" fontSize="15" fontWeight="700" fill="#1c4a3b">{total === 1 ? "هدية مُهداة" : "هدية مُهداة"}</text>
      {top && <text x="180" y="358" textAnchor="middle" fontSize="11" fill="#3f6658">{GIFT_NAMES[top[0]]} ×{fmtNum(top[1])}</text>}

      <g clipPath="url(#front)">{movers}</g>
    </svg>
  );
}

/** صفحة سحابة كرم: الأعمال الزيادة المهداة لصاحب الزمان عليه السلام */
export default function Karam() {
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
    <main className="karam relative min-h-screen pb-10 text-[#f3ead2]">
      <div className="fixed inset-0 -z-10" style={{ background: "radial-gradient(40rem 30rem at 50% 20%, #1d5644 0%, transparent 60%), linear-gradient(180deg, #0b2b22 0%, #0d3528 50%, #0a241c 100%)" }} aria-hidden />
      <div className="mx-auto max-w-xl px-4 pt-[calc(14px+env(safe-area-inset-top))]">
        <div className="flex items-center gap-2">
          <Link href="/log/" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#e9c46a]/40 text-[#f1dc9e]" aria-label="رجوع">→</Link>
          <div className="flex-1 text-center">
            <h1 className="karam-gold inline-flex items-center gap-2 font-serif text-4xl font-bold">سحابة كرم <span className="text-3xl" aria-hidden>🌧️</span></h1>
            <p className="text-xs text-[#d9ceb0]">إهداء الأعمال الصالحة لصاحب الزمان (عج)</p>
          </div>
          <span className="w-10" aria-hidden />
        </div>

        {SALAWAT && (
          <p className="mt-4 rounded-2xl border border-[#e9c46a]/45 bg-[#0f3a2d]/70 px-3 py-2.5 text-center font-serif text-lg leading-relaxed text-[#f3d98d] shadow-[inset_0_1px_0_rgb(255_255_255/.06)]">{SALAWAT}</p>
        )}

        <div className="mt-3"><Hero total={list.length} top={kinds[0] ?? null} orbs={orbs} /></div>

        <div className="mt-3 flex items-center gap-3 rounded-2xl border border-[#e9c46a]/40 bg-[#123d30]/80 px-4 py-3">
          <span className="text-2xl" aria-hidden>🎁</span>
          <b className="flex-1 text-[#f3d98d]">العدد الكلي للهدايا: {fmtNum(list.length)} {list.length === 1 ? "هدية مهداة" : "هدايا مهداة"}</b>
          <span className="text-2xl" aria-hidden>☁️</span>
        </div>

        {kinds.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {kinds.map(([k, n]) => (
              <span key={k} className="rounded-full border border-[#e9c46a]/35 bg-[#123d30]/70 px-3 py-1.5 text-sm">{ICON[k]} {GIFT_NAMES[k]} <b className="tabular-nums text-[#f3d98d]">×{fmtNum(n)}</b></span>
            ))}
          </div>
        )}

        {members.length > 1 && (
          <div className="mt-4 grid grid-cols-2 gap-2">
            {members.map((m) => (
              <div key={m.id} className="flex items-center gap-2 rounded-2xl border border-[#e9c46a]/25 bg-[#123d30]/70 px-3 py-2">
                <Avatar p={m} size={30} />
                <span className="min-w-0 flex-1 truncate text-sm">{displayName(m, me.id)}{owners.has(m.id) && <span className="ms-1" title="الأكثر إهداءً لصاحب الزمان" aria-label="الأكثر إهداءً">☁️</span>}</span>
                <b className="tabular-nums text-[#f3d98d]">{fmtNum(byUid.get(m.id) ?? 0)}</b>
              </div>
            ))}
          </div>
        )}

        <h2 className="mt-6 font-serif text-2xl font-bold text-[#f3ead2]">قائمة الهدايا المهداة</h2>
        {gifts === null ? null : list.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-[#e9c46a]/25 bg-[#123d30]/70 px-4 py-4 text-center text-sm leading-relaxed text-[#d9ceb0]">
            للحين ما فيها شي. لما تسوّون عمل فوق الحد اليومي وتهدون ثوابه لصاحب الزمان، يطلع هنا 🤍
          </p>
        ) : (
          <ul className="-mx-4 mt-3 flex snap-x gap-2 overflow-x-auto px-4 pb-2">
            {list.map((g) => {
              const who = members.find((m) => m.id === g.uid);
              return (
                <li key={g.id} className="w-40 shrink-0 snap-start rounded-2xl border border-[#e9c46a]/30 bg-[#123d30]/80 p-3 text-sm">
                  <div className="flex items-center gap-2">{who && <Avatar p={who} size={24} />}<b className="truncate">{who ? displayName(who, me.id) : ""}</b></div>
                  <p className="mt-1.5 font-semibold text-[#f3d98d]">{GIFT_NAMES[g.kind] ?? g.kind}</p>
                  {g.text && <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-[#d9ceb0]">{g.text}</p>}
                  <small className="mt-1.5 block text-[#bfb595]">☁️ {fmtDay(g.day, { day: "numeric", month: "long" })}</small>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}
