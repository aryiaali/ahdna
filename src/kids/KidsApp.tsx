"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { GUIDES, PLACES, STATIONS, guideOf, heroKind, loadKid, saveKid, type Gender, type GuideId, type HeroId, type Kid, type PlaceId, type Station } from "./data";
import type { CharKind } from "./characters";
import { COVERS, EYE_COLORS, HAIR_COLORS, HAIR_STYLES, LOOK0, MODEST_HEARTS, OUTFITS, SKINS, type Look } from "./looks";
import type { World } from "./worldScene";
import { FullMap, MiniMap } from "./CityMap";

const TIPS = [
  "حرّك العصا حتى تمشي، أو اضغط على أي مكان بالأرض",
  "اسحب الشاشة يمين ويسار حتى تلف وتشوف كل شي",
  "اجمع النجوم الذهبية، كل نجمة لك!",
  "اضغط زر اليد وأنا أوصلك لأقرب مكان، والأبواب المضيئة تدلّك على الأماكن الباقية",
  "اضغط على «مهمتك الحالية» فوق وأنا أمشي وياك لها",
  "شفت الحمام الأبيض يطير حوالين القبة؟",
];

const hex = (n: number) => `#${n.toString(16).padStart(6, "0")}`;

/* ───────────── أيقونات ───────────── */

type IconName = "star" | "bus" | "map" | "exit" | "close" | "back" | "next" | "check" | "book" | "quiz" | "heart" | "beads" | "pin" | "sparkle";

function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      {name === "star" && <path fill="currentColor" d="M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />}
      {name === "sparkle" && <path fill="currentColor" d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z" />}
      {name === "bus" && (
        <g {...p}>
          <rect x="3" y="5" width="18" height="12" rx="3" />
          <path d="M3 11h18M8 5v6M16 5v6" />
          <circle cx="7.5" cy="18.5" r="1.6" />
          <circle cx="16.5" cy="18.5" r="1.6" />
        </g>
      )}
      {name === "map" && (
        <g {...p}>
          <path d="M9 4L3 6.5v13L9 17l6 2.5 6-2.5v-13L15 6.5z" />
          <path d="M9 4v13M15 6.5v13" />
        </g>
      )}
      {name === "exit" && (
        <g {...p}>
          <path d="M14 4h4a2 2 0 012 2v12a2 2 0 01-2 2h-4" />
          <path d="M10 16l-4-4 4-4M6 12h10" />
        </g>
      )}
      {name === "close" && <path {...p} d="M6 6l12 12M18 6L6 18" />}
      {name === "back" && <path {...p} d="M9 6l6 6-6 6" />}
      {name === "next" && <path {...p} d="M15 6l-6 6 6 6" />}
      {name === "check" && <path {...p} strokeWidth={3} d="M5 12.5l4.5 4.5L19 7.5" />}
      {name === "book" && (
        <g {...p}>
          <path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z" />
          <path d="M12 6.5v13" />
        </g>
      )}
      {name === "quiz" && (
        <g {...p}>
          <circle cx="12" cy="12" r="9" />
          <path d="M9.5 9.5a2.5 2.5 0 015 .3c0 1.7-2.5 2-2.5 3.7M12 16.5v.2" />
        </g>
      )}
      {name === "heart" && <path fill="currentColor" d="M12 20.5s-8-4.6-8-10.4A4.4 4.4 0 0112 7.6a4.4 4.4 0 018 2.5c0 5.8-8 10.4-8 10.4z" />}
      {name === "beads" && (
        <g {...p}>
          <circle cx="12" cy="9" r="6" strokeDasharray="0.1 3.1" strokeWidth={3} />
          <path d="M12 15v3M10.5 21h3l-1.5-3z" />
        </g>
      )}
      {name === "pin" && (
        <g {...p}>
          <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0113 0c0 5.4-6.5 11-6.5 11z" />
          <circle cx="12" cy="10" r="2.3" />
        </g>
      )}
    </svg>
  );
}

const KIND_ICON: Record<Station["kind"], IconName> = { story: "book", quiz: "quiz", salam: "heart", tasbih: "beads" };
const KIND_NAME: Record<Station["kind"], string> = { story: "حكاية", quiz: "أسئلة", salam: "زيارة وسلام", tasbih: "تسبيح" };

const MISSION_VERB: Record<Station["kind"], string> = { salam: "زور", story: "اسمع", quiz: "حلّ", tasbih: "سبّح عند" };
const PLACE_SUB: Record<PlaceId, string> = {
  hub: "المكتبة والمدرسة وبيت العائلة والحديقة",
  karbala: "حرم الحسين والعباس وبين الحرمين",
  najaf: "حرم أمير المؤمنين وبرج الساعة",
};
const SIGNS = [
  { id: "tasks" as const, name: "المهام اليومية", icon: "📜" },
  { id: "rewards" as const, name: "المكافآت", icon: "🎁" },
  { id: "settings" as const, name: "الإعدادات", icon: "⚙️" },
];

// عصا التحكم: تسحب الإصبع داخل الدائرة
function Joystick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const base = useRef<HTMLDivElement>(null);
  const [k, setK] = useState({ x: 0, y: 0 });
  const id = useRef<number | null>(null);
  const R = 44;
  const move = (e: React.PointerEvent) => {
    const r = base.current!.getBoundingClientRect();
    let x = e.clientX - (r.left + r.width / 2);
    let y = e.clientY - (r.top + r.height / 2);
    const l = Math.hypot(x, y);
    if (l > R) {
      x = (x / l) * R;
      y = (y / l) * R;
    }
    setK({ x, y });
    onMove(x / R, y / R);
  };
  const end = () => {
    id.current = null;
    setK({ x: 0, y: 0 });
    onMove(0, 0);
  };
  return (
    <div
      ref={base}
      onPointerDown={(e) => {
        id.current = e.pointerId;
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={(e) => id.current === e.pointerId && move(e)}
      onPointerUp={end}
      onPointerCancel={end}
      className="absolute bottom-[max(18px,env(safe-area-inset-bottom))] left-4 grid h-32 w-32 touch-none place-items-center rounded-full bg-white/25 ring-4 ring-white/60 backdrop-blur-sm sm:left-8"
      aria-label="عصا التحكم"
    >
      <div
        className="pointer-events-none h-14 w-14 rounded-full bg-[linear-gradient(180deg,#ffffff,#d9d2c4)] shadow-[0_6px_14px_-4px_rgba(0,0,0,.5)] ring-2 ring-white"
        style={{ transform: `translate(${k.x}px, ${k.y}px)` }}
      />
    </div>
  );
}

function DomeMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <linearGradient id="dg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe08a" />
          <stop offset="1" stopColor="#c98a12" />
        </linearGradient>
      </defs>
      <path d="M32 4v6" stroke="url(#dg)" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M32 10c-10 6-16 13-16 22h32c0-9-6-16-16-22z" fill="url(#dg)" />
      <rect x="14" y="32" width="36" height="6" rx="1.5" fill="#1f5fae" />
      <rect x="12" y="38" width="40" height="20" rx="2" fill="url(#dg)" />
      <path d="M26 58V48a6 6 0 0112 0v10" fill="#7a4b0c" />
      <rect x="4" y="22" width="5" height="36" rx="2" fill="url(#dg)" />
      <rect x="55" y="22" width="5" height="36" rx="2" fill="url(#dg)" />
    </svg>
  );
}

const panel = "bg-[#fffaf1]/90 backdrop-blur-xl ring-1 ring-[#3b2a12]/10 shadow-[0_24px_60px_-20px_rgba(60,35,5,.45)]";

/* ───────────── التطبيق ───────────── */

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

  if (!ready) return <Splash text="" />;
  return kid ? <WorldScreen kid={kid} update={update} /> : <Login onDone={update} />;
}

function Splash({ text, fading }: { text: string; fading?: boolean }) {
  return (
    <div
      className={`fixed inset-0 z-30 flex flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_40%,#fff4dc,#f3d9a8_60%,#e6b86c)] transition-opacity duration-700 ${fading ? "pointer-events-none opacity-0" : ""}`}
      dir="rtl"
    >
      <DomeMark className="kids-float h-24 w-24 drop-shadow-[0_10px_20px_rgba(150,90,0,.35)]" />
      <h1 className="kids-brand mt-4 text-5xl">أحباب الحسين</h1>
      {text && <p className="mt-3 text-lg font-semibold text-[#7a5a2a]">{text}</p>}
      <div className="mt-6 h-1.5 w-40 overflow-hidden rounded-full bg-[#7a5a2a]/15">
        <div className="kids-loading h-full w-1/3 rounded-full bg-[#c98a12]" />
      </div>
    </div>
  );
}

/* ───────────── الدخول: اختر بطلك ومرشدك ───────────── */

// صورة الشخصية مرسومة من نفس الشخصية الثلاثية الأبعاد
function usePortrait(kind: CharKind, look?: Look, mode: "face" | "body" = "face") {
  const [url, setUrl] = useState<string | null>(null);
  const key = JSON.stringify({ ...LOOK0, ...look });
  useEffect(() => {
    let dead = false;
    Promise.all([import("./portrait"), document.fonts?.ready]).then(([{ portrait }]) => {
      if (!dead) setUrl(portrait(kind, JSON.parse(key), mode));
    });
    return () => {
      dead = true;
    };
  }, [kind, key, mode]);
  return url;
}

function Face({ kind, look, className = "h-12 w-12", bg = "#fff6dc" }: { kind: CharKind; look?: Look; className?: string; bg?: string }) {
  const url = usePortrait(kind, look);
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-full ring-[3px] ring-white ${className}`} style={{ background: `radial-gradient(circle at 50% 35%, #ffffff, ${bg})` }}>
      {url && <img src={url} alt="" className="absolute inset-0 h-full w-full object-cover" />}
    </span>
  );
}

function Body({ kind, look, className }: { kind: CharKind; look?: Look; className?: string }) {
  const url = usePortrait(kind, look, "body");
  return url ? <img src={url} alt="" className={className} /> : <span className={`block ${className}`} />;
}

const wood = "bg-[linear-gradient(180deg,#b07a42,#7c4f22)] ring-2 ring-[#e6b866] shadow-[0_8px_18px_-8px_rgba(60,30,0,.8),inset_0_1px_0_rgba(255,255,255,.3)]";

function Tab({ children }: { children: React.ReactNode }) {
  return <span className={`relative z-10 mx-auto -mb-4 block w-fit rounded-xl px-5 py-1.5 text-center text-[15px] font-black text-[#fff6dc] sm:text-[17px] ${wood}`}>{children}</span>;
}

const parchment = "rounded-[30px] bg-[linear-gradient(180deg,#fdf6e3,#f3e4c2)] ring-[6px] ring-[#8a5a2b] shadow-[0_30px_70px_-20px_rgba(40,20,0,.7),inset_0_0_0_3px_#e6b866]";

function Ribbon({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="h-px flex-1 bg-gradient-to-l from-[#b08a4a] to-transparent" />
      <span className={`rounded-xl px-4 py-1 text-[14px] font-black text-[#fff6dc] sm:text-[16px] ${wood}`}>{children}</span>
      <span className="h-px flex-1 bg-gradient-to-r from-[#b08a4a] to-transparent" />
    </div>
  );
}

const GREEN_BTN = "rounded-full bg-[linear-gradient(180deg,#6ad86f,#23963d)] font-black text-white shadow-[inset_0_2px_0_rgba(255,255,255,.4),0_8px_18px_-8px_rgba(10,80,30,.9)] ring-[3px] ring-[#e6b866] transition hover:brightness-105 active:scale-[.97] disabled:opacity-50";

function Login({ onDone }: { onDone: (k: Kid) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [step, setStep] = useState<"hero" | "design">("hero");
  const [name, setName] = useState("");
  const [hero, setHero] = useState<HeroId>("fatima");
  const [helper, setHelper] = useState<GuideId>("hoopoe");
  const [gender, setGender] = useState<Gender>("boy");
  const [look, setLook] = useState<Required<Look>>({ ...LOOK0 });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let dead = false;
    import("./loginScene").then(({ startLoginScene }) => {
      if (dead || !canvas.current) return;
      stop = startLoginScene(canvas.current);
      requestAnimationFrame(() => setLoaded(true));
    });
    return () => {
      dead = true;
      stop?.();
    };
  }, []);

  const clean = name.trim();
  // لو لعب بشخصيته، علي وفاطمة يصيرون مرشدين هم بعد
  const helpers: GuideId[] = hero === "custom" ? ["ali", "fatima", "grandpa", "maryam", "hoopoe"] : ["grandpa", "maryam", "hoopoe"];
  const pickHero = (h: HeroId) => {
    setHero(h);
    if (h !== "custom" && (helper === "ali" || helper === "fatima")) setHelper("hoopoe");
  };
  const finish = () =>
    onDone({
      name: clean,
      gender: hero === "ali" ? "boy" : hero === "fatima" ? "girl" : gender,
      stars: 0,
      done: [],
      place: "hub",
      hero,
      guide: helper,
      look: hero === "custom" ? look : undefined,
      hearts: hero !== "custom" || look.cover === 0 ? MODEST_HEARTS : 0,
    });
  const set = (k: keyof Look, v: number) => setLook((l) => ({ ...l, [k]: v }));

  return (
    <div className="fixed inset-0 select-none overflow-hidden" dir="rtl">
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
      <div className="pointer-events-none absolute inset-0 bg-[#3b2510]/35" />
      <Splash text="" fading={loaded} />

      <div className="absolute inset-0 overflow-y-auto px-2 pb-[max(12px,env(safe-area-inset-bottom))] pt-[max(10px,env(safe-area-inset-top))] sm:px-6">
        <div className="mx-auto flex min-h-full max-w-6xl flex-col items-center justify-center py-2">
          {step === "hero" ? (
            /* ───── اختر بطل قصتك ───── */
            <div className={`kids-rise relative w-full p-3 pt-0 sm:p-6 sm:pt-0 ${parchment}`}>
              <h1 className={`mx-auto -mt-5 mb-1 w-fit rounded-2xl px-5 py-2 text-center text-xl font-black text-[#fff3c4] [text-shadow:0_2px_0_#5a3612] sm:-mt-7 sm:px-10 sm:text-4xl ${wood}`}>◆ اختر بطل قصتك: علي وفاطمة ◆</h1>
              <p className="mb-3 text-center text-[15px] font-black text-[#5a3612] sm:text-xl">وشخصيات المساعدة الطيبة!</p>

              <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
                {/* الشخصية الأساسية */}
                <section>
                  <Ribbon>اختر شخصيتك الأساسية</Ribbon>
                  <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-3">
                    {(["ali", "fatima", "custom"] as const).map((h) => {
                      const on = hero === h;
                      const bg = h === "ali" ? "linear-gradient(180deg,#bfe6ff,#d7f0c4)" : h === "fatima" ? "linear-gradient(180deg,#ffd1dc,#f6a6bd)" : "linear-gradient(180deg,#fff1c9,#f3d9a0)";
                      return (
                        <div key={h} className={`relative flex flex-col rounded-[22px] bg-[#fffaf0] p-1.5 pb-2 text-center transition ${on ? "ring-[5px] ring-[#6ad86f] shadow-[0_0_26px_rgba(106,216,111,.6)]" : "ring-4 ring-[#e6b866]"}`}>
                          {on && <span className="absolute -left-1 -top-1 z-10 grid h-8 w-8 place-items-center rounded-lg bg-[#23963d] text-[#ffd35c] ring-2 ring-white"><Icon name="star" className="h-5 w-5" /></span>}
                          <button onClick={() => pickHero(h)} className="relative h-32 overflow-hidden rounded-2xl sm:h-44" style={{ background: bg }}>
                            <Body kind={h === "custom" ? gender : h} look={h === "custom" ? look : undefined} className="absolute bottom-0 left-1/2 h-[115%] max-w-none -translate-x-1/2" />
                            {h === "custom" && <span className="absolute bottom-1 right-1 rounded-full bg-white/90 px-2 text-[11px] font-black text-[#8a5a2b]">✏️ صمّم</span>}
                          </button>
                          <span className="mt-1 block text-[16px] font-black text-[#2b2114] sm:text-xl">{h === "ali" ? "علي" : h === "fatima" ? "فاطمة" : "شخصيتي"}</span>
                          <span className="block flex-1 px-1 text-[11px] font-semibold leading-5 text-[#6b5536] sm:text-[13px]">
                            {h === "ali" ? "شجاع، يحب مساعدة الآخرين، يبادر بالسلام" : h === "fatima" ? "ذكية، لطيفة، تنشر السلام والابتسامة" : "صمّم شكلك ولباسك بنفسك"}
                          </span>
                          <button onClick={() => pickHero(h)} className={`mx-auto mt-1.5 px-5 py-1 text-[14px] sm:text-[16px] ${GREEN_BTN}`}>
                            {on ? "✓ اخترت" : "اختر"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* المرشدون */}
                <section className="lg:border-r-2 lg:border-dashed lg:border-[#d9c08a] lg:pr-4">
                  <Ribbon>شخصيات المساعدة (المرشدون)</Ribbon>
                  <div className="mt-3 flex flex-wrap justify-center gap-2 sm:gap-3">
                    {helpers.map((id) => {
                      const h = GUIDES[id];
                      const on = helper === id;
                      return (
                        <button
                          key={id}
                          onClick={() => setHelper(id)}
                          className={`flex w-[30%] min-w-[96px] flex-col items-center rounded-[22px] bg-[#fffaf0] p-2 text-center transition sm:w-[31%] ${helpers.length > 3 ? "lg:w-[30%]" : ""} ${on ? "ring-[5px] ring-[#6ad86f] shadow-[0_0_22px_rgba(106,216,111,.55)]" : "ring-2 ring-[#e6b866] hover:-translate-y-0.5"}`}
                        >
                          <span className="relative block h-20 w-20 overflow-hidden rounded-full ring-4 ring-[#e6b866] sm:h-28 sm:w-28" style={{ background: id === "hoopoe" ? "radial-gradient(circle,#d9f1ff,#8ccdf0)" : id === "maryam" ? "radial-gradient(circle,#e7f6d9,#a8d68a)" : id === "grandpa" ? "radial-gradient(circle,#e3f3ff,#9fc8e8)" : id === "ali" ? "radial-gradient(circle,#d9f5e0,#6fbf88)" : "radial-gradient(circle,#ffe0ea,#f39bb6)" }}>
                            <Body kind={id} className={`absolute left-1/2 max-w-none -translate-x-1/2 ${id === "hoopoe" ? "top-[-10%] h-[130%]" : "top-[2%] h-[175%]"}`} />
                          </span>
                          <span className="mt-1.5 text-[14px] font-black leading-5 text-[#2b2114] sm:text-[16px]">{h.title}</span>
                          <span className="mt-0.5 text-[11px] font-semibold leading-5 text-[#6b5536] sm:text-[12px]">{h.traits![0]}</span>
                          {on && <span className="mt-1 grid h-6 w-6 place-items-center rounded-full bg-[#23963d] text-white"><Icon name="check" className="h-4 w-4" /></span>}
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>

              <div className="mt-4 flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
                <label className="flex w-full items-center gap-2 rounded-2xl bg-white/90 p-2 ps-4 ring-2 ring-[#e6b866] sm:max-w-md">
                  <span className="shrink-0 text-[14px] font-black text-[#5a3612]">شنو اسمك؟</span>
                  <input value={name} maxLength={16} onChange={(e) => setName(e.target.value)} placeholder="اكتب اسمك" className="min-w-0 flex-1 rounded-xl bg-[#fdf6e3] px-3 py-2 text-center text-lg font-bold text-[#2b2114] outline-none placeholder:text-[#c4b393] focus:ring-2 focus:ring-[#f2c14e]" />
                </label>
                <button disabled={!clean} onClick={() => (hero === "custom" ? setStep("design") : finish())} className={`flex items-center gap-2 px-7 py-3 text-xl sm:text-2xl ${GREEN_BTN}`}>
                  {!clean ? "اكتب اسمك حتى نبدأ" : hero === "custom" ? "صمّم شخصيتك" : "ابدأ المغامرة"} <Icon name="next" className="h-6 w-6" />
                </button>
              </div>
              <p className="mt-3 text-center text-[13px] font-bold text-[#6b5536] sm:text-[15px]">العب بـ فاطمة أو علي، واستعن بالمساعدين لتعلّم أخلاق أهل البيت وإفشاء السلام!</p>
            </div>
          ) : (
            <Designer
              gender={gender}
              setGender={(g) => {
                setGender(g);
                setLook((l) => ({ ...l, outfit: 0, cover: 0 }));
              }}
              look={look}
              set={set}
              onBack={() => setStep("hero")}
              onDone={finish}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/* ───── صمّم شخصيتك: غرفة، والشخصية بالنص وعلي وفاطمة على الجنبين ───── */

type DTab = "hair" | "eyes" | "clothes" | "colors";
const DTABS: { id: DTab; icon: string; name: string }[] = [
  { id: "hair", icon: "💇", name: "الشعر" },
  { id: "eyes", icon: "👁️", name: "العيون" },
  { id: "clothes", icon: "👕", name: "اللباس" },
  { id: "colors", icon: "🎨", name: "الألوان" },
];

function Swatch({ on, onClick, style, label, children }: { on: boolean; onClick: () => void; style?: React.CSSProperties; label: string; children?: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} className={`grid h-11 min-w-11 place-items-center rounded-xl px-2 text-[13px] font-bold transition ${on ? "ring-4 ring-[#f2b632]" : "ring-2 ring-[#eadcbc] hover:-translate-y-0.5"}`} style={style}>
      {children}
    </button>
  );
}

function Designer({ gender, setGender, look, set, onBack, onDone }: { gender: Gender; setGender: (g: Gender) => void; look: Required<Look>; set: (k: keyof Look, v: number) => void; onBack: () => void; onDone: () => void }) {
  const [tab, setTab] = useState<DTab>("clothes");
  const covers = COVERS[gender];
  const good = look.cover === 0;
  return (
    <div className="kids-rise w-full">
      <h1 className={`mx-auto w-fit rounded-2xl px-6 py-2 text-center text-2xl font-black text-[#fff3c4] [text-shadow:0_2px_0_#5a3612] sm:px-10 sm:text-4xl ${wood}`}>صمّم شخصيتك الخاصة بالمغامرة!</h1>
      <p className="mx-auto mt-1.5 w-fit rounded-full bg-[#fff6dc] px-5 py-1 text-[14px] font-black text-[#5a3612] ring-2 ring-[#e6b866] sm:text-lg">اختر مظهرك المناسب لأخلاق أهل البيت</p>

      <div className="mt-3 grid gap-3 lg:grid-cols-[1.35fr_1fr]">
        {/* الغرفة */}
        <div className="relative h-[360px] overflow-hidden rounded-[28px] ring-[6px] ring-[#8a5a2b] sm:h-[460px]" style={{ background: "linear-gradient(180deg,#f3e2c4 0%,#ead3ad 62%,#b47a45 62%,#8f5a2e 100%)" }}>
          {/* الشبّاك يطل على الحرم */}
          <div className="absolute right-[6%] top-[8%] h-[42%] w-[30%] overflow-hidden rounded-t-[40px] ring-8 ring-[#8a5a2b]" style={{ background: "linear-gradient(180deg,#8fd0ff,#e8f6ff 70%,#e9d3a6 70%)" }}>
            <DomeMark className="absolute bottom-[18%] left-1/2 h-[62%] w-[62%] -translate-x-1/2" />
            <span className="absolute inset-y-0 left-1/2 w-1.5 -translate-x-1/2 bg-[#8a5a2b]" />
          </div>
          <span className="absolute right-[2%] top-0 h-[64%] w-[7%] rounded-b-3xl bg-[linear-gradient(90deg,#8e2a2a,#c0473f,#8e2a2a)] opacity-90" />
          {/* رف كتب */}
          <div className="absolute left-[5%] top-[14%] flex h-[34%] w-[16%] flex-col justify-around rounded-lg bg-[#7a4a22] p-1.5">
            {[0, 1, 2].map((r) => (
              <div key={r} className="flex h-[26%] items-end gap-0.5">
                {["#2f6fc0", "#c0473f", "#1f7a4a", "#e9a514", "#7b4bd6"].slice(r, r + 4).map((c, i) => (
                  <span key={i} className="block w-[22%] rounded-sm" style={{ background: c, height: `${70 + ((i * 13) % 30)}%` }} />
                ))}
              </div>
            ))}
          </div>
          {/* السجادة */}
          <span className="absolute bottom-[6%] left-1/2 h-[16%] w-[46%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(ellipse,#e6b866_0%,#b5452f_35%,#7a2a1e_60%,#e6b866_62%,#7a2a1e_70%)] opacity-90" />

          {/* ولد / بنت */}
          <div className="absolute left-1/2 top-3 z-10 flex -translate-x-1/2 overflow-hidden rounded-2xl ring-[3px] ring-[#8a5a2b]">
            {(["girl", "boy"] as const).map((g) => (
              <button key={g} onClick={() => setGender(g)} className={`flex items-center gap-1 px-4 py-1.5 text-[15px] font-black ${gender === g ? "bg-[#fff6dc] text-[#2b2114]" : "bg-[#b07a42] text-[#fff3c4]"}`}>
                {g === "girl" ? "👧 بنت" : "👦 ولد"}
              </button>
            ))}
          </div>
          {good && <span className="kids-pop absolute right-3 top-3 z-10 rounded-full bg-white/90 px-3 py-1 text-[13px] font-black text-[#c8336b] ring-2 ring-[#f2b632]">❤️ +{MODEST_HEARTS} قلوب الستر</span>}

          {/* الشخصيات */}
          <div className="absolute bottom-[8%] left-[2%] w-[28%] text-center">
            <Body kind="ali" className="mx-auto h-[190px] drop-shadow-xl sm:h-[250px]" />
            <span className="rounded-lg bg-[#fff6dc] px-2 py-0.5 text-[12px] font-black text-[#2b2114] ring-2 ring-[#e6b866]">المرشد علي</span>
          </div>
          <div className="absolute bottom-[8%] right-[2%] w-[28%] text-center">
            <Body kind="fatima" className="mx-auto h-[190px] drop-shadow-xl sm:h-[250px]" />
            <span className="rounded-lg bg-[#fff6dc] px-2 py-0.5 text-[12px] font-black text-[#2b2114] ring-2 ring-[#e6b866]">المرشدة فاطمة</span>
          </div>
          <div className="absolute bottom-[9%] left-1/2 w-[42%] -translate-x-1/2">
            <span className="absolute inset-x-[10%] top-[10%] h-[70%] rounded-full bg-[radial-gradient(circle,rgba(255,244,200,.85),transparent_65%)]" />
            <Body kind={gender} look={look} className="relative mx-auto h-[250px] drop-shadow-[0_14px_16px_rgba(0,0,0,.35)] sm:h-[330px]" />
          </div>
        </div>

        {/* لوحة الخيارات */}
        <div className="flex gap-2">
          <div className="flex flex-col gap-2">
            {DTABS.map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)} aria-label={t.name} className={`grid h-14 w-14 place-items-center rounded-2xl text-2xl transition ${tab === t.id ? "bg-[#fff6dc] ring-4 ring-[#f2b632]" : `${wood}`}`}>
                {t.icon}
              </button>
            ))}
          </div>
          <div className="flex-1 rounded-[24px] bg-[#fff8e8]/95 p-3 ring-4 ring-[#e6b866]">
            <h2 className={`mx-auto mb-3 w-fit rounded-xl px-4 py-1 text-[15px] font-black text-[#fff6dc] ${wood}`}>
              {tab === "clothes" ? `خيار اللباس والستر ${gender === "girl" ? "للفتاة" : "للولد"}` : DTABS.find((t) => t.id === tab)!.name}
            </h2>
            {tab === "clothes" && (
              <div className="flex flex-col gap-2">
                {covers.map((c, i) => {
                  const on = look.cover === i;
                  return (
                    <button key={c.name} onClick={() => set("cover", i)} className={`relative flex items-center gap-2 rounded-2xl p-2.5 text-right transition ${on ? (c.good ? "bg-[#e3f8dc] ring-4 ring-[#6ad86f]" : "bg-[#fff3dc] ring-4 ring-[#f2b632]") : "bg-white ring-2 ring-[#eadcbc]"}`}>
                      {on && c.good && <span className="absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full bg-[#23963d] text-white ring-2 ring-white"><Icon name="check" className="h-4 w-4" /></span>}
                      <span className="flex-1">
                        <span className="block text-[15px] font-black text-[#2b2114]">{c.name}</span>
                        <span className="mt-0.5 block text-[12px] font-semibold leading-5 text-[#6b5536]">{c.good ? "❤️ " : "💬 "}{c.note}</span>
                      </span>
                    </button>
                  );
                })}
                <p className="mt-1 text-[13px] font-bold text-[#8a7557]">لون اللباس</p>
                <div className="flex flex-wrap gap-2">
                  {OUTFITS[gender].map((o, i) => (
                    <Swatch key={o.name} on={look.outfit === i} onClick={() => set("outfit", i)} label={o.name} style={{ background: `linear-gradient(135deg, ${o.a} 50%, ${o.b} 50%)` }} />
                  ))}
                </div>
              </div>
            )}
            {tab === "hair" && (
              <div className="flex flex-col gap-3">
                {gender === "boy" && (
                  <div className="flex flex-wrap gap-2">
                    {HAIR_STYLES.map((h, i) => (
                      <Swatch key={h} on={look.hair === i} onClick={() => set("hair", i)} label={h} style={{ background: "#fff" }}>
                        {h}
                      </Swatch>
                    ))}
                  </div>
                )}
                {gender === "girl" && look.cover === 0 && <p className="text-[13px] font-semibold text-[#6b5536]">الحجاب الكامل يستر الشعر، اختاري لونه لو يبين 🌸</p>}
                <p className="text-[13px] font-bold text-[#8a7557]">لون الشعر</p>
                <div className="flex gap-2">
                  {HAIR_COLORS.map((c, i) => (
                    <Swatch key={c} on={look.hairColor === i} onClick={() => set("hairColor", i)} label={`شعر ${i + 1}`} style={{ background: c }} />
                  ))}
                </div>
              </div>
            )}
            {tab === "eyes" && (
              <div className="flex gap-2">
                {EYE_COLORS.map((c, i) => (
                  <Swatch key={c} on={look.eyes === i} onClick={() => set("eyes", i)} label={`عيون ${i + 1}`} style={{ background: `radial-gradient(circle, #111 0 22%, ${c} 24% 55%, #fff 57%)` }} />
                ))}
              </div>
            )}
            {tab === "colors" && (
              <div>
                <p className="mb-2 text-[13px] font-bold text-[#8a7557]">لون البشرة</p>
                <div className="flex gap-2">
                  {SKINS.map((c, i) => (
                    <Swatch key={c} on={look.skin === i} onClick={() => set("skin", i)} label={`بشرة ${i + 1}`} style={{ background: c }} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
        <div className="flex items-center gap-2 rounded-2xl bg-[#fff8e8]/95 p-2 pe-4 ring-2 ring-[#e6b866]">
          <Face kind="fatima" className="h-12 w-12" />
          <Face kind="ali" className="h-12 w-12" />
          <p className="text-[13px] font-black leading-6 text-[#2b2114] sm:text-[15px]">نختار لباسًا ساترًا ومحبّبًا لأهل البيت (ع) لنبدأ مغامرتنا!</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={onBack} className="rounded-full bg-white/90 px-4 py-3 text-[15px] font-bold text-[#5a3612] ring-2 ring-[#e6b866]">رجوع</button>
          <button onClick={onDone} className={`flex items-center gap-2 px-7 py-3 text-xl sm:text-2xl ${GREEN_BTN}`}>
            <span className="grid h-8 w-8 place-items-center rounded-full bg-[#ffd35c] text-[#23963d]">
              <svg viewBox="0 0 24 24" className="h-4 w-4 -scale-x-100" fill="currentColor"><path d="M7 4.5v15l12-7.5z" /></svg>
            </span>
            تأكيد الشخصية والبدء
          </button>
        </div>
      </div>
    </div>
  );
}

/* ───────────── العالم ───────────── */

function WorldScreen({ kid, update }: { kid: Kid; update: (k: Kid | null) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const helper = guideOf(kid);
  const guideId: GuideId = helper.id ?? "ali";
  const place: PlaceId = kid.place ?? "hub";
  const others = (["hub", "karbala", "najaf"] as PlaceId[]).filter((p) => p !== place);
  const [run, setRun] = useState(false);
  const [nearId, setNearId] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState<"tasks" | "rewards" | "settings" | null>(null);
  const [say, setSay] = useState(PLACES[place].arrive(kid.name));
  const [open, setOpen] = useState<Station | null>(null);
  const [sheet, setSheet] = useState(false);
  const [menu, setMenu] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [travel, setTravel] = useState<PlaceId | null>(null);
  const [reward, setReward] = useState<{ n: number; key: number } | null>(null);
  const [pop, setPop] = useState(0);
  const [bubble, setBubble] = useState(true);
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
    setLoaded(false);
    import("./worldScene").then(({ startWorld }) => {
      if (dead || !canvas.current) return;
      world.current = startWorld(canvas.current, {
        place,
        gender: kid.gender,
        name: kid.name,
        helperCut: helper.cut,
        guide: guideId,
        hero: heroKind(kid),
        look: kid.look,
        helperColor: helper.color,
        done: kidRef.current.done,
        onReady: () => setTimeout(() => setLoaded(true), 150),
        onStar: () => {
          addStars(1);
          setSay(["ممتاز! نجمة جديدة", "برافو عليك!", "عاشت إيدك!", "شاطر! كمّل"][Math.floor(Math.random() * 4)]);
        },
        onNear: setNearId,
        onStation: (id) => {
          const st = STATIONS.find((s) => s.id === id)!;
          setSay(st.intro(kid.name));
          setSheet(false);
          world.current?.setPaused(true);
          setTimeout(() => setOpen(st), 650);
        },
      });
    });
    return () => {
      dead = true;
      world.current?.dispose();
      world.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kid.gender, kid.name, place]);

  // الفقاعة تختفي بعد شوي حتى ما تغطي العالم، والضغط على المساعد يرجّعها
  useEffect(() => {
    setBubble(true);
    const id = setTimeout(() => setBubble(false), 7000);
    return () => clearTimeout(id);
  }, [say]);

  useEffect(() => {
    let i = 0;
    const id = setInterval(() => {
      if (open || travel || sheet) return;
      i = (i + 1) % TIPS.length;
      setSay(TIPS[i]);
    }, 14000);
    return () => clearInterval(id);
  }, [open, travel, sheet]);

  const go = (to: PlaceId) => {
    if (travel) return;
    setSheet(false);
    setTravel(to);
    setTimeout(() => {
      update({ ...kidRef.current, place: to });
      setSay(PLACES[to].arrive(kidRef.current.name));
    }, 1500);
    setTimeout(() => setTravel(null), 3000);
  };

  const close = (stars?: number) => {
    const st = open;
    setOpen(null);
    if (st) {
      if (stars) {
        const first = !kid.done.includes(st.id);
        const n = first ? stars : 1;
        addStars(n, st.id);
        setReward({ n, key: Date.now() });
        setTimeout(() => setReward(null), 2200);
        setSay(first ? `ما شاء الله يا ${kid.name}! أخذت ${n} نجوم` : `أحسنت يا ${kid.name}!`);
      } else setSay(TIPS[3]);
      world.current?.stepBack(st.id);
    }
    world.current?.setPaused(false);
  };

  const here = STATIONS.filter((s) => s.place === place);
  const getPose = useCallback(() => world.current?.getPose() ?? null, []);
  const pick = (s: Station) => {
    setSheet(false);
    world.current?.goTo(s.id);
    setSay(`يلا نروح لـ«${s.title}»!`);
  };
  useEffect(() => {
    world.current?.setDone(kid.done);
  }, [kid.done]);
  const doneHere = here.filter((s) => kid.done.includes(s.id)).length;
  const mission = here.find((s) => !kid.done.includes(s.id)) ?? null;
  const hearts = Math.round((doneHere / Math.max(1, here.length)) * 5);

  return (
    <div className="fixed inset-0 overflow-hidden select-none" dir="rtl">
      <canvas ref={canvas} className="absolute inset-0 h-full w-full touch-none" />
      <Splash text={`نجهّز لك ${PLACES[place].name}…`} fading={loaded && !travel} />

      {/* ───── واجهة اللعب ───── */}
      {!open && !sheet && !travel && loaded && (
        <>
          {/* فوق يسار: صورة اللاعب، النجوم، القلوب */}
          <div className="pointer-events-none absolute left-2 top-[max(8px,env(safe-area-inset-top))] flex items-center gap-2 sm:left-4 sm:top-4" dir="ltr">
            <div className="relative">
              <Face kind={heroKind(kid)} look={kid.look} className="h-14 w-14 ring-[4px] ring-[#f3cf6a] sm:h-[68px] sm:w-[68px]" />
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#8a5a2b] px-2 text-[11px] font-bold text-white ring-1 ring-[#f3cf6a]">{kid.name}</span>
            </div>
            <div className="flex flex-col gap-1">
              <div key={pop} className="kids-pop flex items-center gap-1 self-start rounded-full bg-[#3b2510]/75 py-0.5 pe-3 ps-1 text-[15px] font-black text-[#ffe08a] ring-1 ring-[#f3cf6a]/60">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-[linear-gradient(180deg,#ffd35c,#e9a514)]">
                  <Icon name="star" className="h-4 w-4 text-white" />
                </span>
                {kid.stars.toLocaleString("ar")}
              </div>
              <div className="flex gap-0.5">
                {Array.from({ length: 5 }, (_, i) => (
                  <Icon key={i} name="heart" className={`h-5 w-5 drop-shadow ${i < hearts ? "text-[#ef3d4f]" : "text-[#ef3d4f]/25"}`} />
                ))}
              </div>
            </div>
          </div>

          {/* فوق بالنص: مهمتك الحالية */}
          <button
            onClick={() => mission && pick(mission)}
            className="kids-pop absolute left-1/2 top-[calc(max(8px,env(safe-area-inset-top))+128px)] max-w-[80vw] -translate-x-1/2 rounded-2xl bg-[linear-gradient(180deg,#fff8e6,#f6e2b6)] px-4 py-1.5 text-center shadow-[0_8px_20px_-8px_rgba(60,35,5,.6)] ring-2 ring-[#c98a12] sm:top-4 sm:max-w-md sm:px-6 sm:py-2"
          >
            <span className="block text-[12px] font-bold text-[#8a5a2b] sm:text-[13px]">مهمتك الحالية</span>
            <span className="block truncate text-[14px] font-black text-[#2b2114] sm:text-[17px]">
              {mission ? `${MISSION_VERB[mission.kind]} ${mission.title}` : `خلّصت ${PLACES[place].name}! روح لمكان ثاني`}
            </span>
          </button>

          {/* فوق يمين: الخريطة الدائرية وزر الإيقاف */}
          <div className="absolute right-2 top-[max(8px,env(safe-area-inset-top))] flex items-start gap-2 sm:right-4 sm:top-4" dir="ltr">
            <button onClick={() => setMenu(true)} className="grid h-11 w-11 place-items-center rounded-full bg-[linear-gradient(180deg,#a46a32,#6e4219)] text-[#ffe08a] shadow-lg ring-2 ring-[#f3cf6a]" aria-label="إيقاف">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.2" /><rect x="14" y="5" width="4" height="14" rx="1.2" /></svg>
            </button>
            <MiniMap place={place} stations={here} done={kid.done} color={helper.color} getPose={getPose} onOpen={() => setSheet(true)} />
          </div>

          {/* يسار: لوحة خشب بالقائمة */}
          <div className="absolute left-2 top-[calc(max(8px,env(safe-area-inset-top))+196px)] flex flex-col items-start sm:left-4 sm:top-[110px]" dir="ltr">
            <span className="absolute left-5 top-0 h-full w-2.5 rounded-full bg-[linear-gradient(90deg,#6e4219,#a46a32,#6e4219)]" />
            {SIGNS.map((g, i) => (
              <button
                key={g.id}
                onClick={() => setPanelOpen(g.id)}
                className="relative mb-2 flex items-center gap-1.5 rounded-lg bg-[linear-gradient(180deg,#c98d4e,#9c6329)] py-1.5 pe-3 ps-2 text-[13px] font-bold text-[#fff6dc] shadow-[0_6px_12px_-6px_rgba(0,0,0,.6),inset_0_1px_0_rgba(255,255,255,.25)] ring-1 ring-[#5a3612] sm:text-[14px]"
                style={{ transform: `rotate(${i % 2 ? 2 : -2}deg)`, clipPath: "polygon(0 0, 88% 0, 100% 50%, 88% 100%, 0 100%)", paddingRight: 22 }}
                dir="rtl"
              >
                <span className="text-base">{g.icon}</span> {g.name}
              </button>
            ))}
          </div>

          {/* فقاعة المساعد */}
          {bubble && (
            <button
              onClick={() => setBubble(false)}
              key={say}
              className={`kids-pop absolute right-2 top-[calc(max(8px,env(safe-area-inset-top))+196px)] flex max-w-[calc(100vw-160px)] items-center sm:left-1/2 sm:right-auto sm:top-auto sm:-translate-x-1/2 gap-2 rounded-3xl py-2 pe-4 ps-2 text-right sm:bottom-6 sm:max-w-lg ${panel}`}
            >
              <Face kind={guideId} className="h-10 w-10" />
              <span>
                <span className="block text-[12px] font-bold" style={{ color: helper.color }}>{helper.name}</span>
                <span className="block text-[14px] font-semibold leading-6 text-[#2b2114] sm:text-[15px]">{say}</span>
              </span>
            </button>
          )}

          {/* تحت يسار: عصا التحكم */}
          <Joystick onMove={(x, y) => world.current?.setMove(x, y)} />

          {/* تحت يمين: ركض + تفاعل */}
          <div className="absolute bottom-[max(18px,env(safe-area-inset-bottom))] right-4 flex items-end gap-3 sm:right-8" dir="ltr">
            <button
              onClick={() => {
                const r = !run;
                setRun(r);
                world.current?.setRun(r);
              }}
              className={`grid h-16 w-16 place-items-center rounded-full text-white shadow-[0_10px_20px_-8px_rgba(0,0,0,.6),inset_0_-5px_10px_rgba(0,0,0,.2),inset_0_4px_8px_rgba(255,255,255,.3)] ring-4 ring-white/80 transition ${run ? "scale-95 bg-[linear-gradient(180deg,#ffb347,#e86a10)]" : "bg-[linear-gradient(180deg,#5fb3f0,#2a6fc4)]"}`}
              aria-label="ركض"
            >
              <svg viewBox="0 0 24 24" className="h-8 w-8" fill="currentColor"><circle cx="14.5" cy="4.5" r="2.2" /><path d="M10 8.5l4-1 3 3.5 3 .5-.3 2-4-.8-1.6-1.6-1.3 3.3 3 2.6-1 5-2-.3.7-3.8-3.3-2.4-1.6 3.4L4 18l-.6-1.9 4.1-1.3 2.6-5.8-1.8.6-1.5 2.6-1.8-1z" /></svg>
            </button>
            <button
              onClick={() => world.current?.interact()}
              className={`grid h-20 w-20 place-items-center rounded-full text-white shadow-[0_10px_20px_-8px_rgba(0,0,0,.6),inset_0_-6px_12px_rgba(0,0,0,.2),inset_0_5px_10px_rgba(255,255,255,.35)] ring-4 ring-white/80 bg-[linear-gradient(180deg,#ffd35c,#e9a514)] ${nearId ? "kids-float ring-[#fff3b0]" : ""}`}
              aria-label="تفاعل"
            >
              <svg viewBox="0 0 24 24" className="h-10 w-10" fill="currentColor"><path d="M8.5 11V4.5a1.5 1.5 0 013 0V10h.5V3.5a1.5 1.5 0 013 0V10h.5V5a1.5 1.5 0 013 0v8.5c0 4.5-3 7.5-7 7.5-2.6 0-4.4-1.2-5.8-3.3L3 13.5a1.5 1.5 0 012.5-1.6l3 2.6z" /></svg>
            </button>
          </div>
        </>
      )}

      {/* قائمة الإيقاف: تبديل اللاعب والرحلات */}
      {menu && (
        <div className="absolute inset-0 z-20 grid place-items-center bg-[#1c1206]/50 p-4 backdrop-blur-[2px]" onClick={() => setMenu(false)}>
          <div onClick={(e) => e.stopPropagation()} className={`kids-rise w-full max-w-sm rounded-[28px] p-4 ${panel}`}>
            <h2 className="mb-3 text-center text-xl font-black text-[#2b2114]">استراحة</h2>
            <button onClick={() => setMenu(false)} className="mb-2 w-full rounded-2xl bg-[linear-gradient(180deg,#1f7a4a,#0f5a33)] py-3 text-[16px] font-bold text-white">كمّل اللعب</button>
            <p className="mb-1.5 mt-3 text-[13px] font-bold text-[#8a7557]">رحلة إلى</p>
            {others.map((o) => (
              <button key={o} onClick={() => { setMenu(false); go(o); }} className="mb-2 flex w-full items-center gap-3 rounded-2xl bg-[#2b2114]/5 p-3 text-right hover:bg-[#2b2114]/10">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[linear-gradient(180deg,#ffd35c,#e9a514)] text-white"><Icon name="bus" /></span>
                <span>
                  <span className="block text-[15px] font-bold text-[#2b2114]">{PLACES[o].name}</span>
                  <span className="block text-[12px] text-[#8a7557]">{PLACE_SUB[o]}</span>
                </span>
              </button>
            ))}
            <button onClick={() => update(null)} className="mt-2 w-full rounded-2xl py-2.5 text-[15px] font-semibold text-[#8a7557] hover:bg-[#2b2114]/5">تبديل اللاعب</button>
          </div>
        </div>
      )}

      {/* لوحات القائمة الخشبية */}
      {panelOpen && (
        <div className="absolute inset-0 z-20 grid place-items-center bg-[#1c1206]/50 p-4 backdrop-blur-[2px]" onClick={() => setPanelOpen(null)}>
          <div onClick={(e) => e.stopPropagation()} className={`kids-rise max-h-[80vh] w-full max-w-md overflow-y-auto rounded-[28px] p-4 ${panel}`}>
            <h2 className="mb-3 text-center text-xl font-black text-[#2b2114]">{SIGNS.find((g) => g.id === panelOpen)!.icon} {SIGNS.find((g) => g.id === panelOpen)!.name}</h2>
            {panelOpen === "tasks" &&
              here.map((s) => (
                <button key={s.id} onClick={() => { setPanelOpen(null); pick(s); }} className="mb-2 flex w-full items-center gap-3 rounded-2xl bg-[#2b2114]/5 p-2.5 text-right hover:bg-[#2b2114]/10">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white" style={{ background: hex(s.color) }}><Icon name={KIND_ICON[s.kind]} /></span>
                  <span className="flex-1">
                    <span className="block text-[15px] font-bold text-[#2b2114]">{s.title}</span>
                    <span className="block text-[12px] text-[#8a7557]">{KIND_NAME[s.kind]}</span>
                  </span>
                  {kid.done.includes(s.id) ? (
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-emerald-600 text-white"><Icon name="check" className="h-4 w-4" /></span>
                  ) : (
                    <span className="text-[12px] font-bold text-[#c98a12]">+نجوم</span>
                  )}
                </button>
              ))}
            {panelOpen === "rewards" && (
              <div>
                <div className="mb-3 flex items-center justify-center gap-6 text-3xl font-black">
                  <span className="flex items-center gap-2 text-[#c98a12]"><Icon name="star" className="h-8 w-8" /> {kid.stars.toLocaleString("ar")}</span>
                  {!!kid.hearts && <span className="flex items-center gap-2 text-[#d93a55]" title="قلوب الستر"><Icon name="heart" className="h-8 w-8" /> {kid.hearts.toLocaleString("ar")}</span>}
                </div>
                {(["hub", "karbala", "najaf"] as PlaceId[]).map((p) => {
                  const all = STATIONS.filter((s) => s.place === p);
                  const d = all.filter((s) => kid.done.includes(s.id)).length;
                  const full = d === all.length;
                  return (
                    <div key={p} className="mb-2 flex items-center gap-3 rounded-2xl bg-[#2b2114]/5 p-2.5">
                      <span className={`grid h-11 w-11 place-items-center rounded-full text-xl ${full ? "bg-[linear-gradient(180deg,#ffd35c,#e9a514)]" : "bg-[#2b2114]/10 grayscale"}`}>🏅</span>
                      <span className="flex-1">
                        <span className="block text-[15px] font-bold text-[#2b2114]">وسام {PLACES[p].name}</span>
                        <span className="mt-1 block h-2 overflow-hidden rounded-full bg-[#2b2114]/10"><span className="block h-full rounded-full bg-[#e9a514]" style={{ width: `${(d / all.length) * 100}%` }} /></span>
                      </span>
                      <span className="text-[13px] font-bold text-[#8a7557]">{d}/{all.length}</span>
                    </div>
                  );
                })}
              </div>
            )}
            {panelOpen === "settings" && (
              <div className="flex flex-col gap-2">
                <div className="rounded-2xl bg-[#2b2114]/5 p-3 text-[14px] leading-7 text-[#5a4526]">
                  حرّك العصا (أو الأسهم بالكيبورد) حتى تمشي، واسحب الشاشة حتى تلف. زر الركض يخليك أسرع، وزر اليد يفتح المكان القريب منك.
                </div>
                <button onClick={() => update(null)} className="w-full rounded-2xl bg-[#2b2114]/5 py-3 text-[15px] font-bold text-[#2b2114] hover:bg-[#2b2114]/10">تبديل اللاعب</button>
              </div>
            )}
            <button onClick={() => setPanelOpen(null)} className="mt-3 w-full rounded-2xl bg-[linear-gradient(180deg,#1f7a4a,#0f5a33)] py-3 text-[16px] font-bold text-white">تمام</button>
          </div>
        </div>
      )}

      {/* الخريطة الكاملة: «وين نروح؟» */}
      {sheet && (
        <div className="absolute inset-0 z-10 flex items-stretch justify-center bg-[#1c1206]/40 p-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-[max(8px,env(safe-area-inset-top))] backdrop-blur-[2px] sm:items-center sm:p-6" onClick={() => setSheet(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className={`kids-rise flex w-full max-w-5xl flex-col gap-3 rounded-[30px] p-3 sm:h-[min(88vh,760px)] sm:flex-row sm:p-4 ${panel}`}
          >
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex items-center justify-between px-2 pb-2 pt-1">
                <div>
                  <h2 className="flex items-center gap-2 text-xl font-bold text-[#2b2114]">
                    <Icon name="map" className="h-5 w-5 text-[#c98a12]" /> خريطة {PLACES[place].name}
                  </h2>
                  <p className="text-[13px] font-semibold text-[#8a7557]">اضغط على أي مكان ونمشي له سوا</p>
                </div>
                <button onClick={() => setSheet(false)} className="grid h-10 w-10 place-items-center rounded-full bg-[#2b2114]/5 text-[#5a4526] hover:bg-[#2b2114]/10" aria-label="إغلاق">
                  <Icon name="close" />
                </button>
              </div>
              <div className="min-h-0 flex-1">
                <FullMap place={place} stations={here} done={kid.done} color={helper.color} getPose={getPose} onPick={pick} />
              </div>
            </div>
            <div className="flex shrink-0 flex-col gap-2 sm:w-72">
              <div className="hidden items-center justify-between px-1 pt-2 sm:flex">
                <span className="text-[15px] font-bold text-[#2b2114]">الأماكن</span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                  {doneHere} من {here.length} تمّت
                </span>
              </div>
              <div className="hidden min-h-0 flex-1 flex-col gap-2 overflow-y-auto sm:flex">
                {here.map((s) => {
                  const done = kid.done.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      onClick={() => pick(s)}
                      className="flex items-center gap-3 rounded-2xl bg-white p-2.5 text-right ring-1 ring-black/5 transition hover:-translate-y-0.5 hover:shadow-md active:scale-[.99]"
                    >
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white" style={{ background: hex(s.color) }}>
                        <Icon name={KIND_ICON[s.kind]} className="h-5 w-5" />
                      </span>
                      <span className="flex-1">
                        <span className="block text-[15px] font-bold text-[#2b2114]">{s.title}</span>
                        <span className="block text-[12px] text-[#8a7557]">{KIND_NAME[s.kind]}</span>
                      </span>
                      {done ? (
                        <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-600 text-white">
                          <Icon name="check" className="h-3.5 w-3.5" />
                        </span>
                      ) : (
                        <Icon name="next" className="h-5 w-5 text-[#c4b393]" />
                      )}
                    </button>
                  );
                })}
              </div>
              {others.map((o) => (
                <button key={o} onClick={() => go(o)} className="mb-2 flex w-full items-center gap-3 rounded-2xl bg-[linear-gradient(180deg,#1f7a4a,#0f5a33)] p-3 text-right text-white">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15">
                    <Icon name="bus" className="h-5 w-5" />
                  </span>
                  <span className="flex-1">
                    <span className="block text-[15px] font-bold">رحلة إلى {PLACES[o].name}</span>
                    <span className="block text-[12px] text-white/75">{PLACE_SUB[o]}</span>
                  </span>
                  <Icon name="next" className="h-5 w-5 text-white/70" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {travel && <Travel to={travel} guide={guideId} />}
      {reward && <Reward key={reward.key} n={reward.n} />}

      {open && (
        <div className="absolute inset-0 z-10 flex items-end justify-center bg-[#1c1206]/35 p-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:items-center">
          <div className={`kids-rise relative w-full max-w-lg overflow-hidden rounded-[32px] ${panel}`}>
            <div className="relative flex items-center gap-3 px-5 pb-4 pt-5 text-white" style={{ background: `linear-gradient(135deg, ${hex(open.color)}, color-mix(in srgb, ${hex(open.color)} 70%, black))` }}>
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/20 ring-1 ring-white/30">
                <Icon name={KIND_ICON[open.kind]} className="h-7 w-7" />
              </span>
              <div className="flex-1">
                <h2 className="text-xl font-bold">{open.title}</h2>
                <p className="text-[13px] text-white/80">{PLACES[open.place].name}</p>
              </div>
              <button onClick={() => close()} className="grid h-9 w-9 place-items-center rounded-full bg-white/15 hover:bg-white/25" aria-label="إغلاق">
                <Icon name="close" className="h-5 w-5" />
              </button>
              <svg className="pointer-events-none absolute -bottom-px left-0 h-4 w-full text-[#fffaf1]" viewBox="0 0 100 10" preserveAspectRatio="none">
                <path d="M0 10 Q 50 -6 100 10 Z" fill="currentColor" />
              </svg>
            </div>
            <div className="p-5 pt-3">
              {open.kind === "story" && open.story && <StoryView pages={open.story.pages} title={open.story.title} color={hex(open.color)} onDone={() => close(5)} />}
              {open.kind === "quiz" && open.quiz && <QuizView kid={kid.name} qs={open.quiz} color={hex(open.color)} onDone={(n) => close(Math.max(1, n))} />}
              {open.kind === "salam" && <SalamView text={open.salam ?? ""} onDone={() => close(5)} />}
              {open.kind === "tasbih" && <TasbihView onDone={() => close(10)} />}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Travel({ to, guide }: { to: PlaceId; guide: GuideId }) {
  return (
    <div className="kids-travel absolute inset-0 z-40 flex flex-col items-center justify-center overflow-hidden bg-[linear-gradient(180deg,#8fd0ff_0%,#ffe9c2_62%,#e8c68a_62%,#d8b06a_100%)]">
      <div className="absolute inset-x-0 top-[62%] h-1.5 bg-[repeating-linear-gradient(90deg,#fff_0_40px,transparent_40px_80px)] opacity-70 [animation:kids-road_.5s_linear_infinite]" />
      <DomeMark className="absolute right-[12%] top-[46%] h-16 w-16 opacity-80" />
      <div className="kids-drive relative mt-10 flex items-end">
        <div className="grid h-20 w-36 place-items-center rounded-2xl bg-[linear-gradient(180deg,#1f7a4a,#0f5a33)] text-white shadow-2xl">
          <Icon name="bus" className="h-12 w-12" />
        </div>
        <Body kind={guide} className="-ms-4 h-28" />
      </div>
      <p className="mt-14 text-3xl font-bold text-[#3b2a12]">بالطريق إلى {PLACES[to].name}</p>
      <p className="mt-1 text-[15px] font-semibold text-[#7a5a2a]">اللهم صلّ على محمد وآل محمد</p>
    </div>
  );
}

function Reward({ n }: { n: number }) {
  const bits = Array.from({ length: 28 }, (_, i) => i);
  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {bits.map((i) => (
        <span
          key={i}
          className="kids-confetti absolute top-0 h-3 w-2 rounded-sm"
          style={{
            left: `${(i * 37) % 100}%`,
            background: ["#f2c14e", "#1f7a4a", "#c8336b", "#2e8fd8", "#ffffff"][i % 5],
            animationDelay: `${(i % 7) * 0.06}s`,
            animationDuration: `${1.3 + (i % 5) * 0.15}s`,
          }}
        />
      ))}
      <div className="kids-reward absolute inset-0 flex items-center justify-center">
        <div className="flex items-center gap-2 rounded-full bg-[linear-gradient(180deg,#ffd35c,#e9a514)] px-7 py-4 text-3xl font-bold text-[#4a2c00] shadow-2xl ring-4 ring-white/70">
          <Icon name="star" className="h-9 w-9 text-white" /> +{n.toLocaleString("ar")}
        </div>
      </div>
    </div>
  );
}

/* ───────────── المحطات ───────────── */

function StoryView({ title, pages, color, onDone }: { title: string; pages: string[]; color: string; onDone: () => void }) {
  const [i, setI] = useState(0);
  const last = i === pages.length - 1;
  return (
    <div>
      <p className="text-center text-[15px] font-bold" style={{ color }}>
        {title}
      </p>
      <p key={i} className="kids-pop mt-3 min-h-36 rounded-3xl bg-white p-5 font-[family-name:var(--font-amiri)] text-[22px] leading-[1.9] text-[#2b2114] ring-1 ring-black/5">
        {pages[i]}
      </p>
      <div className="mt-4 flex justify-center gap-1.5">
        {pages.map((_, j) => (
          <span key={j} className="h-1.5 rounded-full transition-all duration-300" style={{ width: j === i ? 24 : 8, background: j <= i ? color : "#2b21141f" }} />
        ))}
      </div>
      <div className="mt-4 flex gap-2">
        {i > 0 && (
          <button onClick={() => setI(i - 1)} className="grid w-14 place-items-center rounded-2xl bg-white text-[#8a7557] ring-1 ring-black/5" aria-label="السابق">
            <Icon name="back" />
          </button>
        )}
        <button
          onClick={() => (last ? onDone() : setI(i + 1))}
          className="flex flex-1 items-center justify-center gap-2 rounded-2xl py-3.5 text-lg font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,.3)]"
          style={{ background: `linear-gradient(180deg, ${color}, color-mix(in srgb, ${color} 75%, black))` }}
        >
          {last ? (
            <>
              <Icon name="star" /> خلصت الحكاية
            </>
          ) : (
            <>
              التالي <Icon name="next" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}

function QuizView({ kid, qs, color, onDone }: { kid: string; qs: { q: string; options: string[]; answer: number }[]; color: string; onDone: (stars: number) => void }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [end, setEnd] = useState(false);
  const q = qs[i];

  if (end)
    return (
      <div className="py-2 text-center">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-[linear-gradient(180deg,#ffd35c,#e9a514)] text-white shadow-lg">
          <Icon name="star" className="h-11 w-11" />
        </div>
        <p className="mt-3 text-2xl font-bold text-[#2b2114]">{score === qs.length ? `بطل يا ${kid}! كلها صح` : `جاوبت ${score.toLocaleString("ar")} من ${qs.length.toLocaleString("ar")}`}</p>
        <p className="mt-1 text-[15px] text-[#8a7557]">{score === qs.length ? "ما شاء الله عليك" : "أحسنت، كل مرة تتعلم أكثر"}</p>
        <button
          onClick={() => onDone(score)}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-[linear-gradient(180deg,#e2a92b,#b97a0c)] py-3.5 text-lg font-bold text-white"
        >
          <Icon name="star" /> خذ نجومك
        </button>
      </div>
    );

  return (
    <div>
      <div className="flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#2b2114]/10">
          <div className="h-full rounded-full transition-all duration-500" style={{ width: `${((i + (picked !== null ? 1 : 0)) / qs.length) * 100}%`, background: color }} />
        </div>
        <span className="text-[13px] font-bold text-[#8a7557]">
          {(i + 1).toLocaleString("ar")}/{qs.length.toLocaleString("ar")}
        </span>
      </div>
      <p key={i} className="kids-pop mt-4 text-center text-[22px] font-bold leading-relaxed text-[#2b2114]">
        {q.q}
      </p>
      <div className="mt-4 grid gap-2">
        {q.options.map((o, j) => {
          const right = picked !== null && j === q.answer;
          const wrong = picked === j && j !== q.answer;
          return (
            <button
              key={j}
              disabled={picked !== null}
              onClick={() => {
                setPicked(j);
                if (j === q.answer) setScore((s) => s + 1);
              }}
              className={`flex items-center justify-between rounded-2xl px-4 py-3.5 text-right text-[18px] font-bold ring-1 transition active:scale-[.98] ${
                right
                  ? "bg-emerald-500 text-white ring-emerald-600"
                  : wrong
                    ? "kids-shake bg-rose-400 text-white ring-rose-500"
                    : `bg-white text-[#2b2114] ring-black/5 ${picked !== null ? "opacity-50" : "hover:ring-[#c98a12]/40"}`
              }`}
            >
              {o}
              {right && <Icon name="check" />}
              {wrong && <Icon name="close" />}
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
          className="kids-pop mt-3 flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-lg font-bold text-white"
          style={{ background: `linear-gradient(180deg, ${color}, color-mix(in srgb, ${color} 75%, black))` }}
        >
          {picked === q.answer ? "صح! التالي" : "ما عليه، التالي"} <Icon name="next" />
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
      <p className="text-[15px] font-semibold text-[#8a7557]">نضع يدنا على قلبنا ونقول ٣ مرات</p>
      <button
        onClick={() => (n + 1 >= need ? onDone() : setN(n + 1))}
        className="mt-4 w-full rounded-3xl bg-[radial-gradient(circle_at_50%_0%,#2a9a5e,#0f5a33)] px-4 py-7 font-[family-name:var(--font-amiri)] text-[30px] leading-relaxed text-white shadow-[inset_0_1px_0_rgba(255,255,255,.25),0_14px_30px_-14px_rgba(10,60,30,.9)] ring-1 ring-[#e1b04a]/50 transition active:scale-[.98]"
      >
        {text}
      </button>
      <div className="mt-5 flex justify-center gap-4">
        {Array.from({ length: need }, (_, i) => (
          <span key={i} className={`transition ${i < n ? "kids-pop text-[#c8336b]" : "text-[#2b2114]/12"}`}>
            <Icon name="heart" className="h-9 w-9" />
          </span>
        ))}
      </div>
    </div>
  );
}

const TASBIH = [
  { text: "اللهُ أكبر", count: 34, color: "#c98a12" },
  { text: "الحمدُ لله", count: 33, color: "#1f7a4a" },
  { text: "سُبحانَ الله", count: 33, color: "#2e6fc0" },
];

function TasbihView({ onDone }: { onDone: () => void }) {
  const [part, setPart] = useState(0);
  const [n, setN] = useState(0);
  const cur = TASBIH[part];
  const tap = () => {
    if (navigator.vibrate) navigator.vibrate(12);
    if (n + 1 < cur.count) return setN(n + 1);
    if (part < TASBIH.length - 1) {
      setPart(part + 1);
      setN(0);
    } else onDone();
  };
  const pct = n / cur.count;
  return (
    <div className="text-center">
      <div className="flex justify-center gap-2">
        {TASBIH.map((t, i) => (
          <span
            key={i}
            className="flex items-center gap-1 rounded-full px-3 py-1 text-[13px] font-bold"
            style={i === part ? { background: t.color, color: "#fff" } : i < part ? { background: "#e8f5ec", color: "#1f7a4a" } : { background: "#2b21140d", color: "#8a7557" }}
          >
            {i < part && <Icon name="check" className="h-3.5 w-3.5" />} {t.text}
          </span>
        ))}
      </div>
      <button onClick={tap} className="relative mx-auto mt-5 grid h-48 w-48 place-items-center rounded-full transition active:scale-95">
        <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
          <circle cx="50" cy="50" r="46" fill="none" stroke="#2b211412" strokeWidth="5" />
          <circle cx="50" cy="50" r="46" fill="none" stroke={cur.color} strokeWidth="5" strokeLinecap="round" strokeDasharray={`${pct * 289} 289`} className="transition-all duration-200" />
        </svg>
        <span
          className="grid h-36 w-36 place-items-center rounded-full text-white shadow-[inset_0_-10px_20px_rgba(0,0,0,.2),inset_0_6px_12px_rgba(255,255,255,.3)]"
          style={{ background: `radial-gradient(circle at 35% 30%, color-mix(in srgb, ${cur.color} 70%, white), ${cur.color})` }}
        >
          <span>
            <span className="block font-[family-name:var(--font-amiri)] text-[28px]">{cur.text}</span>
            <span key={n} className="kids-pop block text-3xl font-bold">
              {n.toLocaleString("ar")}
            </span>
          </span>
        </span>
      </button>
      <p className="mt-3 text-[14px] text-[#8a7557]">
        اضغط على الخرزة مع كل تسبيحة · {cur.count.toLocaleString("ar")} مرة
      </p>
    </div>
  );
}
