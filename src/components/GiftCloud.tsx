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
      <Link href="/karam/" className="karam-tile relative flex h-[104px] items-stretch overflow-hidden rounded-3xl border border-[#e9c46a]/60 text-[#f3ead2] shadow-lg">
        <span className="karam-tile-imam relative w-[38%] shrink-0 overflow-hidden" aria-hidden>
          <span className="karam-halo absolute" />
          <img src="/cloud/tile-imam.webp" alt="" className="karam-drift h-full w-full object-cover object-top" />
        </span>
        <span className="relative z-[1] flex flex-1 flex-col justify-center gap-0.5 ps-1 leading-tight">
          <b className="karam-gold font-serif text-[26px]">سحابة كرم</b>
          <small className="text-[13px] text-[#d9ceb0]">هدايا صاحب الزمان (عج){n ? ` · ${fmtNum(n)} ${n === 1 ? "هدية مُهداة" : "هدايا مُهداة"}` : ""}</small>
        </span>
        <span className="relative w-[26%] shrink-0" aria-hidden>
          <span className="karam-bob absolute inset-x-0 top-2.5 mx-auto block w-[76px]">
            <img src="/cloud/cloud-only.webp" alt="" className="karam-cloud-tile block w-full" />
            <span className="absolute inset-x-0 top-[78%] flex justify-center gap-2.5">
              {[0, 1, 2].map((i) => <i key={i} className="karam-drop" style={{ animationDelay: `${i * 0.45}s` }} />)}
            </span>
          </span>
          <svg viewBox="0 0 90 40" className="absolute bottom-1 left-1 w-[80%]">
            {Array.from({ length: 13 }, (_, i) => { const t = i / 12; const x = 6 + t * 74; const y = 8 + Math.sin(t * Math.PI) * 18; return <circle key={i} cx={x} cy={y} r="3.4" fill="url(#tileBead)" />; })}
            <defs><radialGradient id="tileBead" cx="35%" cy="30%" r="70%"><stop offset="0%" stopColor="#fff6d0" /><stop offset="60%" stopColor="#e3bd5e" /><stop offset="100%" stopColor="#9c7020" /></radialGradient></defs>
          </svg>
          {[[18, 30], [70, 62], [40, 82]].map(([l, t], i) => <i key={i} className="karam-spark" style={{ left: `${l}%`, top: `${t}%`, animationDelay: `${i * 0.9}s` }} />)}
        </span>
        <span className="karam-shine pointer-events-none absolute inset-0" aria-hidden />
      </Link>
    </section>
  );
}
