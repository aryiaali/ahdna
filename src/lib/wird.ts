/** أذكار الورد: مشتركة بين صفحة الورد وجدول المنافسة */
export type Dhikr = { id: string; text: string; target: number };
export const DEFAULTS: Dhikr[] = [
  { id: "salawat", text: "اللهم صلِّ على محمد وآل محمد", target: 100 },
  { id: "fatima", text: "اللهم صلِّ على فاطمة وأبيها وبعلها وبنيها والسر المستودع فيها بعدد ما أحاط به علمك", target: 100 },
  { id: "faraj", text: "اللهم عجّل لوليك الفرج", target: 100 },
  { id: "istighfar", text: "أستغفر الله ربي وأتوب إليه", target: 100 },
  { id: "tahlil", text: "لا إله إلا الله", target: 100 },
  { id: "hawqala", text: "لا حول ولا قوة إلا بالله العلي العظيم", target: 100 },
  { id: "subhan", text: "سبحان الله وبحمده سبحان الله العظيم", target: 100 },
  { id: "ya-ali", text: "يا علي", target: 110 },
  { id: "ya-hussain", text: "يا حسين", target: 100 },
];
/** لون لكل ذكر: [غامق، فاتح، لون الحلقة] */
export type Tone = { a: string; b: string; ring: string };
export const TONES: Record<string, Tone> = {
  salawat: { a: "#0c4a3a", b: "#1f8a68", ring: "#f3d27a" },     // أخضر زمردي وذهبي
  fatima: { a: "#5e1846", b: "#b04a8c", ring: "#ffd6f0" },     // فوشي وردي
  faraj: { a: "#1b2a5c", b: "#3b5bb5", ring: "#b9cdfc" },       // أزرق ملكي
  istighfar: { a: "#0f4f55", b: "#2a9d9a", ring: "#b8f1ea" },   // فيروزي
  tahlil: { a: "#6b4a12", b: "#c08a2a", ring: "#ffe8a8" },      // ذهبي
  hawqala: { a: "#3f1f5c", b: "#7b4bb0", ring: "#e2cdfb" },     // بنفسجي
  subhan: { a: "#7a2741", b: "#c9567a", ring: "#ffd3df" },      // وردي
  "ya-ali": { a: "#8a6400", b: "#f2c418", ring: "#fff6c2" },    // أصفر
  "ya-hussain": { a: "#5a0f1c", b: "#a3243b", ring: "#ffc9d1" }, // أحمر
};
const EXTRA: Tone[] = [
  { a: "#14405c", b: "#2f7fb0", ring: "#c4e6fb" },
  { a: "#5c3a14", b: "#b0742f", ring: "#fbe0c4" },
  { a: "#4a1f45", b: "#9a4590", ring: "#f6cdf0" },
  { a: "#2e4a14", b: "#6a9a2f", ring: "#e2f6c4" },
];
export const toneOf = (list: Dhikr[], id: string) => TONES[id] ?? EXTRA[Math.max(0, list.filter((d) => !TONES[d.id]).findIndex((d) => d.id === id)) % EXTRA.length];

/** الأذكار الجديدة تنضاف للقائمة المحفوظة بعد الذكر اللي قبلها */
export function withDefaults(list: Dhikr[]): Dhikr[] {
  const out = [...list];
  DEFAULTS.forEach((d, i) => {
    if (out.some((x) => x.id === d.id)) return;
    const prev = i ? out.findIndex((x) => x.id === DEFAULTS[i - 1].id) : -1;
    out.splice(prev + 1, 0, d);
  });
  return out;
}

/** أسماء قصيرة للجدول */
export const SHORT: Record<string, string> = {
  salawat: "الصلاة على محمد وآله",
  fatima: "الصلاة على فاطمة ع",
  faraj: "عجّل لوليك الفرج",
  istighfar: "الاستغفار",
  tahlil: "لا إله إلا الله",
  hawqala: "الحوقلة",
  subhan: "سبحان الله وبحمده",
  "ya-ali": "يا علي",
  "ya-hussain": "يا حسين",
};

/** wird/{uid}_{day}: عدد كل ذكر باليوم، وأسماء الأذكار الخاصة */
export type WirdDay = { uid: string; day: string; counts: Record<string, number>; labels: Record<string, string> };
export const wirdId = (uid: string, day: string) => `${uid}_${day}`;
