// كل التواريخ "يوم محلي" بصيغة YYYY-MM-DD حسب جهاز المستخدم، مو UTC.

const pad = (n: number) => String(n).padStart(2, "0");

export const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const fromKey = (k: string) => {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const todayKey = () => toKey(new Date());

export const addDays = (k: string, n: number) => {
  const d = fromKey(k);
  d.setDate(d.getDate() + n);
  return toKey(d);
};

export const diffDays = (a: string, b: string) =>
  Math.round((fromKey(a).getTime() - fromKey(b).getTime()) / 86_400_000);

/** أسبوع التوسل: يبدأ يوم الثلاثاء (ليلة الأربعاء) لين الاثنين اللي بعده */
export const tawassulWeek = (k: string) => {
  const start = addDays(k, -((fromKey(k).getDay() - 2 + 7) % 7));
  return { start, next: addDays(start, 7) };
};

export const fmtNum = (n: number) => n.toLocaleString("ar-SA");

export const fmtDay = (k: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) =>
  fromKey(k).toLocaleDateString("ar-SA-u-ca-gregory", opts);

/** التاريخ الهجري (أم القرى + تعديل رؤية الهلال) */
export const fmtHijri = (k: string, offset = 0) =>
  fromKey(addDays(k, offset)).toLocaleDateString("ar-SA-u-ca-islamic-umalqura", { day: "numeric", month: "long", year: "numeric" });
