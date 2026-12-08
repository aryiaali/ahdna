// «أحباب الحسين»: بيانات عالم الأطفال (الشخصيات، المحطات، الحكايات والأسئلة)

export type Gender = "boy" | "girl";

export type Kid = { name: string; gender: Gender; stars: number; done: string[]; place?: "karbala" | "najaf" };

export type Helper = {
  name: string;
  face: string; // صورة دائرية للوجه
  full: string; // صورة كاملة تطلع في العالم ثلاثي الأبعاد
  hello: string; // صورة الترحيب
  color: string;
};

// المساعد: علي للولد، فاطمة للبنت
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
    face: "/kids/fatima-face.jpg",
    full: "/kids/fatima-full.jpg",
    hello: "/kids/fatima-hello.jpg",
    color: "#d9467a",
  },
};

export type PlaceId = "karbala" | "najaf";

export const PLACES: Record<PlaceId, { name: string; emoji: string; arrive: (k: string) => string; spawn: [number, number] }> = {
  karbala: {
    name: "كربلاء",
    emoji: "🕌",
    spawn: [0, 4],
    arrive: (k) => `وصلنا كربلاء يا ${k}! 🤍 هذا حرم الإمام الحسين، وقباله حرم أبو الفضل العباس، واللي بينهم اسمه «بين الحرمين».`,
  },
  najaf: {
    name: "النجف",
    emoji: "🕌",
    spawn: [0, 20],
    arrive: (k) => `وصلنا النجف الأشرف يا ${k}! 💚 هذا حرم أمير المؤمنين الإمام علي، شوف برج الساعة فوق الباب!`,
  },
};

export type Story = { title: string; pages: string[] };
export type Question = { q: string; options: string[]; answer: number };

export type Station = {
  id: string;
  place: PlaceId;
  title: string;
  emoji: string;
  color: number; // لون الخيمة في العالم
  x: number;
  z: number;
  intro: (kid: string) => string; // كلام المساعد أول ما يوصل الطفل
  kind: "story" | "quiz" | "salam" | "tasbih";
  salam?: string;
  story?: Story;
  quiz?: Question[];
};

export const STATIONS: Station[] = [
  /* ───── كربلاء ───── */
  {
    id: "salam-hussain",
    place: "karbala",
    title: "سلام على الحسين",
    emoji: "🤍",
    color: 0xb3122e,
    x: 0,
    z: -26,
    kind: "salam",
    salam: "السَّلامُ عَلَيْكَ يا أبا عَبْدِ الله",
    intro: (k) => `وصلنا باب حرم الإمام الحسين يا ${k}! خلنا نسلّم عليه سوا.`,
  },
  {
    id: "salam-abbas",
    place: "karbala",
    title: "سلام على العباس",
    emoji: "💚",
    color: 0x1f8a4c,
    x: 0,
    z: 27,
    kind: "salam",
    salam: "السَّلامُ عَلَيْكَ يا أبا الفَضْلِ العبّاس",
    intro: (k) => `هذا حرم قمر بني هاشم أبو الفضل العباس يا ${k}! نسلّم عليه؟`,
  },
  {
    id: "story-water",
    place: "karbala",
    title: "حكاية الماء",
    emoji: "💧",
    color: 0x2ea3d8,
    x: -9,
    z: -8,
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
    id: "story-abbas",
    place: "karbala",
    title: "قمر بني هاشم",
    emoji: "🌙",
    color: 0x0f9d58,
    x: 9,
    z: 9,
    kind: "story",
    intro: (k) => `${k}، تعرف ليش نسمّي العباس «قمر بني هاشم»؟ تعال أحكيلك!`,
    story: {
      title: "أبو الفضل العباس الوفي",
      pages: [
        "أبو الفضل العباس عليه السلام أخو الإمام الحسين، وكان قوي وشجاع ووجهه حلو ومنوّر، فسمّوه «قمر بني هاشم» 🌙",
        "وكان يحب أخوه الحسين كثير كثير، ويناديه بأدب: يا سيدي.",
        "بكربلاء، الأطفال كانوا عطشانين، فأخذ العباس القربة وراح للنهر حتى يجيب لهم ماي.",
        "لما وصل للماي وهو عطشان، أخذ غرفة بيده… بس تذكّر عطش الحسين والأطفال، فرماها وما شرب!",
        "ملأ القربة وحملها للأطفال بكل حبّه، فصار اسمه «ساقي عطاشى كربلاء» 💧",
        "تعلّمنا من العباس: الوفاء، وإننا نفكّر بغيرنا قبل أنفسنا. 💚",
      ],
    },
  },
  {
    id: "quiz-hussain",
    place: "karbala",
    title: "سؤال وجواب",
    emoji: "❓",
    color: 0xf6a623,
    x: -9,
    z: 11,
    kind: "quiz",
    intro: (k) => `يا بطل يا ${k}، خلنا نشوف شكثر تعرف عن الإمام الحسين!`,
    quiz: [
      { q: "منو جدّ الإمام الحسين عليه السلام؟", options: ["النبي محمد ﷺ", "النبي موسى", "النبي عيسى"], answer: 0 },
      { q: "منو أبو الإمام الحسين؟", options: ["الإمام الحسن", "الإمام علي", "العباس"], answer: 1 },
      { q: "منو أم الإمام الحسين؟", options: ["زينب", "فاطمة الزهراء", "رقية"], answer: 1 },
      { q: "وين مرقد الإمام الحسين؟", options: ["مكة", "المدينة", "كربلاء"], answer: 2 },
      { q: "منو حامل راية الإمام الحسين؟", options: ["أبو الفضل العباس", "حبيب بن مظاهر", "علي الأكبر"], answer: 0 },
      { q: "شنو اسم المكان اللي بين حرم الحسين وحرم العباس؟", options: ["الصحن", "بين الحرمين", "السوق"], answer: 1 },
    ],
  },

  /* ───── النجف ───── */
  {
    id: "salam-ali",
    place: "najaf",
    title: "سلام على أمير المؤمنين",
    emoji: "💚",
    color: 0x1f8a4c,
    x: 0,
    z: -12,
    kind: "salam",
    salam: "السَّلامُ عَلَيْكَ يا أميرَ المُؤْمِنين",
    intro: (k) => `وصلنا باب حرم الإمام علي يا ${k}! نسلّم على أمير المؤمنين سوا.`,
  },
  {
    id: "story-orphans",
    place: "najaf",
    title: "حكاية الأيتام",
    emoji: "🍞",
    color: 0xff8a3d,
    x: -10,
    z: 5,
    kind: "story",
    intro: (k) => `يا ${k}، تعال أحكيلك شلون كان الإمام علي يفرّح الأطفال!`,
    story: {
      title: "الإمام علي وأطفال الأيتام",
      pages: [
        "كان الإمام علي عليه السلام يطلع بالليل وهو شايل أكل على ظهره، ويوديه لبيوت الفقراء والأيتام.",
        "وما كان يخلّي أحد يعرف، حتى ما يستحون منه.",
        "مرة دخل على أطفال أيتام جوعانين وزعلانين، فطبخ لهم بنفسه وأكّلهم بإيده.",
        "وبعدين صار يلعب وياهم ويضحّكهم، لين نسوا زعلهم وضحكوا 😊",
        "تعلّمنا من الإمام علي: نساعد اللي يحتاج، ونفرّح قلوب الأطفال اللي حوالينا. 💚",
      ],
    },
  },
  {
    id: "story-wudu",
    place: "najaf",
    title: "حكاية الوضوء",
    emoji: "🌊",
    color: 0x7b61ff,
    x: 10,
    z: 5,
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
    id: "quiz-ali",
    place: "najaf",
    title: "سؤال وجواب",
    emoji: "❓",
    color: 0xf6a623,
    x: -9,
    z: 16,
    kind: "quiz",
    intro: (k) => `يا ${k}، شكثر تعرف عن الإمام علي؟ يلا نشوف!`,
    quiz: [
      { q: "وين انولد الإمام علي عليه السلام؟", options: ["بالمدينة", "داخل الكعبة", "بالكوفة"], answer: 1 },
      { q: "شنو لقب الإمام علي؟", options: ["أمير المؤمنين", "سيد الشهداء", "باب الحوائج"], answer: 0 },
      { q: "منو زوجة الإمام علي؟", options: ["زينب", "أم البنين", "فاطمة الزهراء"], answer: 2 },
      { q: "وين مرقد الإمام علي؟", options: ["النجف", "كربلاء", "سامراء"], answer: 0 },
      { q: "شنو اسم سيف الإمام علي؟", options: ["البتّار", "ذو الفقار", "الصمصام"], answer: 1 },
      { q: "الإمام علي ابن عمّ منو؟", options: ["النبي محمد ﷺ", "النبي إبراهيم", "النبي نوح"], answer: 0 },
    ],
  },
  {
    id: "tasbih",
    place: "najaf",
    title: "تسبيح الزهراء",
    emoji: "📿",
    color: 0xd9467a,
    x: 9,
    z: 16,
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
