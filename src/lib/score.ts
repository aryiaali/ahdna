import { countOn, type ReadingIndex } from "./stats";
import type { Kind } from "./types";
import type { WirdDay } from "./wird";

/** نقاط المنافسة اليومية */
export const POINTS: Record<Kind, number> = { ashura: 10, layl: 30, ahd: 20, zahra: 3, riwaya: 5, amal: 15, tawassul: 50 };
/** كل ٥٠ ذكر من الورد = نقطة */
export const DHIKR_PER_POINT = 50;
/** …وكل ٥٠ ذكر من باقي الورد = ٢٥ نقطة */
export const DHIKR_BLOCK_POINTS = 25;
/** أذكار لها نقاط خاصة: كل «per» مرة = pts. الصلاة على محمد وآله: كل مرة ١٠، الصلاة على فاطمة: كل ١٤ مرة ١٠ */
export const DHIKR_POINTS: Record<string, { per: number; pts: number }> = { salawat: { per: 1, pts: 10 }, fatima: { per: 14, pts: 10 } };
export const dhikrPoints = (id: string, n: number) => { const r = DHIKR_POINTS[id]; return r ? Math.floor(n / r.per) * r.pts : 0; };

export function dayScore(idx: ReadingIndex, wird: WirdDay[], uid: string, day: string) {
  let pts = 0;
  for (const k of Object.keys(POINTS) as Kind[]) pts += countOn(idx, uid, k, day) * POINTS[k];
  const w = wird.find((x) => x.uid === uid && x.day === day);
  const num = (n: unknown) => (typeof n === "number" ? n : 0);
  let each = 0, dhikr = 0;
  for (const [k, n] of Object.entries(w?.counts ?? {})) { if (DHIKR_POINTS[k]) each += dhikrPoints(k, num(n)); else dhikr += num(n); }
  return pts + each + Math.floor(dhikr / DHIKR_PER_POINT) * DHIKR_BLOCK_POINTS;
}

/** الفايزين باليوم: أعلى نقاط (أكثر من واحد لو تعادل). فاضي إذا محد سوّى شي */
export function winners(idx: ReadingIndex, wird: WirdDay[], uids: string[], day: string) {
  const s = uids.map((u) => ({ u, p: dayScore(idx, wird, u, day) }));
  const top = Math.max(0, ...s.map((x) => x.p));
  return top > 0 ? s.filter((x) => x.p === top).map((x) => x.u) : [];
}
