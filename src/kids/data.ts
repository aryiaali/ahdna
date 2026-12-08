// «أحباب الحسين»: بيانات عالم الأطفال (الشخصيات، المحطات، الحكايات والأسئلة)

export type Gender = "boy" | "girl";

export type Kid = { name: string; gender: Gender; stars: number; done: string[] };

export type Helper = {
  name: string;
  face: string; // صورة دائرية للوجه
  full: string; // صورة كاملة تطلع في العالم ثلاثي الأبعاد
  hello: string; // صورة الترحيب
  color: string;
};

// المساعد: علي للولد، فاطمة للبنت
// لما توصل صور فاطمة: حطها في public/kids/ (fatima-face.jpg, fatima-full.jpg, fatima-hello.jpg) وغيّر المسارات تحت
export const HELPERS: Record<Gender, Helper> = {
  boy: {
    name: "علي",
    face: "/kids/ali-face.jpg",
    full: "/kids/ali-full.jpg",
    hello: "/kids/ali-hello.jpg",
    color: "#1f8a4c",
  },
  girl: {
    name: "فاطمة",
    face: "/kids/fatima.svg",
    full: "/kids/fatima.svg",
    hello: "/kids/fatima.svg",
    color: "#d9467a",
  },
};

export type Story = { title: string; pages: string[] };
export type Question = { q: string; options: string[]; answer: number };

export type Station = {
  id: string;
  title: string;
  emoji: string;
  color: number; // لون الخيمة في العالم
  x: number;
  z: number;
  intro: (kid: string) => string; // كلام المساعد أول ما يوصل الطفل
  kind: "story" | "quiz" | "salam" | "tasbih";
  story?: Story;
  quiz?: Question[];
};

export const STATIONS: Station[] = [
  {
    id: "story-water",
    title: "حكاية الماء",
    emoji: "💧",
    color: 0x2ea3d8,
    x: -9,
    z: 4,
    kind: "story",
    intro: (k) => `يا ${k}، تعال أحكيلك حكاية عن كرم الإمام الحسين عليه السلام!`,
    story: {
      title: "الإمام الحسين يسقي العطشانين",
      pages: [
        "في طريق الإمام الحسين عليه السلام إلى كربلاء، وصل جيش كبير متعب وعطشان من حرّ الصحراء.",
        "الجيش جاء يمنع الإمام، لكن الإمام شاف العطش في وجوههم وما رضى يتركهم كذا.",
        "قال لأصحابه: اسقوا القوم وارووهم من الماء، ورشّفوا الخيل ترشيفاً.",
        "فشربوا كلهم، حتى الخيول شربت، والإمام بنفسه ساعد واحد منهم ما عرف يشرب.",
        "تعلّمنا من الإمام الحسين: نكون كرماء ورحماء مع كل الناس، حتى اللي يزعلونا. 🤍",
      ],
    },
  },
  {
    id: "story-wudu",
    title: "حكاية الوضوء",
    emoji: "🌊",
    color: 0x7b61ff,
    x: 9,
    z: 4,
    kind: "story",
    intro: (k) => `${k}! هنا حكاية حلوة عن الحسن والحسين وهم صغار مثلك!`,
    story: {
      title: "الحسنان يعلّمان الشيخ الوضوء",
      pages: [
        "كان الإمام الحسن والإمام الحسين عليهما السلام صغار، وشافوا شيخ كبير يتوضأ وضوء غلط.",
        "ما أرادوا يحرجونه قدام الناس، ففكروا بطريقة لطيفة وذكية.",
        "قالوا له: يا عم، نحن نتوضأ قدامك، وأنت احكم: وضوء منو أحسن؟",
        "توضأوا قدامه وضوء صحيح وجميل، فانتبه الشيخ وقال: كلكم أحسنتم، أنا اللي ما كنت أعرف!",
        "تعلّمنا: لما نعلّم غيرنا، نعلّمه بأدب ولطف بدون ما نزعله. 🌷",
      ],
    },
  },
  {
    id: "quiz",
    title: "سؤال وجواب",
    emoji: "❓",
    color: 0xf6a623,
    x: -6,
    z: -8,
    kind: "quiz",
    intro: (k) => `يا بطل يا ${k}، خلنا نشوف شكثر تعرف عن أهل البيت!`,
    quiz: [
      { q: "منو جدّ الإمام الحسين عليه السلام؟", options: ["النبي محمد ﷺ", "النبي موسى", "النبي عيسى"], answer: 0 },
      { q: "منو أبو الإمام الحسين؟", options: ["الإمام الحسن", "الإمام علي", "العباس"], answer: 1 },
      { q: "منو أم الإمام الحسين؟", options: ["زينب", "فاطمة الزهراء", "رقية"], answer: 1 },
      { q: "وين مرقد الإمام الحسين؟", options: ["مكة", "كربلاء", "المدينة"], answer: 1 },
      { q: "منو حامل راية الإمام الحسين؟", options: ["أبو الفضل العباس", "حبيب بن مظاهر", "علي الأكبر"], answer: 0 },
      { q: "علي الأكبر ابن منو؟", options: ["الإمام علي", "الإمام الحسين", "الإمام الحسن"], answer: 1 },
    ],
  },
  {
    id: "salam",
    title: "سلام على الحسين",
    emoji: "🕌",
    color: 0x1f8a4c,
    x: 0,
    z: -14,
    kind: "salam",
    intro: (k) => `وصلنا للحرم يا ${k}! خلنا نسلّم على الإمام الحسين سوا.`,
  },
  {
    id: "tasbih",
    title: "تسبيح الزهراء",
    emoji: "📿",
    color: 0xd9467a,
    x: 6,
    z: -8,
    kind: "tasbih",
    intro: (k) => `${k}، هذي مسبحة! نسبّح تسبيح الزهراء عليها السلام؟`,
  },
];

const KEY = "ahbab-kid";

export function loadKid(): Kid | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Kid) : null;
  } catch {
    return null;
  }
}

export function saveKid(kid: Kid | null) {
  try {
    if (kid) localStorage.setItem(KEY, JSON.stringify(kid));
    else localStorage.removeItem(KEY);
  } catch {}
}
