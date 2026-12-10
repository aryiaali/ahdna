"use client";

import { useEffect, useState } from "react";
import { collection, limit, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useApp } from "./AppData";
import Avatar, { displayName } from "./Avatar";
import { fmtDay, fmtNum } from "@/lib/dates";
import type { Kind } from "@/lib/types";

type Gift = { id: string; uid: string; kind: Kind; day: string; mahdi: boolean; text: string };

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

/** سحابة كرم: الأعمال الزيادة اللي أهدينا ثوابها لصاحب الزمان عليه السلام */
export default function GiftCloud() {
  const { me, members } = useApp();
  const gifts = useMahdiGifts();
  const [all, setAll] = useState(false);

  if (gifts === null) return null;
  const byKind = new Map<Kind, number>();
  const byUid = new Map<string, number>();
  for (const g of gifts) { byKind.set(g.kind, (byKind.get(g.kind) ?? 0) + 1); byUid.set(g.uid, (byUid.get(g.uid) ?? 0) + 1); }
  const owners = cloudOwners(gifts);
  const shown = all ? gifts : gifts.slice(0, 5);

  return (
    <>
      <h2 className="mt-8 font-serif text-2xl font-bold">سحابة كرم ☁️</h2>
      <section className="card mt-3 p-4 sm:p-5" aria-label="سحابة كرم">
        <p className="text-sm text-mute">اللي أهديناه لصاحب الزمان عليه السلام من الأعمال الزيادة</p>
        {gifts.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-empty/60 px-4 py-4 text-center text-sm leading-relaxed text-mute">
            للحين ما فيها شي. لما تسوّون عمل فوق الحد اليومي وتهدون ثوابه لصاحب الزمان، يطلع هنا 🤍
          </p>
        ) : (
          <>
            <div className="mt-4 text-center">
              <b className="block font-serif text-5xl text-ahd tabular-nums">{fmtNum(gifts.length)}</b>
              <small className="text-mute">{gifts.length === 1 ? "هدية" : "هدية مُهداة"}</small>
            </div>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {[...byKind].sort((a, b) => b[1] - a[1]).map(([k, n]) => (
                <span key={k} className="rounded-full border border-line px-3 py-1 text-sm">{NAMES[k] ?? k} <b className="tabular-nums">×{fmtNum(n)}</b></span>
              ))}
            </div>
            {members.length > 1 && (
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {members.map((m) => (
                  <div key={m.id} className="flex items-center gap-2 rounded-2xl bg-empty/60 px-3 py-2">
                    <Avatar p={m} size={28} />
                    <span className="flex-1 truncate text-sm">{displayName(m, me.id)}</span>
                    {owners.has(m.id) && (
                      <span className="rounded-full bg-ahd/15 px-2 py-0.5 text-xs font-semibold text-ahd" title="أكثر واحد أهدى لصاحب الزمان">☁️ الأكثر إهداءً</span>
                    )}
                    <b className="tabular-nums">{fmtNum(byUid.get(m.id) ?? 0)}</b>
                  </div>
                ))}
              </div>
            )}
            <ul className="mt-4 grid gap-2">
              {shown.map((g) => {
                const who = members.find((m) => m.id === g.uid);
                return (
                  <li key={g.id} className="rounded-2xl border border-line px-3 py-2 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <b>{NAMES[g.kind] ?? g.kind}</b>
                      <small className="text-mute">{who ? `${displayName(who, me.id)} · ` : ""}{fmtDay(g.day, { day: "numeric", month: "long" })}</small>
                    </div>
                    {g.text && <p className="mt-1 leading-relaxed text-mute">{g.text}</p>}
                  </li>
                );
              })}
            </ul>
            {gifts.length > 5 && <button onClick={() => setAll((a) => !a)} className="btn mt-3 w-full">{all ? "أقل" : `عرض الكل (${fmtNum(gifts.length)})`}</button>}
          </>
        )}
      </section>
    </>
  );
}
