"use client";

import { useMemo } from "react";
import { useApp } from "./AppData";
import Seal from "./Seal";
import Avatar, { displayName } from "./Avatar";
import { cloudOwners, useMahdiGifts } from "./GiftCloud";
import { addDays, fmtNum } from "@/lib/dates";
import { countOn } from "@/lib/stats";
import { useCustomTargets } from "./useSharedWird";
import { useClassScores } from "./useClassScores";
import { khadim } from "@/lib/gender";
import { ALL_WIRD_BONUS, TARGET_BONUS, DHIKR_BLOCK_POINTS, DHIKR_PER_POINT, DHIKR_POINTS, POINTS, dayScore, winners } from "@/lib/score";
import { KINDS, type Profile } from "@/lib/types";
import { DEFAULTS, SHORT, TONES } from "@/lib/wird";

const KIND_COLOR = { ashura: "var(--ashura)", ahd: "var(--ahd)", zahra: "var(--zahra)", layl: "var(--layl)" } as const;
const KIND_SHORT = { ashura: "زيارة عاشوراء", ahd: "دعاء العهد", zahra: "تسبيحة الزهراء عليها السلام", layl: "صلاة الليل" } as const;
const GOLD = "#e0b13a";

/** منصة التتويج وجدول كل العبادات والأذكار ليوم واحد */
export default function Board({ day }: { day: string }) {
  const { me, members, index, wird, today } = useApp();
  const uids = members.map((m) => m.id);
  const custom = useCustomTargets();
  const { days: cls } = useClassScores();
  const clouds = cloudOwners(useMahdiGifts());
  const scores = members.map((m) => dayScore(index, wird, m.id, day, custom, cls));
  const win = winners(index, wird, uids, day, custom, cls);
  const isToday = day === today;

  // تيجان آخر ٧ أيام
  const crowns = useMemo(() => {
    const c = new Map<string, number>();
    for (let i = 0; i < 7; i++) for (const u of winners(index, wird, uids, addDays(today, -i), custom, cls)) c.set(u, (c.get(u) ?? 0) + 1);
    return c;
  }, [index, wird, today, uids.join(), custom, cls]); // eslint-disable-line react-hooks/exhaustive-deps

  // صفوف الأذكار: كل ذكر قاله أحد في هذا اليوم
  const dhikrRows = useMemo(() => {
    const docs = members.map((m) => wird.find((w) => w.uid === m.id && w.day === day));
    const ids = new Set<string>();
    docs.forEach((d) => d && Object.entries(d.counts).forEach(([id, n]) => n > 0 && ids.add(id)));
    const order = (id: string) => { const i = DEFAULTS.findIndex((d) => d.id === id); return i < 0 ? 999 : i; };
    return [...ids].sort((a, b) => order(a) - order(b)).map((id) => ({
      id,
      label: SHORT[id] ?? docs.find((d) => d?.labels[id])?.labels[id] ?? "ذكر",
      color: TONES[id]?.b ?? "var(--mute)",
      values: docs.map((d) => d?.counts[id] ?? 0),
    }));
  }, [members, wird, day]);

  const kindRows: { id: string; label: string; color: string; values: number[] }[] = KINDS.map((k) => ({ id: k.kind, label: KIND_SHORT[k.kind], color: KIND_COLOR[k.kind], values: members.map((m) => countOn(index, m.id, k.kind, day)) }));
  // روايات كامل الزيارات: تطلع بس إذا أحد قرا منها هاليوم
  const riwaya = members.map((m) => countOn(index, m.id, "riwaya", day));
  if (riwaya.some(Boolean)) kindRows.push({ id: "riwaya", label: "روايات كامل الزيارات", color: "var(--ahd)", values: riwaya });
  const amal = members.map((m) => countOn(index, m.id, "amal", day));
  if (amal.some(Boolean)) kindRows.push({ id: "amal", label: "أعمال اليوم", color: "var(--layl)", values: amal });
  const taw = members.map((m) => countOn(index, m.id, "tawassul", day));
  if (taw.some(Boolean)) kindRows.push({ id: "tawassul", label: "دعاء التوسل", color: "var(--ahd)", values: taw });
  const dars = members.map((m) => cls[m.id]?.[day] ?? 0);
  if (dars.some(Boolean)) kindRows.push({ id: "dars", label: "الدرس الديني (نقاط)", color: "var(--ahd)", values: dars });

  // ترتيب المنصة: الفايز بالنص، واللي بعده على الجنب
  const ranked = members.map((m, i) => ({ m, p: scores[i] })).sort((a, b) => b.p - a.p);
  const top3 = ranked.slice(0, 3);
  const podium = top3.length >= 2 ? [top3[1], top3[0], ...top3.slice(2)] : top3;
  const rest = ranked.slice(3);
  const tie = win.length > 1;

  return (
    <>
      <section className="card mt-4 overflow-hidden p-0" aria-label="منصة التتويج">
        <div className="px-4 pt-4 text-center sm:px-5">
          <h2 className="font-serif text-2xl font-bold">منصة التتويج 👑</h2>
          <p className="mt-1 text-sm text-mute">
            {!win.length ? (isToday ? "لم يبدأ أحدٌ بعد اليوم، فمَن يسبق؟" : "لا توجد عبادات مسجّلة في هذا اليوم")
              : tie ? (win.length === 2 ? "تعادل! كلاهما فائز 🤍" : `تعادل! ${fmtNum(win.length)} فائزين 🤍`)
              : `${isToday ? "متصدِّر اليوم" : "الفائز في هذا اليوم"}: ${displayName(members.find((m) => m.id === win[0]), me.id)}`}
          </p>
        </div>

        <div className="mt-4 flex items-end justify-center gap-2 px-3 sm:gap-6">
          {podium.map(({ m, p }) => {
            const won = win.includes(m.id);
            const h = !win.length ? 70 : won ? 120 : 76;
            return (
              <div key={m.id} className={`flex flex-col items-center ${podium.length > 2 ? "w-24 sm:w-32" : "w-32 sm:w-36"}`}>
                <span className={`text-3xl leading-none transition ${won ? "" : "opacity-0"}`} aria-hidden>👑</span>
                <span className="mt-1 rounded-full p-[3px]" style={{ background: won ? GOLD : "transparent" }}>
                  <Avatar p={m} size={won ? 64 : 52} />
                </span>
                <b className="mt-1.5 max-w-full truncate text-base">{displayName(m, me.id)}<Seal p={m} />{clouds.has(m.id) && <span className="ms-1" title="الأكثر إهداءً لصاحب الزمان عليه السلام" aria-label="الأكثر إهداءً لصاحب الزمان">☁️</span>}</b>
                {khadim(m) && <small className="max-w-full truncate text-[10px] text-ahd">{m.gender === "f" ? "خادمة أهل البيت" : "خادم أهل البيت"}</small>}
                <div className="mt-2 grid w-full place-items-center rounded-t-2xl text-white shadow-inner transition-all"
                  style={{ height: h, background: won ? `linear-gradient(180deg,${GOLD},#b07d12)` : "linear-gradient(180deg,#b9b2a6,#8f877a)" }}>
                  <span className="text-center leading-tight">
                    <b className="block text-3xl tabular-nums">{fmtNum(p)}</b>
                    <small className="text-xs opacity-90">نقطة</small>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        {rest.length > 0 && (
          <ol className="mx-4 mt-3 grid gap-1.5 pb-3" start={4}>
            {rest.map(({ m, p }, i) => (
              <li key={m.id} className="flex items-center gap-3 rounded-xl bg-empty/40 px-3 py-1.5">
                <span className="w-5 text-center text-sm text-mute tabular-nums">{fmtNum(i + 4)}</span>
                <Avatar p={m} size={28} />
                <span className="flex-1 truncate">{displayName(m, me.id)}</span>
                <b className="tabular-nums">{fmtNum(p)}</b>
              </li>
            ))}
          </ol>
        )}
        <div className="border-t border-line bg-empty/40 px-4 py-2.5 text-center text-sm">
          تيجان آخر ٧ أيام:{" "}
          {members.map((m, i) => (
            <span key={m.id}>{i > 0 && " · "}{displayName(m, me.id)} <b>👑 {fmtNum(crowns.get(m.id) ?? 0)}</b></span>
          ))}
        </div>
      </section>

      <section className="card mt-4 overflow-x-auto p-0" aria-label="جدول العبادات">
        <table className="w-full min-w-[320px] border-collapse text-start">
          <thead>
            <tr className="border-b border-line text-sm text-mute">
              <th className="px-4 py-3 text-start font-medium">العبادة</th>
              {members.map((m) => (
                <th key={m.id} className="px-2 py-3 font-medium">
                  <span className="flex flex-col items-center gap-1"><Avatar p={m} size={28} /><span className="max-w-20 truncate">{displayName(m, me.id)}</span></span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <Group title="العبادات" cols={members.length} />
            {kindRows.map((r) => <Row key={r.id} {...r} members={members} />)}
            <Group title="الأذكار" cols={members.length} />
            {dhikrRows.length ? dhikrRows.map((r) => <Row key={r.id} {...r} members={members} />)
              : <tr><td colSpan={members.length + 1} className="px-4 py-3 text-center text-sm text-mute">لا توجد أذكار مسجّلة في هذا اليوم</td></tr>}
            <tr className="border-t-2 border-line bg-empty/40">
              <td className="px-4 py-3 font-bold">النقاط</td>
              {scores.map((p, i) => (
                <td key={members[i].id} className="px-2 py-3 text-center text-lg font-bold tabular-nums" style={win.includes(members[i].id) ? { color: "#a87610" } : undefined}>
                  {win.includes(members[i].id) && "👑 "}{fmtNum(p)}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </section>
      <p className="mt-2 px-1 text-xs leading-relaxed text-mute">
        النقاط: زيارة عاشوراء {fmtNum(POINTS.ashura)}، صلاة الليل {fmtNum(POINTS.layl)}، دعاء العهد {fmtNum(POINTS.ahd)}، كلُّ تسبيحة زهراء {fmtNum(POINTS.zahra)}، وكلُّ رواية من كامل الزيارات {fmtNum(POINTS.riwaya)}، وكلُّ عمل من أعمال اليوم {fmtNum(POINTS.amal)}، ودعاء التوسل {fmtNum(POINTS.tawassul)} (مرةً في الأسبوع، من الثلاثاء إلى الثلاثاء)، ودرجات الدرس الديني (التمارين والاختبار الشامل) تُضاف كما هي، وإعادة الدرس تزيد فقط بمقدار تحسُّن الدرجة، وكلُّ {fmtNum(DHIKR_POINTS.fatima.per)} «اللهم صل على فاطمة…» {fmtNum(DHIKR_POINTS.fatima.pts)} نقطة، وكلُّ {fmtNum(DHIKR_PER_POINT)} من أذكار الورد الأخرى (منها الصلاة على محمد وآله) {fmtNum(DHIKR_BLOCK_POINTS)} نقطة. وكلُّ ذكرٍ يبلغ هدفه +{fmtNum(TARGET_BONUS)}، وإذا اكتمل الورد كلُّه +{fmtNum(ALL_WIRD_BONUS)} إضافية. والحدّ اليومي: دعاء العهد وصلاة الليل مرةً واحدة، وتسبيحة الزهراء حتى ١٠ مرات، والزيارة والروايات والأعمال حتى ٥ مرات، وكلُّ مرةٍ زائدة تُسجَّل هديةً بلا نقاط 🎁.
      </p>
    </>
  );
}

function Group({ title, cols }: { title: string; cols: number }) {
  return <tr><td colSpan={cols + 1} className="bg-empty/40 px-4 py-1.5 text-xs font-semibold text-mute">{title}</td></tr>;
}

function Row({ label, color, values, members }: { label: string; color: string; values: number[]; members: Profile[] }) {
  const top = Math.max(...values);
  return (
    <tr className="border-b border-line last:border-0">
      <td className="px-4 py-2.5">
        <span className="flex items-center gap-2"><span className="h-3 w-3 shrink-0 rounded-full" style={{ background: color }} aria-hidden />{label}</span>
      </td>
      {values.map((v, i) => (
        <td key={members[i].id} className={`px-2 py-2.5 text-center tabular-nums ${v && v === top ? "font-bold" : v ? "" : "text-mute"}`}>
          {v ? fmtNum(v) : "—"}
        </td>
      ))}
    </tr>
  );
}
