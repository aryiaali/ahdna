"use client";

import { useEffect, useState } from "react";
import { collection, limit, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useApp } from "./AppData";
import Link from "next/link";
import { fmtNum } from "@/lib/dates";
import type { Kind } from "@/lib/types";

export type Gift = { id: string; uid: string; kind: Kind; day: string; mahdi: boolean; text: string };

const NAMES: Record<Kind, string> = {
  ashura: "زيارة عاشوراء", ahd: "دعاء العهد", zahra: "تسبيحة الزهراء", layl: "صلاة الليل",
  riwaya: "الروايات", amal: "الأعمال", tawassul: "دعاء التوسل",
};

/** الهدايا المهداة لصاحب الزمان عليه السلام بالمجموعة (الأحدث أول) */
export function useMahdiGifts() {
  const { circle } = useApp();
  const [gifts, setGifts] = useState<Gift[] | null>(null);
  useEffect(() => onSnapshot(query(collection(db, "circles", circle.id, "gifts"), orderBy("at", "desc"), limit(500)),
    (s) => setGifts(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Gift, "id">) })).filter((g) => g.mahdi)),
    () => setGifts([])), [circle.id]);
  return gifts;
}

/** أصحاب الغيمة: أكثر من أهدى (ولو تعادلوا ياخذونها كلهم) */
export function cloudOwners(gifts: Gift[] | null): Set<string> {
  const c = new Map<string, number>();
  for (const g of gifts ?? []) c.set(g.uid, (c.get(g.uid) ?? 0) + 1);
  const top = Math.max(0, ...c.values());
  return new Set(top > 0 ? [...c].filter(([, n]) => n === top).map(([u]) => u) : []);
}

/** بطاقة سحابة كرم في الجدول: تودّي لصفحتها */
export default function GiftCloud() {
  const { me } = useApp();
  const gifts = useMahdiGifts();
  if (gifts === null) return null;
  const mine = gifts.filter((g) => g.uid === me.id).length;
  const top = cloudOwners(gifts).has(me.id);
  return (
    <Link href="/karam/" className="mt-8 flex items-center gap-4 overflow-hidden rounded-3xl border border-[#e9c46a]/50 p-4 text-[#f3ead2] shadow-lg"
      style={{ background: "radial-gradient(18rem 10rem at 85% 0%, #1d5644 0%, transparent 70%), linear-gradient(160deg, #0d3528, #0a241c)" }}>
      <span className="relative h-16 w-14 shrink-0 overflow-hidden rounded-t-full border-2 border-[#e9c46a]/70">
        <img src="/cloud/imam.webp" alt="" className="h-full w-full object-cover object-top" />
      </span>
      <span className="flex-1 leading-tight">
        <b className="karam-gold block font-serif text-2xl">سحابة كرم</b>
        <small className="text-[#d9ceb0]">{gifts.length ? `${fmtNum(gifts.length)} هديةً لصاحب الزمان عليه السلام${mine ? ` · منك ${fmtNum(mine)}` : ""}${top ? " ☁️" : ""}` : "ما نُهديه لصاحب الزمان عليه السلام"}</small>
      </span>
      <span className="text-[#f1dc9e]" aria-hidden>←</span>
    </Link>
  );
}

/** بطاقة سحابة كرم بالرئيسية: الغيمة تطفو وتمطر ذهب، وصورة صاحب الزمان يلمع نورها */
export function KaramTile() {
  const gifts = useMahdiGifts();
  const n = gifts?.length ?? 0;
  return (
    <section className="mx-auto max-w-5xl px-4 pt-4" aria-label="سحابة كرم">
      <Link href="/karam/" className="karam-tile relative mt-3 flex h-[112px] items-stretch rounded-3xl border border-[#e9c46a]/45 text-[#f3ead2] shadow-lg">
        <span className="karam-tile-imam relative w-[36%] shrink-0 overflow-hidden rounded-e-none rounded-s-3xl" aria-hidden>
          <img src="/cloud/tile-imam2.webp" alt="" className="karam-drift absolute inset-y-0 right-0 h-full w-auto max-w-none object-cover" />
        </span>
        <span className="relative z-[1] flex flex-1 flex-col justify-center gap-1 leading-tight">
          <b className="font-serif text-[25px] font-bold text-[#f6efdc] drop-shadow-[0_1px_6px_rgba(0,0,0,.35)]">سحابة كرم</b>
          <small className="text-[12.5px] text-[#d9ceb0]">هدايا صاحب الزمان (عج){n ? ` · ${fmtNum(n)} ${n === 1 ? "هدية مُهداة" : "هدايا مُهداة"}` : ""}</small>
        </span>
        <span className="relative w-[27%] shrink-0" aria-hidden>
          <svg viewBox="0 0 100 120" className="karam-arch absolute -top-4 left-1 h-[106px] w-[88px]">
            <g fill="none" stroke="#e9c46a" strokeLinecap="round">
              <path d="M10,118 V52 C10,30 30,18 50,4 C70,18 90,30 90,52 V118" strokeWidth="1.4" opacity=".7" />
              <path d="M17,118 V55 C17,36 34,25 50,13 C66,25 83,36 83,55 V118" strokeWidth=".8" opacity=".45" />
              <path d="M50,4 V-2 M46,0 h8" strokeWidth="1.2" opacity=".7" />
              <path d="M30,40 c6,-6 14,-6 20,-14 c6,8 14,8 20,14" strokeWidth=".8" opacity=".4" />
            </g>
          </svg>
          <span className="karam-bob absolute left-[11px] top-3 block w-[70px]">
            <img src="/cloud/cloud-only.webp" alt="" className="karam-cloud-tile block w-full" />
            <span className="absolute inset-x-0 top-[78%] flex justify-center gap-2.5">
              {[0, 1, 2].map((i) => <i key={i} className="karam-drop" style={{ animationDelay: `${i * 0.45}s` }} />)}
            </span>
          </span>
          <svg viewBox="0 0 70 80" className="absolute -left-[7px] top-[38px] h-[80px] w-[70px] overflow-visible">
            {Array.from({ length: 13 }, (_, i) => { const t = i / 12; const x = (1 - t) * (1 - t) * 6 + 2 * (1 - t) * t * 2 + t * t * 60; const y = (1 - t) * (1 - t) * 2 + 2 * (1 - t) * t * 66 + t * t * 66; return <circle key={i} cx={x} cy={y} r="3.4" fill="url(#tileBead)" />; })}
            <defs><radialGradient id="tileBead" cx="35%" cy="30%" r="70%"><stop offset="0%" stopColor="#fff6d0" /><stop offset="60%" stopColor="#e3bd5e" /><stop offset="100%" stopColor="#9c7020" /></radialGradient></defs>
          </svg>
          {[[22, 22], [80, 58]].map(([l, t], i) => <i key={i} className="karam-spark" style={{ left: `${l}%`, top: `${t}%`, animationDelay: `${i * 0.9}s` }} />)}
        </span>
        <span className="karam-shine pointer-events-none absolute inset-0 overflow-hidden rounded-3xl" aria-hidden />
      </Link>
    </section>
  );
}
