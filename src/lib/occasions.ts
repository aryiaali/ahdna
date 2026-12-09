import { addDays, fromKey, toKey } from "./dates";

export type OccasionType = "eid" | "joy" | "grief" | "night";

export type Occasion = {
  /** الشهر الهجري 1-12 */
  m: number;
  /** اليوم، أو "last" لآخر يوم في الشهر */
  d: number | "last";
  title: string;
  type: OccasionType;
  /** ملاحظة قصيرة، مثل اختلاف الروايات */
  note?: string;
};

export const HIJRI_MONTHS = [
  "محرّم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة",
  "رجب", "شعبان", "شهر رمضان", "شوّال", "ذو القعدة", "ذو الحجة",
];

export const TYPE_LABEL: Record<OccasionType, string> = {
  eid: "عيد",
  joy: "مولد وفرح",
  grief: "ذكرى حزن",
  night: "ليلة ويوم",
};

/**
 * المناسبات على المشهور عند الشيعة الإمامية.
 * بعض التواريخ فيها أكثر من رواية، ومذكورة في note.
 */
export const OCCASIONS: Occasion[] = [
  // محرّم
  { m: 1, d: 1, title: "رأس السنة الهجرية", type: "night" },
  { m: 1, d: 10, title: "يوم عاشوراء، استشهاد الإمام الحسين عليه السلام", type: "grief" },
  { m: 1, d: 25, title: "شهادة الإمام زين العابدين عليه السلام", type: "grief", note: "وقيل ١٢ أو ١٨ محرّم" },
  // صفر
  { m: 2, d: 7, title: "شهادة الإمام الحسن المجتبى عليه السلام", type: "grief", note: "على رواية، والمشهور ٢٨ صفر" },
  { m: 2, d: 20, title: "زيارة الأربعين", type: "grief" },
  { m: 2, d: 28, title: "وفاة النبي ﷺ وشهادة الإمام الحسن عليه السلام", type: "grief" },
  { m: 2, d: "last", title: "شهادة الإمام الرضا عليه السلام", type: "grief", note: "وقيل ١٧ صفر" },
  // ربيع الأول
  { m: 3, d: 8, title: "شهادة الإمام الحسن العسكري عليه السلام", type: "grief" },
  { m: 3, d: 9, title: "بداية إمامة صاحب العصر والزمان عجّل الله فرجه", type: "joy" },
  { m: 3, d: 17, title: "المولد النبوي الشريف وولادة الإمام الصادق عليه السلام", type: "joy" },
  // ربيع الآخر
  { m: 4, d: 8, title: "ولادة الإمام الحسن العسكري عليه السلام", type: "joy", note: "وقيل ١٠ ربيع الآخر" },
  // جمادى الأولى
  { m: 5, d: 5, title: "ولادة السيدة زينب عليها السلام", type: "joy" },
  { m: 5, d: 13, title: "شهادة السيدة الزهراء عليها السلام (رواية ٧٥ يوماً)", type: "grief" },
  // جمادى الآخرة
  { m: 6, d: 3, title: "شهادة السيدة الزهراء عليها السلام (رواية ٩٥ يوماً)", type: "grief" },
  { m: 6, d: 13, title: "وفاة السيدة أم البنين عليها السلام", type: "grief" },
  { m: 6, d: 20, title: "ولادة السيدة الزهراء عليها السلام", type: "joy" },
  // رجب
  { m: 7, d: 1, title: "ولادة الإمام الباقر عليه السلام", type: "joy" },
  { m: 7, d: 3, title: "شهادة الإمام الهادي عليه السلام", type: "grief" },
  { m: 7, d: 10, title: "ولادة الإمام الجواد عليه السلام", type: "joy" },
  { m: 7, d: 13, title: "ولادة أمير المؤمنين الإمام علي عليه السلام", type: "joy" },
  { m: 7, d: 15, title: "وفاة السيدة زينب عليها السلام", type: "grief", note: "على رواية" },
  { m: 7, d: 25, title: "شهادة الإمام الكاظم عليه السلام", type: "grief" },
  { m: 7, d: 27, title: "المبعث النبوي الشريف", type: "eid" },
  // شعبان
  { m: 8, d: 3, title: "ولادة الإمام الحسين عليه السلام", type: "joy" },
  { m: 8, d: 4, title: "ولادة أبي الفضل العباس عليه السلام", type: "joy" },
  { m: 8, d: 5, title: "ولادة الإمام زين العابدين عليه السلام", type: "joy" },
  { m: 8, d: 11, title: "ولادة علي الأكبر عليه السلام", type: "joy" },
  { m: 8, d: 15, title: "ولادة الإمام المهدي عجّل الله فرجه", type: "joy" },
  // شهر رمضان
  { m: 9, d: 1, title: "أول شهر رمضان المبارك", type: "night" },
  { m: 9, d: 10, title: "وفاة السيدة خديجة الكبرى عليها السلام", type: "grief" },
  { m: 9, d: 15, title: "ولادة الإمام الحسن المجتبى عليه السلام", type: "joy" },
  { m: 9, d: 19, title: "ضربة أمير المؤمنين عليه السلام، وليلة القدر الأولى في ليلته", type: "night" },
  { m: 9, d: 21, title: "شهادة أمير المؤمنين عليه السلام، وليلة القدر الثانية في ليلته", type: "grief" },
  { m: 9, d: 23, title: "ليلة القدر الثالثة في ليلته", type: "night" },
  // شوّال
  { m: 10, d: 1, title: "عيد الفطر المبارك", type: "eid" },
  { m: 10, d: 25, title: "شهادة الإمام الصادق عليه السلام", type: "grief" },
  // ذو القعدة
  { m: 11, d: 1, title: "ولادة السيدة فاطمة المعصومة عليها السلام", type: "joy" },
  { m: 11, d: 11, title: "ولادة الإمام الرضا عليه السلام", type: "joy" },
  { m: 11, d: "last", title: "شهادة الإمام الجواد عليه السلام", type: "grief" },
  // ذو الحجة
  { m: 12, d: 7, title: "شهادة الإمام الباقر عليه السلام", type: "grief" },
  { m: 12, d: 9, title: "يوم عرفة", type: "night" },
  { m: 12, d: 10, title: "عيد الأضحى المبارك", type: "eid" },
  { m: 12, d: 15, title: "ولادة الإمام الهادي عليه السلام", type: "joy", note: "وقيل ٢ رجب" },
  { m: 12, d: 18, title: "عيد الغدير الأغر", type: "eid" },
  { m: 12, d: 24, title: "يوم المباهلة", type: "night" },
];

export type HijriDate = { y: number; m: number; d: number };

const fmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric", year: "numeric" });

/**
 * التاريخ الهجري لليوم المحلي. الأساس تقويم أم القرى.
 * offset يعدّل حسب رؤية الهلال عندكم: -1 يعني إن الشهر عندكم يبدأ بعد أم القرى بيوم.
 */
export function hijriOf(dayKey: string, offset = 0): HijriDate {
  const parts = fmt.formatToParts(fromKey(addDays(dayKey, offset)));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return { y: get("year"), m: get("month"), d: get("day") };
}

export function hijriLabel(h: HijriDate) {
  return `${h.d.toLocaleString("ar-SA")} ${HIJRI_MONTHS[h.m - 1]} ${h.y.toLocaleString("ar-SA", { useGrouping: false })} هـ`;
}

export type DatedOccasion = Occasion & { day: string; hijri: HijriDate; inDays: number };

/** كل المناسبات من اليوم لمدة `span` يوم قدام */
export function upcoming(from: string, offset = 0, span = 365): DatedOccasion[] {
  const out: DatedOccasion[] = [];
  let next = hijriOf(from, offset);
  for (let i = 0; i < span; i++) {
    const day = addDays(from, i);
    const h = next;
    next = hijriOf(addDays(day, 1), offset);
    const isLast = next.d === 1;
    for (const o of OCCASIONS) {
      if (o.m === h.m && (o.d === h.d || (o.d === "last" && isLast))) out.push({ ...o, day, hijri: h, inDays: i });
    }
  }
  return out;
}

export const occasionsOn = (day: string, offset = 0) => upcoming(day, offset, 1);

export { toKey };

/** مناسبة الثيم الحالية (وفاة أو مولد أو عيد وفرح): من ليلتها (الساعة ٥ العصر تقريبًا قبل المغرب) لآخر يومها.
 *  بعد المغرب الليلة تتبع اليوم الجاي، فليلة المناسبة الجاية تتقدّم على اليوم الحالي. والوفاة تتقدّم على المولد إذا اجتمعوا. */
export function occasionNow(today: string, offset: number, now: Date = new Date()): { occ: DatedOccasion; eve: boolean; kind: "grief" | "mawlid" | "joy" } | null {
  const list = upcoming(today, offset, 2);
  const pick = (d: number) => {
    const g = list.find((o) => o.inDays === d && o.type === "grief");
    if (g) return { occ: g, kind: "grief" as const };
    const m = list.find((o) => o.inDays === d && o.type === "joy" && /ولادة|المولد/.test(o.title));
    if (m) return { occ: m, kind: "mawlid" as const };
    const j = list.find((o) => o.inDays === d && (o.type === "joy" || o.type === "eid"));
    return j ? { occ: j, kind: "joy" as const } : null;
  };
  if (now.getHours() >= 17) { const e = pick(1); if (e) return { ...e, eve: true }; }
  const d = pick(0);
  return d ? { ...d, eve: false } : null;
}
export const mawlidNow = (today: string, offset: number, now?: Date) => { const r = occasionNow(today, offset, now); return r?.kind === "mawlid" ? r : null; };
export const griefNow = (today: string, offset: number, now?: Date) => { const r = occasionNow(today, offset, now); return r?.kind === "grief" ? r : null; };
