"use client";

import { royalSrc, useRoyal } from "@/lib/royal";
import { useEffect, useState } from "react";
import { useBlack } from "@/lib/black";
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
      data-green-bg style={{ background: "radial-gradient(18rem 10rem at 85% 0%, #1d5644 0%, transparent 70%), linear-gradient(160deg, #0d3528, #0a241c)" }}>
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
  const royal = useRoyal();
  const black = useBlack();
  const gifts = useMahdiGifts();
  const n = gifts?.length ?? 0;
  return (
    <section className="mx-auto max-w-5xl px-4 pt-4" aria-label="سحابة كرم">
      <Link href="/karam/" className="relative mt-4 block aspect-[1047/288] text-[#f6efdc]">
        <img src={black ? "/cloud/karam-tile-black.webp" : royalSrc("/cloud/karam-tile.webp", royal)} alt="" aria-hidden className="pointer-events-none absolute left-[-0.86%] top-[-12.5%] w-[101.82%] max-w-none select-none" />
        <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-[22px]" aria-hidden><span className="karam-halo absolute" style={{ left: "85.6%", top: "17%" }} /></span>
        {[[93, 14], [76, 22], [95, 58]].map(([l, t], i) => <i key={i} aria-hidden className="karam-spark" style={{ left: `${l}%`, top: `${t}%`, animationDelay: `${i * 0.9}s` }} />)}
        <span className="absolute inset-y-0 right-[31.5%] flex flex-col justify-center gap-1 pt-1 text-right leading-tight">
          <b className="font-serif text-[22px] font-bold drop-shadow-[0_1px_6px_rgba(0,0,0,.35)]">سحابة كرم</b>
          <small className="whitespace-nowrap text-[12.5px] text-[#d9d0b6]">هدايا صاحب الزمان (عج){n ? ` · ${fmtNum(n)} ${n === 1 ? "هدية مُهداة" : "هدايا مُهداة"}` : ""}</small>
        </span>
        <span className="karam-shine pointer-events-none absolute inset-0 overflow-hidden rounded-[22px]" aria-hidden />
      </Link>
    </section>
  );
}
