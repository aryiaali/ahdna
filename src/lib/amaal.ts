import { AMAAL_DAYS, AMAAL_GENERAL, type AmaalDay } from "./amaal-days";
import { addDays, fromKey } from "./dates";
import { HIJRI_MONTHS, hijriOf } from "./occasions";

/** عمل مستحب من مفاتيح الجنان: عنوانه وسطور مختصرة من النص نفسه ورابط للنص الكامل */
export type Amal = { key: string; title: string; brief: string[]; href: string; when: "night" | "day" | "month"; steps?: boolean };

const month = (m: number) => HIJRI_MONTHS[m - 1].replace("شهر ", "");
const strip = (s: string) => s.replace(/[ً-ْٰ]/g, "");

function titleOf(a: AmaalDay) {
  const t = strip(a.t);
  return a.d === "raghaib" || t.includes(month(a.m)) ? t : `${t} من ${month(a.m)}`;
}

/**
 * أعمال اليوم الهجري `day`: «night» ليلته (تبدأ من مغرب اليوم اللي قبله)، و«day» نهاره.
 * ليلة الرغائب: ليلة أول جمعة من رجب.
 */
export function amaalOf(day: string, offset = 0): { night: Amal[]; day: Amal[] } {
  const h = hijriOf(day, offset);
  const isLast = hijriOf(addDays(day, 1), offset).d === 1;
  const friday = fromKey(day).getDay() === 5;
  const hits = AMAAL_DAYS.filter((a) => a.m === h.m && (a.d === h.d || (a.d === "last" && isLast) || (a.d === "raghaib" && friday && h.d <= 7)));
  const toAmal = (a: AmaalDay): Amal => ({ key: `${a.c}.${a.s}`, title: titleOf(a), brief: a.b, href: `/book/amaal/#${a.c}.${a.s}`, when: a.n ? "night" : "day", steps: a.d === "raghaib" });
  const night = hits.filter((a) => a.n).map(toAmal);
  const dayA = hits.filter((a) => !a.n).map(toAmal);
  // أول خميس من رجب: صيامه من أعمال ليلة الرغائب (ليلتها تبدأ مغرب نفس اليوم)، فنذكّر فيه من الصبح
  if (h.m === 7 && fromKey(day).getDay() === 4 && h.d <= 7) {
    const r = AMAAL_DAYS.find((a) => a.d === "raghaib")!;
    dayA.unshift({ key: "raghaib-fast", title: "صيام أول خميس من رجب", brief: [r.b[0], "والليلة (من المغرب) ليلة الرغائب، وتظهر أعمالها لك في الليل"], href: `/book/amaal/#${r.c}.${r.s}`, when: "day" });
  }
  if (friday) {
    night.push({ key: "jumua-n", title: "أعمال ليلة الجمعة", brief: [], href: "/book/mafatih/#5.1", when: "night" });
    dayA.push({ key: "jumua-d", title: "أعمال يوم الجمعة", brief: [], href: "/book/mafatih/#5.2", when: "day" });
  }
  return { night, day: dayA };
}

/** أعمال الشهر العامة (رجب وشعبان ورمضان) */
export function monthAmaal(day: string, offset = 0): Amal | null {
  const h = hijriOf(day, offset);
  const g = AMAAL_GENERAL[h.m];
  return g ? { key: `${g.c}.${g.s}`, title: `أعمال ${HIJRI_MONTHS[h.m - 1].startsWith("شهر") ? HIJRI_MONTHS[h.m - 1] : "شهر " + HIJRI_MONTHS[h.m - 1]} لكل يوم`, brief: g.b, href: `/book/amaal/#${g.c}.${g.s}`, when: "month" } : null;
}
