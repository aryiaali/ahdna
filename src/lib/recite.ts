/**
 * تلاوة آية آية. الملفات من everyayah.com (ملف لكل آية: SSSAAA.mp3)،
 * وإذا ما اشتغل الملف ننتقل للمصدر الاحتياطي cdn.islamic.network (يرقّم الآيات من ١ إلى ٦٢٣٦).
 */
export const RECITERS = [
  { id: "alafasy", name: "مشاري العفاسي", ea: "Alafasy_128kbps", cdn: ["128/ar.alafasy", "64/ar.alafasy"] },
  { id: "basit", name: "عبد الباسط عبد الصمد (مرتّل)", ea: "Abdul_Basit_Murattal_192kbps", cdn: ["192/ar.abdulbasitmurattal", "64/ar.abdulbasitmurattal"] },
  { id: "minshawi", name: "محمد صديق المنشاوي", ea: "Minshawy_Murattal_128kbps", cdn: ["128/ar.minshawi"] },
  { id: "husary", name: "محمود خليل الحصري", ea: "Husary_128kbps", cdn: ["128/ar.husary", "64/ar.husary"] },
  { id: "parhizgar", name: "شهريار پرهيزگار", ea: "Parhizgar_48kbps", cdn: ["48/ar.parhizgar"] },
] as const;
export type ReciterId = (typeof RECITERS)[number]["id"];
export const RECITER_KEY = "ahdna:reciter";

const pad = (n: number) => String(n).padStart(3, "0");

/** روابط الآية بالترتيب: الأساسي ثم الاحتياطي. global = رقم الآية من بداية المصحف */
export function ayahUrls(r: ReciterId, n: number, a: number, global: number): string[] {
  const x = RECITERS.find((y) => y.id === r) ?? RECITERS[0];
  return [`https://everyayah.com/data/${x.ea}/${pad(n)}${pad(a)}.mp3`, ...x.cdn.map((c) => `https://cdn.islamic.network/quran/audio/${c}/${global}.mp3`)];
}
