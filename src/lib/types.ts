export type Kind = "ashura" | "ahd";

export const KINDS: { kind: Kind; title: string; hint: string }[] = [
  { kind: "ashura", title: "زيارة عاشوراء", hint: "مع اللعن والسلام مئة مرة" },
  { kind: "ahd", title: "دعاء العهد", hint: "يُستحب بعد صلاة الصبح" },
];

/** users/{uid} */
export type Profile = {
  id: string;
  name: string;
  /** صورة JPEG صغيرة بصيغة data URL، مخزّنة داخل المستند */
  photo: string | null;
};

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

export const readingId = (uid: string, kind: Kind, day: string) => `${uid}_${kind}_${day}`;
