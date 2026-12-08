"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { HELPERS, PLACES, STATIONS, loadKid, saveKid, type Gender, type Kid, type PlaceId, type Station } from "./data";
import type { World } from "./worldScene";

const TIPS = [
  "اضغط على أي مكان بالأرض حتى تمشي 👆",
  "اسحب الشاشة يمين ويسار حتى تلف وتشوف كل شي 👀",
  "اجمع النجوم الذهبية ⭐ كل نجمة لك!",
  "روح للخيام الملونة، بكل خيمة شي حلو ينتظرك 🎪",
  "ادخل من باب الصحن وروح للسجادة الخضراء قدّام الحرم حتى تسلّم 🕌",
  "شفت الحمام الأبيض يطير حوالين القبة؟ 🕊️",
];

export default function KidsApp() {
  const [kid, setKid] = useState<Kid | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setKid(loadKid());
    setReady(true);
  }, []);

  const update = useCallback((k: Kid | null) => {
    setKid(k);
    saveKid(k);
  }, []);

  if (!ready) return <div className="fixed inset-0 bg-sky-200" />;
  return kid ? <WorldScreen kid={kid} update={update} /> : <Login onDone={update} />;
}

/* ───────────── شاشة الدخول ───────────── */

function Login({ onDone }: { onDone: (k: Kid) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [step, setStep] = useState<"name" | "who" | "hello">("name");
  const [name, setName] = useState("");
  const [gender, setGender] = useState<Gender>("boy");

  useEffect(() => {
    let stop: (() => void) | undefined;
    let dead = false;
    import("./loginScene").then(({ startLoginScene }) => {
      if (!dead && canvas.current) stop = startLoginScene(canvas.current);
    });
    return () => {
      dead = true;
      stop?.();
    };
  }, []);

  const helper = HELPERS[gender];
  const clean = name.trim();

  return (
    <div className="fixed inset-0 overflow-hidden select-none" dir="rtl">
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />

      <div className="pointer-events-none absolute inset-x-0 top-[max(16px,env(safe-area-inset-top))] text-center">
        <h1 className="kids-title text-5xl font-bold sm:text-6xl">أحباب الحسين</h1>
        <p className="mt-1 text-lg font-semibold text-white drop-shadow-[0_2px_4px_rgba(0,0,0,.35)]">عالم حلو نتعلّم فيه ونلعب 🌟</p>
      </div>

      <div className="absolute inset-x-0 bottom-0 flex justify-center p-4 pb-[max(16px,env(safe-area-inset-bottom))]">
        <div className="kids-pop w-full max-w-md rounded-[32px] border-4 border-white bg-white/90 p-5 shadow-2xl backdrop-blur">
          {step === "name" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (clean) setStep("who");
              }}
            >
              <img
                src="/kids/ali-fatima.jpg"
                alt="علي وفاطمة"
                className="kids-bob mx-auto -mt-20 mb-3 h-36 w-56 rounded-3xl border-4 border-white object-cover object-[50%_20%] shadow-xl"
              />
              <label className="block text-center text-2xl font-bold text-[#3b2a12]">هلا والله! شنو اسمك؟ 😊</label>
              <p className="mt-1 text-center text-base font-semibold text-[#7d6848]">علي وفاطمة ينتظرونك 💚</p>
              <input
                autoFocus
                value={name}
                maxLength={16}
                onChange={(e) => setName(e.target.value)}
                placeholder="اكتب اسمك هنا"
                className="mt-4 w-full rounded-2xl border-4 border-amber-300 bg-amber-50 px-4 py-3 text-center text-2xl font-bold text-[#3b2a12] outline-none focus:border-pink-400"
              />
              <BigButton disabled={!clean}>التالي ←</BigButton>
            </form>
          )}

          {step === "who" && (
            <div>
              <p className="text-center text-2xl font-bold text-[#3b2a12]">يا {clean}، أنت ولد لو بنت؟</p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {(["boy", "girl"] as const).map((g) => (
                  <button
                    key={g}
                    onClick={() => {
                      setGender(g);
                      setStep("hello");
                    }}
                    className={`group rounded-3xl border-4 p-3 transition active:scale-95 ${
                      g === "boy" ? "border-emerald-400 bg-emerald-50" : "border-pink-400 bg-pink-50"
                    }`}
                  >
                    <img
                      src={HELPERS[g].face}
                      alt=""
                      className="mx-auto aspect-square w-full rounded-full border-4 border-white object-cover shadow-lg transition group-hover:scale-105"
                    />
                    <span className="mt-2 block text-2xl font-bold" style={{ color: HELPERS[g].color }}>
                      {g === "boy" ? "ولد 👦" : "بنت 👧"}
                    </span>
                  </button>
                ))}
              </div>
              <button onClick={() => setStep("name")} className="mt-3 w-full text-center text-base font-semibold text-[#7d6848]">
                → رجوع
              </button>
            </div>
          )}

          {step === "hello" && (
            <div className="text-center">
              <img
                src={helper.hello}
                alt={helper.name}
                className="kids-bob mx-auto -mt-24 h-44 w-44 rounded-full border-[6px] object-cover shadow-xl"
                style={{ borderColor: helper.color }}
              />
              <div className="relative mt-3 rounded-3xl bg-amber-50 p-4 text-xl font-bold leading-loose text-[#3b2a12]">
                السلام عليكم يا {clean}! 👋
                <br />
                أنا <span style={{ color: helper.color }}>{helper.name}</span>، صديقك بعالم أحباب الحسين.
                <br />
                راح أكون وياك بكل مكان نروحه 💚
              </div>
              <BigButton
                onClick={() => onDone({ name: clean, gender, stars: 0, done: [] })}
                style={{ background: helper.color }}
              >
                يلا ندخل العالم! 🚀
              </BigButton>
              <button onClick={() => setStep("who")} className="mt-3 text-base font-semibold text-[#7d6848]">
                → رجوع
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function BigButton({
  children,
  disabled,
  onClick,
  style,
}: {
  children: React.ReactNode;
  disabled?: boolean;
  onClick?: () => void;
  style?: React.CSSProperties;
}) {
  return (
    <button
      type={onClick ? "button" : "submit"}
      disabled={disabled}
      onClick={onClick}
      style={style}
      className="mt-4 w-full rounded-full bg-gradient-to-l from-pink-500 to-orange-400 py-4 text-2xl font-bold text-white shadow-[0_6px_0_rgba(0,0,0,.18)] transition active:translate-y-1 active:shadow-none disabled:opacity-40"
    >
      {children}
    </button>
  );
}

/* ───────────── العالم ───────────── */

function WorldScreen({ kid, update }: { kid: Kid; update: (k: Kid | null) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const helper = HELPERS[kid.gender];
  const place: PlaceId = kid.place ?? "karbala";
  const other: PlaceId = place === "karbala" ? "najaf" : "karbala";
  const [say, setSay] = useState(`${PLACES[place].arrive(kid.name)} ${TIPS[0]}`);
  const [travel, setTravel] = useState<PlaceId | null>(null);
  const [open, setOpen] = useState<Station | null>(null);
  const [pop, setPop] = useState(0);
  const kidRef = useRef(kid);
  kidRef.current = kid;

  const addStars = useCallback(
    (n: number, doneId?: string) => {
      const k = kidRef.current;
      const done = doneId && !k.done.includes(doneId) ? [...k.done, doneId] : k.done;
      update({ ...k, stars: k.stars + n, done });
      setPop((p) => p + 1);
    },
    [update],
  );

  useEffect(() => {
    let dead = false;
    import("./worldScene").then(({ startWorld }) => {
      if (dead || !canvas.current) return;
      world.current = startWorld(canvas.current, {
        place,
        gender: kid.gender,
        name: kid.name,
        helperImg: helper.full,
        helperColor: helper.color,
        onStar: () => {
          addStars(1);
          setSay(["ممتاز! ⭐", "برافو عليك! 🌟", "نجمة جديدة! ✨", "عاشت إيدك! 💫"][Math.floor(Math.random() * 4)]);
        },
        onStation: (id) => {
          const st = STATIONS.find((s) => s.id === id)!;
          setSay(st.intro(kid.name));
          world.current?.setPaused(true);
          setTimeout(() => setOpen(st), 700);
        },
      });
    });
    return () => {
      dead = true;
      world.current?.dispose();
      world.current = null;
    };
    // نبني العالم مرة وحدة لكل طفل
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kid.gender, kid.name, place]);

  const go = (to: PlaceId) => {
    if (travel) return;
    setTravel(to);
    setTimeout(() => {
      update({ ...kidRef.current, place: to });
      setSay(PLACES[to].arrive(kidRef.current.name));
    }, 1400);
    setTimeout(() => setTravel(null), 2600);
  };

  // نصيحة جديدة كل شوي
  useEffect(() => {
    let i = 0;
    const id = setInterval(() => {
      if (open || travel) return;
      i = (i + 1) % TIPS.length;
      setSay(TIPS[i]);
    }, 12000);
    return () => clearInterval(id);
  }, [open, travel]);

  const close = (reward?: number) => {
    const st = open;
    setOpen(null);
    if (st) {
      if (reward) {
        const first = !kid.done.includes(st.id);
        addStars(first ? reward : 1, st.id);
        setSay(first ? `ما شاء الله يا ${kid.name}! أخذت ${reward} نجوم 🌟` : `أحسنت يا ${kid.name}! 🌟`);
      } else setSay(TIPS[2]);
      world.current?.stepBack(st.id);
    }
    world.current?.setPaused(false);
  };

  return (
    <div className="fixed inset-0 overflow-hidden select-none" dir="rtl">
      <canvas ref={canvas} className="absolute inset-0 h-full w-full touch-none" />

      {/* الشريط العلوي */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3 pt-[max(12px,env(safe-area-inset-top))]">
        <div className="pointer-events-auto flex items-center gap-2 rounded-full border-4 border-white bg-white/85 py-1 pe-4 ps-1 shadow-lg">
          <img src={helper.face} alt="" className="h-11 w-11 rounded-full object-cover" style={{ outline: `3px solid ${helper.color}` }} />
          <span className="leading-tight">
            <span className="block text-lg font-bold text-[#3b2a12]">{kid.name}</span>
            <span className="block text-xs font-bold text-[#7d6848]">📍 {PLACES[place].name}</span>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => go(other)}
            className="pointer-events-auto rounded-full border-4 border-white bg-gradient-to-l from-sky-500 to-indigo-500 px-3 py-1.5 text-base font-bold text-white shadow-lg active:scale-95"
          >
            🚐 {PLACES[other].name}
          </button>
          <div key={pop} className="kids-pop flex items-center gap-1 rounded-full border-4 border-white bg-amber-400 px-4 py-1.5 text-xl font-bold text-white shadow-lg">
            ⭐ {kid.stars.toLocaleString("ar")}
          </div>
          <button
            onClick={() => {
              if (confirm("تبي تطلع وتدخل باسم ثاني؟")) update(null);
            }}
            className="pointer-events-auto rounded-full border-4 border-white bg-white/85 px-3 py-1.5 text-lg shadow-lg"
            aria-label="تبديل اللاعب"
          >
            🚪
          </button>
        </div>
      </div>

      {/* المساعد يتكلم */}
      {!open && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end gap-2 p-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          <img
            src={helper.face}
            alt={helper.name}
            className="kids-bob h-20 w-20 shrink-0 rounded-full border-4 object-cover shadow-xl sm:h-24 sm:w-24"
            style={{ borderColor: helper.color }}
          />
          <div key={say} className="kids-pop relative mb-4 max-w-md rounded-3xl rounded-br-md border-4 border-white bg-white/95 px-4 py-3 text-lg font-bold leading-relaxed text-[#3b2a12] shadow-xl">
            <span className="block text-sm" style={{ color: helper.color }}>
              {helper.name}
            </span>
            {say}
          </div>
        </div>
      )}

      {travel && (
        <div className="kids-travel absolute inset-0 z-20 flex flex-col items-center justify-center bg-gradient-to-b from-sky-300 via-amber-100 to-amber-300">
          <div className="kids-drive text-8xl">🚐</div>
          <p className="mt-4 text-3xl font-bold text-[#3b2a12]">بالطريق إلى {PLACES[travel].name}…</p>
          <img src={helper.face} alt="" className="kids-bob mt-5 h-20 w-20 rounded-full border-4 object-cover shadow-xl" style={{ borderColor: helper.color }} />
        </div>
      )}

      {open && (
        <div className="absolute inset-0 flex items-end justify-center bg-black/30 p-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:items-center">
          <div className="kids-pop relative w-full max-w-lg rounded-[32px] border-4 border-white bg-[#fffaf0] p-5 shadow-2xl">
            <img
              src={helper.face}
              alt=""
              className="absolute -top-10 right-5 h-20 w-20 rounded-full border-4 object-cover shadow-lg"
              style={{ borderColor: helper.color }}
            />
            <button onClick={() => close()} className="absolute left-4 top-3 text-2xl text-[#7d6848]" aria-label="إغلاق">
              ✕
            </button>
            <h2 className="mt-6 text-center text-2xl font-bold" style={{ color: `#${open.color.toString(16).padStart(6, "0")}` }}>
              {open.emoji} {open.title}
            </h2>
            <div className="mt-3">
              {open.kind === "story" && open.story && <StoryView pages={open.story.pages} title={open.story.title} onDone={() => close(5)} />}
              {open.kind === "quiz" && open.quiz && <QuizView kid={kid.name} qs={open.quiz} onDone={(n) => close(n)} />}
              {open.kind === "salam" && <SalamView text={open.salam ?? ""} onDone={() => close(5)} />}
              {open.kind === "tasbih" && <TasbihView onDone={() => close(10)} />}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────────── المحطات ───────────── */

function StoryView({ title, pages, onDone }: { title: string; pages: string[]; onDone: () => void }) {
  const [i, setI] = useState(0);
  const last = i === pages.length - 1;
  return (
    <div>
      <p className="text-center text-lg font-semibold text-[#7d6848]">{title}</p>
      <p key={i} className="kids-pop mt-3 min-h-32 rounded-3xl bg-white p-4 text-xl font-semibold leading-loose text-[#3b2a12] shadow-inner">
        {pages[i]}
      </p>
      <div className="mt-3 flex justify-center gap-1.5">
        {pages.map((_, j) => (
          <span key={j} className={`h-2.5 rounded-full transition-all ${j === i ? "w-6 bg-amber-400" : "w-2.5 bg-amber-200"}`} />
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        {i > 0 && (
          <button onClick={() => setI(i - 1)} className="rounded-full bg-amber-100 px-5 py-3 text-xl font-bold text-[#7d6848]">
            →
          </button>
        )}
        <button
          onClick={() => (last ? onDone() : setI(i + 1))}
          className="flex-1 rounded-full bg-gradient-to-l from-sky-500 to-indigo-500 py-3 text-xl font-bold text-white shadow-[0_5px_0_rgba(0,0,0,.18)] active:translate-y-1 active:shadow-none"
        >
          {last ? "خلصت الحكاية! ⭐" : "التالي ←"}
        </button>
      </div>
    </div>
  );
}

function QuizView({ kid, qs, onDone }: { kid: string; qs: { q: string; options: string[]; answer: number }[]; onDone: (stars: number) => void }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [end, setEnd] = useState(false);
  const q = qs[i];

  if (end)
    return (
      <div className="text-center">
        <p className="text-6xl">{score === qs.length ? "🏆" : "🌟"}</p>
        <p className="mt-2 text-2xl font-bold text-[#3b2a12]">
          {score === qs.length ? `بطل يا ${kid}! كلها صح` : `جاوبت ${score} من ${qs.length}، أحسنت!`}
        </p>
        <button
          onClick={() => onDone(Math.max(1, score))}
          className="mt-4 w-full rounded-full bg-gradient-to-l from-amber-500 to-orange-500 py-3 text-xl font-bold text-white shadow-[0_5px_0_rgba(0,0,0,.18)]"
        >
          خذ نجومك ⭐ {score}
        </button>
      </div>
    );

  return (
    <div>
      <p className="text-center text-sm font-semibold text-[#7d6848]">
        سؤال {i + 1} من {qs.length}
      </p>
      <p key={i} className="kids-pop mt-2 text-center text-2xl font-bold leading-relaxed text-[#3b2a12]">
        {q.q}
      </p>
      <div className="mt-4 grid gap-2">
        {q.options.map((o, j) => {
          const state =
            picked !== null && j === q.answer
              ? "border-emerald-500 bg-emerald-400 text-white"
              : picked === j
                ? "border-rose-400 bg-rose-300 text-white"
                : `border-amber-200 bg-white text-[#3b2a12] ${picked !== null ? "opacity-60" : ""}`;
          return (
            <button
              key={j}
              disabled={picked !== null}
              onClick={() => {
                setPicked(j);
                if (j === q.answer) setScore((s) => s + 1);
              }}
              className={`rounded-2xl border-4 py-3 text-xl font-bold transition active:scale-95 ${state}`}
            >
              {o} {picked !== null && j === q.answer ? "✓" : ""}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <button
          onClick={() => {
            if (i === qs.length - 1) setEnd(true);
            else {
              setI(i + 1);
              setPicked(null);
            }
          }}
          className="kids-pop mt-3 w-full rounded-full bg-gradient-to-l from-sky-500 to-indigo-500 py-3 text-xl font-bold text-white"
        >
          {picked === q.answer ? "صح! 🎉 التالي ←" : "ما عليه، التالي ←"}
        </button>
      )}
    </div>
  );
}

function SalamView({ text, onDone }: { text: string; onDone: () => void }) {
  const [n, setN] = useState(0);
  const need = 3;
  return (
    <div className="text-center">
      <p className="text-lg font-semibold text-[#7d6848]">نضع يدنا على قلبنا ونقول ٣ مرات:</p>
      <button
        onClick={() => (n + 1 >= need ? onDone() : setN(n + 1))}
        className="mt-3 w-full rounded-3xl border-4 border-emerald-300 bg-gradient-to-b from-emerald-500 to-emerald-700 px-4 py-6 font-[family-name:var(--font-amiri)] text-3xl leading-relaxed text-white shadow-[0_6px_0_rgba(0,0,0,.2)] active:translate-y-1 active:shadow-none"
      >
        {text} 🤍
      </button>
      <div className="mt-4 flex justify-center gap-3 text-4xl">
        {Array.from({ length: need }, (_, i) => (
          <span key={i} className={i < n ? "kids-pop" : "opacity-25 grayscale"}>
            💚
          </span>
        ))}
      </div>
    </div>
  );
}

const TASBIH = [
  { text: "اللهُ أكبر", count: 34, color: "from-amber-400 to-orange-500" },
  { text: "الحمدُ لله", count: 33, color: "from-emerald-400 to-teal-500" },
  { text: "سُبحانَ الله", count: 33, color: "from-sky-400 to-indigo-500" },
];

function TasbihView({ onDone }: { onDone: () => void }) {
  const [part, setPart] = useState(0);
  const [n, setN] = useState(0);
  const cur = TASBIH[part];
  const tap = () => {
    if (navigator.vibrate) navigator.vibrate(15);
    if (n + 1 < cur.count) return setN(n + 1);
    if (part < TASBIH.length - 1) {
      setPart(part + 1);
      setN(0);
    } else onDone();
  };
  return (
    <div className="text-center">
      <p className="text-lg font-semibold text-[#7d6848]">اضغط على الخرزة الكبيرة مع كل تسبيحة</p>
      <div className="mt-2 flex justify-center gap-2">
        {TASBIH.map((t, i) => (
          <span key={i} className={`rounded-full px-3 py-1 text-sm font-bold ${i === part ? "bg-amber-400 text-white" : i < part ? "bg-emerald-200 text-emerald-800" : "bg-amber-100 text-[#7d6848]"}`}>
            {t.text} {i < part ? "✓" : ""}
          </span>
        ))}
      </div>
      <button
        onClick={tap}
        className={`mx-auto mt-4 flex h-44 w-44 flex-col items-center justify-center rounded-full bg-gradient-to-br ${cur.color} font-[family-name:var(--font-amiri)] text-white shadow-[inset_0_-10px_20px_rgba(0,0,0,.2),0_8px_0_rgba(0,0,0,.15)] transition active:scale-90`}
      >
        <span className="text-3xl">{cur.text}</span>
        <span key={n} className="kids-pop mt-1 font-sans text-4xl font-bold">
          {n.toLocaleString("ar")} / {cur.count.toLocaleString("ar")}
        </span>
      </button>
      <div className="mx-auto mt-4 h-3 max-w-xs overflow-hidden rounded-full bg-amber-100">
        <div className="h-full rounded-full bg-amber-400 transition-all" style={{ width: `${(n / cur.count) * 100}%` }} />
      </div>
    </div>
  );
}
