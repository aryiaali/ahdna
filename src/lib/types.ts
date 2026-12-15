/** riwaya: روايات كامل الزيارات المقروءة باليوم، amal: أعمال اليوم المستحبة اللي انسوّت ، tawassul: دعاء التوسل مرة بالأسبوع (ما يطلعون في جدول المهام) */
export type Kind = "ashura" | "ahd" | "zahra" | "layl" | "riwaya" | "amal" | "tawassul";

export const KINDS: { kind: Exclude<Kind, "riwaya" | "amal" | "tawassul">; title: string; hint: string }[] = [
  { kind: "ashura", title: "زيارة عاشوراء", hint: "مع اللعن والسلام مئة مرة" },
  { kind: "ahd", title: "دعاء العهد", hint: "يُستحَبّ بعد صلاة الصبح" },
  { kind: "zahra", title: "تسبيحة الزهراء عليها السلام", hint: "عددٌ مفتوح، وكلُّ تسبيحةٍ تُحسَب" },
  { kind: "layl", title: "صلاة الليل", hint: "أفضل وقتها السَّحَر قبل الفجر" },
];

/** users/{uid} */
export type Profile = {
  id: string;
  name: string;
  /** صورة JPEG صغيرة بصيغة data URL، مخزّنة داخل المستند */
  photo: string | null;
  /** m: خادم، f: خادمة (لصيغة الكلام واللقب) */
  gender?: "m" | "f" | null;
  /** الفئة العمرية (مو العمر نفسه): c طفل، t ١٣–١٩، y ٢٠–٣٤، m ٣٥–٥٤، s ٥٥ فأكثر — للون علامة التوثيق */
  age?: AgeGroup | null;
};
export type AgeGroup = "c" | "t" | "y" | "m" | "s";

/** settings/shared */
export type Settings = {
  cycleStart: string;
  hijriOffset: number;
};

/** readings/{uid}_{kind}_{day} */
export type Reading = {
  uid: string;
  kind: Kind;
  day: string;
  count: number;
  /** وقت أول قراءة باليوم (ms)، من ساعة السيرفر. null للقراءات القديمة أو لحظة الحفظ */
  firstAt: number | null;
};

/** الحد الأعلى لعدد المرات باليوم */
export const MAX_COUNT: Record<Kind, number> = { ashura: 100, ahd: 100, zahra: 1000, layl: 10, riwaya: 100, amal: 30, tawassul: 1 };

export const readingId = (uid: string, kind: Kind, day: string) => `${uid}_${kind}_${day}`;
