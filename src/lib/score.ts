import { countOn, type ReadingIndex } from "./stats";
import type { Kind } from "./types";
import { DEFAULTS, type WirdDay } from "./wird";

/** نقاط المنافسة اليومية */
export const POINTS: Record<Kind, number> = { ashura: 10, layl: 30, ahd: 20, zahra: 10, riwaya: 5, amal: 15, tawassul: 50 };
/** الحد اليومي للنقاط: كل عمل ينحسب له نقاط لين هالعدد باليوم، وأي مرة زيادة تصير هدية (ثوابها يُهدى، بدون نقاط) */
export const POINT_CAP: Record<Kind, number> = { ashura: 5, zahra: 10, riwaya: 5, amal: 5, ahd: 1, layl: 1, tawassul: 1 };
export const pointed = (k: Kind, n: number) => Math.min(n, POINT_CAP[k]);
/** كل ٥٠ ذكر من الورد = نقطة */
export const DHIKR_PER_POINT = 50;
/** …وكل ٥٠ ذكر من باقي الورد (حتى الصلاة على محمد وآله) = ٢٥ نقطة */
export const DHIKR_BLOCK_POINTS = 25;
/** نقطة زيادة لكل ذكر وصل هدفه، و٥ إذا خلص كل الورد */
export const TARGET_BONUS = 1;
export const ALL_WIRD_BONUS = 5;
/** أذكار لها نقاط خاصة: كل «per» مرة = pts. الصلاة على محمد وآله: كل مرة ١٠، الصلاة على فاطمة: كل ٥٠ مرة ٥٠ */
export const DHIKR_POINTS: Record<string, { per: number; pts: number }> = { fatima: { per: 50, pts: 50 } };
export const dhikrPoints = (id: string, n: number) => { const r = DHIKR_POINTS[id]; return r ? Math.floor(n / r.per) * r.pts : 0; };

/** custom: أهداف الأذكار اللي أضفناها، عشان نقطة إكمال الهدف */
/** cls: نقاط الكلاس (الدرس الديني) بكل يوم لكل عضو */
export type ClassDays = Record<string, Record<string, number>>;
export function dayScore(idx: ReadingIndex, wird: WirdDay[], uid: string, day: string, custom: Record<string, number> = {}, cls: ClassDays = {}) {
  let pts = cls[uid]?.[day] ?? 0;
  for (const k of Object.keys(POINTS) as Kind[]) pts += pointed(k, countOn(idx, uid, k, day)) * POINTS[k];
  const w = wird.find((x) => x.uid === uid && x.day === day);
  const num = (n: unknown) => (typeof n === "number" ? n : 0);
  let each = 0, dhikr = 0;
  for (const [k, n] of Object.entries(w?.counts ?? {})) { if (DHIKR_POINTS[k]) each += dhikrPoints(k, num(n)); else dhikr += num(n); }
  const reached = DEFAULTS.filter((d) => num(w?.counts[d.id]) >= d.target).length;
  const customReached = Object.entries(custom).filter(([id, t]) => t > 0 && num(w?.counts[id]) >= t).length;
  const bonus = (reached + customReached) * TARGET_BONUS + (reached === DEFAULTS.length ? ALL_WIRD_BONUS : 0);
  return pts + each + Math.floor(dhikr / DHIKR_PER_POINT) * DHIKR_BLOCK_POINTS + bonus;
}

/** الفايزين باليوم: أعلى نقاط (أكثر من واحد لو تعادل). فاضي إذا محد سوّى شي */
export function winners(idx: ReadingIndex, wird: WirdDay[], uids: string[], day: string, custom: Record<string, number> = {}, cls: ClassDays = {}) {
  const s = uids.map((u) => ({ u, p: dayScore(idx, wird, u, day, custom, cls) }));
  const top = Math.max(0, ...s.map((x) => x.p));
  return top > 0 ? s.filter((x) => x.p === top).map((x) => x.u) : [];
}
