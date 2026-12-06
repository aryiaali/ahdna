import { addDays, todayKey } from "./dates";
import type { Kind, Reading } from "./types";

/** فهرس: user -> kind -> day -> count */
export type ReadingIndex = Map<string, Map<Kind, Map<string, number>>>;

export function indexReadings(rows: Reading[]): ReadingIndex {
  const idx: ReadingIndex = new Map();
  for (const r of rows) {
    if (!idx.has(r.user_id)) idx.set(r.user_id, new Map());
    const byKind = idx.get(r.user_id)!;
    if (!byKind.has(r.kind)) byKind.set(r.kind, new Map());
    byKind.get(r.kind)!.set(r.day, r.count);
  }
  return idx;
}

export const countOn = (idx: ReadingIndex, user: string, kind: Kind, day: string) =>
  idx.get(user)?.get(kind)?.get(day) ?? 0;

export function totals(idx: ReadingIndex, user: string, kind: Kind) {
  const m = idx.get(user)?.get(kind);
  let days = 0, times = 0;
  m?.forEach((c) => { days++; times += c; });
  return { days, times };
}

/** أيام متتالية حتى اليوم (أو أمس إذا اليوم لسه ما انقرأ) */
export function streak(idx: ReadingIndex, user: string, kind: Kind) {
  let k = todayKey();
  if (!countOn(idx, user, kind, k)) k = addDays(k, -1);
  let n = 0;
  while (countOn(idx, user, kind, k)) { n++; k = addDays(k, -1); }
  return n;
}
