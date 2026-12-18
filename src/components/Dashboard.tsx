"use client";

import { royalSrc, useRoyal } from "@/lib/royal";
import { useG } from "./useG";
import { useApp } from "./AppData";
import Seal from "./Seal";
import Avatar, { displayName } from "./Avatar";
import BeadRing from "./BeadRing";
import TodayCard from "./TodayCard";
import { POINTS, dayScore, winners } from "@/lib/score";
import { useCustomTargets } from "./useSharedWird";
import { AmaalTile } from "./AmaalToday";
import { GalleryTile } from "./Gallery";
import { QiblaTile } from "./Qibla";
import { KaramTile } from "./GiftCloud";
import ConfirmFromNotification from "./ConfirmFromNotification";
import { restartPetals, useMinute, usePetalsPhase } from "./OccasionMood";
import { tawassulWeek, addDays, diffDays, fmtDay, fmtHijri, fmtNum } from "@/lib/dates";
import { countOn, streak, totals } from "@/lib/stats";
import { KINDS } from "@/lib/types";
import { READ_SLUGS, TEXTS } from "@/lib/texts";
import { griefNow, mawlidNow, upcoming } from "@/lib/occasions";
import { TYPE_COLOR, inDaysLabel } from "./Occasions";
import Link from "./Link";
import LessonToday from "./LessonToday";
import { useClassScores } from "./useClassScores";
import { cheerOf, g, khadim } from "@/lib/gender";
import { useForced } from "@/lib/black";
import { useEffect, useMemo, useState } from "react";

const COLOR = { ashura: "var(--ashura)", ahd: "var(--ahd)", zahra: "var(--zahra)", layl: "var(--layl)" } as const;

export default function Dashboard() {
  const royal = useRoyal();
  const G = useG();
  const { me, settings, members, index, today, synced, error, circle, circles, wird } = useApp();
  // المتصدر اليوم: ياخذ تاج 👑 على صورته
  const custom = useCustomTargets();
  const { days: cls, all: clsAll } = useClassScores();
  /** مجموع نقاط الدرس الديني لكل عضو: أفضل نتيجة بكل اختبار نهائي + أفضل نتيجة بتمارين كل درس */
  const darsTotal = (uid: string) => {
    let f = 0, t = 0;
    for (const [k, v] of Object.entries(clsAll[uid] ?? {})) if (v > 0) { if (k.endsWith("~t")) t += v; else f += v; }
    return { f, t, sum: f + t };
  };
  const leaders = members.length > 1 ? winners(index, wird, members.map((m) => m.id), today, custom, cls) : [];
  const now = new Date();
  const tw = tawassulWeek(today);
  const tawassulDone = Array.from({ length: diffDays(today, tw.start) + 1 }, (_, i) => addDays(tw.start, i)).some((d) => countOn(index, me.id, "tawassul", d) > 0);
  // دعاء التوسل: يطلع الثلاثاء من أوله لين فجر الأربعاء
  const tawassulDay = now.getDay() === 2 || (now.getDay() === 3 && now.getHours() < 5);
  const tawassulNight = (now.getDay() === 2 && now.getHours() >= 15) || now.getDay() === 3;
  const ids = members.map((m) => m.id);
  // المسبحة والجدول: شخصين مع بعض، وفي المجموعات الأكبر كل واحد يشوف نفسه (المنصة فيها الكل)
  const pair = members.length === 2 ? members : [me];
  const dayN = Math.min(40, Math.max(1, diffDays(today, settings.cycleStart) + 1));
  const cycleOver = diffDays(today, settings.cycleStart) >= 40;
  const soon = useMemo(() => upcoming(today, settings.hijriOffset, 60), [today, settings.hijriOffset]);
  const todays = soon.filter((o) => o.inDays === 0);
  // ثيم المولد: تهنئة بالرئيسية (وللمعاينة ?mood=mawlid نعرض أقرب مولد)
  const [previewMawlid, setPreviewMawlid] = useState(false);
  useEffect(() => { try { setPreviewMawlid(sessionStorage.getItem("ahdna:mood") === "mawlid"); } catch {} }, []);
  const isMawlid = (t: string) => /ولادة|المولد/.test(t);
  useMinute();
  const live = mawlidNow(today, settings.hijriOffset);
  const preview = !live && previewMawlid ? soon.find((o) => o.type === "joy" && isMawlid(o.title)) : undefined;
  // الضغط على مناسبة مولد بصفحة المناسبات يطلّع تهنئتها هنا بعد
  const forced = useForced();
  const tappedDay = forced.startsWith("m|d:") ? forced.slice(4) : "";
  const tapped = useMemo(() => (tappedDay ? upcoming(today, settings.hijriOffset, 366).find((o) => o.day === tappedDay && o.type === "joy" && isMawlid(o.title)) : undefined), [tappedDay, today, settings.hijriOffset]);
  // الورد يتساقط كل ما تطلع بطاقة التهنئة
  const mawlidKey = tapped?.title ?? live?.occ.title ?? "";
  useEffect(() => { if (mawlidKey && !forced.startsWith("g|")) restartPetals(); }, [mawlidKey, forced]);
  const petals = usePetalsPhase();
  const tappedGriefDay = forced.startsWith("g|d:") ? forced.slice(4) : "";
  const tappedGrief = useMemo(() => (tappedGriefDay ? upcoming(today, settings.hijriOffset, 366).find((o) => o.day === tappedGriefDay && o.type === "grief") : undefined), [tappedGriefDay, today, settings.hijriOffset]);
  const mawlid = tappedGrief ? undefined : tapped ?? live?.occ ?? preview;
  const mawlidEve = tapped ? false : live?.eve ?? false;
  const [previewGrief, setPreviewGrief] = useState(false);
  const [cheer, setCheer] = useState(0);
  useEffect(() => { try { setPreviewGrief(sessionStorage.getItem("ahdna:mood") === "grief"); } catch {} }, []);
  const griefLive = griefNow(today, settings.hijriOffset);
  const griefEve = tappedGrief ? false : griefLive?.eve ?? false;
  const grief = tapped ? undefined : tappedGrief ?? griefLive?.occ ?? (previewGrief ? soon.find((o) => o.type === "grief") : undefined);
  const next = soon.find((o) => o.inDays > 0);
  const sum = (k: "ashura" | "ahd") => ids.reduce((s, id) => s + totals(index, id, k).times, 0);

  return (
    <main className="home-lux">
      <ConfirmFromNotification />
      <header className="bg-band px-4 pb-8 pt-[calc(24px+env(safe-area-inset-top))] text-band-ink">
        <div className="mx-auto max-w-5xl">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="font-serif text-4xl font-bold leading-none sm:text-5xl">عهدنا</h1>
              <p className="mt-2 text-sm text-band-mute">
                {fmtHijri(today, settings.hijriOffset)} · {fmtDay(today, { day: "numeric", month: "long" })}
              </p>
              {circles.length > 1 && <Link href="/profile/#groups" className="mt-1 inline-block rounded-full border border-white/20 px-2.5 py-0.5 text-xs">👥 {circle.name} · تبديل المجموعة</Link>}
            </div>
            <span className="flex items-center gap-2 text-xs text-band-mute" title={synced ? "متزامن" : "تُعرَض آخر نسخة محفوظة"}>
              <span className={`h-2 w-2 rounded-full ${synced ? "bg-emerald-400 live-dot" : "bg-[var(--band-mute)]/50"}`} />
              {synced ? "مباشر" : "غير متصل"}
            </span>
          </div>

          <div className="mt-4">
            <p className="font-serif text-lg leading-snug text-[#f1dfa6]">السلام عليكم ورحمة الله وبركاته</p>
            <p className="font-serif text-xl leading-snug">{me.name}<Seal p={me} size={18} />{khadim(me) && <small className="ms-1.5 font-sans text-xs text-[#e3c06a]">{khadim(me)}</small>}</p>
            <button onClick={() => setCheer((c) => c + 1)} className="mt-0.5 min-h-11 text-start text-sm text-[#f1dfa6]" aria-label="عبارة أخرى">{cheerOf(me, today, cheer)}</button>
          </div>

          {(todays.length > 0 || next) && (
            <Link href="/occasions" className="lux-occ mt-5 flex items-center gap-3 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 hover:bg-white/10">
              <img src="/lux/lantern.svg" alt="" aria-hidden className="lux-lantern h-9 w-5 shrink-0" />
              <span className="min-w-0 flex-1">
              {todays.map((o) => (
                <p key={o.title} className="font-serif text-xl leading-snug">
                  <span className="me-2 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: TYPE_COLOR[o.type] }} />
                  اليوم: {o.title}
                </p>
              ))}
              {next && (
                <p className={`text-sm text-band-mute ${todays.length ? "mt-1" : ""}`}>
                  {inDaysLabel(next.inDays)}: <span className="text-band-ink">{next.title}</span>
                </p>
              )}
              </span>
            </Link>
          )}

          {grief && (
            <section aria-label="تعزية" className="grief-banner mt-5 flex items-center">
              <img src="/grief/scene.webp" alt="" className="scene" />
              <img src="/grief/curtain.svg" alt="" className="curtain -left-1.5" />
              <img src="/grief/curtain.svg" alt="" className="curtain -right-1.5 -scale-x-100" />
              <div className="relative z-[1] me-auto w-[64%] py-6 pe-0 ps-12 text-center">
                <p className="gold font-serif text-lg font-bold leading-tight">عظّم الله أجوركم</p>
                <p className="gold mt-0.5 whitespace-nowrap font-serif text-[1.3rem] font-bold leading-tight sm:text-3xl">{/وفاة/.test(grief.title) ? "ذكرى الوفاة الأليمة" : "ذكرى الاستشهاد الأليم"}</p>
                <p className="mt-1.5 text-[0.8rem] leading-snug text-[#f5ecd4]">{griefEve ? `ليلة ${grief.title}` : grief.title}</p>
                <p className="mt-0.5 whitespace-nowrap text-[0.68rem] leading-snug text-[#d8bf7a]/90">أعظم الله أجورنا وأجوركم بهذا المصاب الجلل</p>
                <p className="mt-2 flex flex-wrap justify-center gap-1.5"><span className="chip">عزاء ومواساة</span>{tappedGrief && tappedGrief.inDays > 0 && <span className="chip">{inDaysLabel(tappedGrief.inDays)}</span>}</p>
              </div>
            </section>
          )}

          {mawlid && (
            <section aria-label="تهنئة المولد" className="mawlid-banner mt-5 flex items-center gap-1 px-9 py-6 sm:px-12">
              <span className="corner right-2 top-2 -scale-x-100" /><span className="corner left-2 top-2" />
              <span className="corner bottom-2 right-2 -scale-100" /><span className="corner bottom-2 left-2 -scale-y-100" />
              {petals !== "off" && <span className={`banner-petals${petals === "fade" ? " fading" : ""}`} aria-hidden>
                {[8, 22, 37, 52, 66, 81, 93].map((l, i) => <i key={i} style={{ left: `${l}%`, animationDelay: `${-i * 1.3}s`, animationDuration: `${6 + (i % 3) * 1.5}s`, backgroundImage: `url(/mawlid/${i % 3 === 2 ? "petal-white" : "petal"}.svg)` }} />)}
              </span>}
              <img src="/mawlid/lantern.svg" alt="" className="lantern right-4" style={{ top: 18 }} />
              <img src="/mawlid/lantern.svg" alt="" className="lantern left-4" style={{ animationDelay: "1.3s", top: 18 }} />
              <div className="relative z-[1] min-w-0 flex-1 pt-2 text-center">
                <p className="gold font-serif text-xl font-bold leading-tight sm:text-2xl">{mawlidEve ? "الليلة نُبارك لكم" : "نُبارك لكم"}</p>
                <p className="gold font-serif text-[1.7rem] font-bold leading-tight sm:text-4xl">بالمولد الشريف</p>
                <p className="mt-1.5 text-[0.8rem] leading-snug text-[#fff3d6] sm:text-sm">{mawlidEve ? `ليلة ${mawlid.title}` : mawlid.title}</p>
                <p className="mt-0.5 text-[0.72rem] text-[#f1d79a]/90 sm:text-xs">أسعد الله أيامكم بالمولد المبارك</p>
                <p className="mt-2 flex flex-wrap justify-center gap-1.5">
                  <span className="chip bg-[#e9bd52] text-[#3a2a08]">مناسبة مباركة</span>
                  <span className="chip border border-[#e9bd52]/60 text-[#f1d79a]">{mawlidEve ? "ليلة المولد" : tapped && tapped.inDays > 0 ? inDaysLabel(tapped.inDays) : "عيد اليوم"}</span>
                </p>
              </div>
              <img src="/mawlid/shrine.svg" alt="" className="relative z-[1] w-[40%] max-w-[200px] shrink-0 self-center" />
            </section>
          )}

          <ul className={`mt-6 gap-2.5 ${members.length === 2 ? "grid grid-cols-2" : "flex flex-wrap"}`}>
            {members.map((m) => {
              const a = countOn(index, m.id, "ashura", today), h = countOn(index, m.id, "ahd", today), z = countOn(index, m.id, "zahra", today), l = countOn(index, m.id, "layl", today);
              return (
                <li key={m.id} aria-label={leaders.includes(m.id) ? "متصدِّر اليوم" : undefined}
                  className={`lux-member flex min-w-0 items-center gap-2 rounded-[28px] py-2 ps-1.5 pe-3 transition ${leaders.includes(m.id)
                    ? "border-2 border-[#f3c74f] bg-gradient-to-l from-[#f3c74f]/30 to-[#f3c74f]/10 shadow-[0_0_18px_rgba(243,199,79,.55)]"
                    : `border bg-white/5 ${m.id === me.id ? "border-ahd" : "border-white/15"}`}`}>
                  <span className={`lux-ring relative rounded-full ${leaders.includes(m.id) ? "ring-2 ring-[#f3c74f] ring-offset-2 ring-offset-transparent" : ""}`}>
                    <Avatar p={m} size={44} />
                  </span>
                  <div className="min-w-0 leading-tight">
                    <b className="block truncate text-[15px]">{displayName(m, me.id)}<Seal p={m} size={14} /></b>
                    {members.length > 1 && <small className="block text-xs font-semibold text-[#f1dfa6]">{fmtNum(dayScore(index, wird, m.id, today, custom, cls))} نقطة اليوم</small>}
                    {khadim(m) && <small className="block text-xs leading-snug text-[#e3c06a]">{khadim(m)}</small>}
                    <small className="mt-0.5 block text-xs leading-snug text-band-mute">
                      {a || h || z || l ? [a && "الزيارة ✓", h && "العهد ✓", z && `التسبيحة ×${fmtNum(z)}`, l && "صلاة الليل ✓"].filter(Boolean).join(" · ") : g(m, "لم يُسجِّل اليوم", "لم تُسجِّل اليوم")}
                    </small>
                  </div>
                </li>
              );
            })}
            {members.length < 2 && (
              <li className="flex min-h-[60px] items-center rounded-full border border-dashed border-white/30 px-5 text-sm text-band-mute">
                <Link href="/profile" className="underline">{G("ادعُ أهلك", "ادعي أهلكِ")} من «حسابي» برمز المجموعة</Link>
              </li>
            )}
          </ul>
        </div>
      </header>

      {error && <p role="alert" className="mx-auto mt-4 max-w-5xl rounded-xl bg-ashura/10 px-4 py-3 text-ashura">{error}</p>}

      <KaramTile />
      <section className="mx-auto max-w-5xl px-4 pt-4" aria-label="البحث عن الحكم الشرعي">
        <form action="/qa/" method="get" role="search" className="card p-4">
          <label htmlFor="hk" className="flex items-center gap-2 font-serif text-xl font-bold"><span aria-hidden>🔎</span>{G("ابحث", "ابحثي")} عن الحكم الشرعي</label>
          <div className="mt-2 flex gap-2">
            <input id="hk" name="q" type="search" required minLength={2} enterKeyHint="search" placeholder="مثلًا: صلاة المسافر، طلاء الأظافر…" className="input min-w-0 flex-1" />
            <button className="btn-solid shrink-0">بحث</button>
          </div>
          <small className="mt-1.5 block text-xs text-mute">من «منهاج الصالحين» و«المسائل المنتخبة» واستفتاءات السيد السيستاني (دام ظله) · <a href="/qa/" className="underline">تصفّح الأبواب</a></small>
        </form>
      </section>
      <AmaalTile />
      <GalleryTile />
      <QiblaTile />

      <section className="mx-auto max-w-5xl px-4 pt-8">
        <h2 className="h2">اليوم</h2>
        {/* دعاء التوسل: كل ثلاثاء، ولين فجر الأربعاء */}
        {tawassulDay && (
          <Link href="/read/tawassul" className="mt-3 flex items-center gap-4 rounded-2xl border-2 border-ahd bg-card p-4">
            <img src={royalSrc("/icons/tawassul.png", royal)} alt="" className="h-16 w-16 shrink-0 rounded-2xl shadow-md" />
            <span className="flex-1">
              <b className="block font-serif text-2xl">{tawassulNight ? "الليلة ليلة الأربعاء" : "اليوم الثلاثاء: دعاء التوسل"}</b>
              <small className="text-mute">{tawassulDone ? `✓ ${G("قرأتَ دعاء التوسل هذا الأسبوع، ولك", "قرأتِ دعاء التوسل هذا الأسبوع، ولكِ")} ${fmtNum(POINTS.tawassul)} نقطة` : `يُستحَبّ فيها دعاء التوسل، ${G("اقرأه ولك", "اقرئيه ولكِ")} ${fmtNum(POINTS.tawassul)} نقطة`}</small>
            </span>
            <span className="text-ahd" aria-hidden>←</span>
          </Link>
        )}
        <LessonToday today={today} />
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {KINDS.map((k) => <TodayCard key={k.kind} {...k} color={COLOR[k.kind]} />)}
        </div>
        <nav className="mt-4 flex flex-wrap items-center gap-2 text-sm" aria-label="الأدعية والزيارات">
          <span className="text-mute">📖 {G("اقرأ", "اقرئي")}:</span>
          {READ_SLUGS.map((s) => (
            <Link key={s} href={`/read/${s}`} className="inline-flex min-h-11 items-center rounded-full border border-line bg-card px-4">{TEXTS[s].title}</Link>
          ))}
        </nav>
      </section>

      <section className="mx-auto max-w-5xl px-4 pt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="h2">أربعينُنا</h2>
          <p className="text-sm text-mute">
            {cycleOver ? "اكتملت الأربعون، ابدؤوا أربعينَ جديدةً من صفحة الحساب" : `اليوم ${fmtNum(dayN)} من ٤٠ · بدأت ${fmtDay(settings.cycleStart, { day: "numeric", month: "long" })}`}
          </p>
        </div>
        <p className="mt-2 font-serif text-2xl">
          قرأنا معًا <b style={{ color: COLOR.ashura }}>{fmtNum(sum("ashura"))}</b> زيارة عاشوراء و
          <b style={{ color: COLOR.ahd }}>{fmtNum(sum("ahd"))}</b> دعاء عهد.
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {KINDS.filter((k) => k.kind === "ashura" || k.kind === "ahd").map((k) => (
            <div key={k.kind} className="card p-5 text-center">
              <h3 className="font-serif text-2xl font-bold">{k.title}</h3>
              <BeadRing kind={k.kind} color={COLOR[k.kind]} start={settings.cycleStart} today={today} index={index} memberIds={pair.map((m) => m.id)} label={k.title} />
            </div>
          ))}
        </div>
        {pair.length === 2 && <p className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm text-mute">
          {pair.map((m, i) => (
            <span key={m.id}>
              <span className="me-1.5 inline-block h-3 w-3 rounded-full bg-ink align-[-1px]" style={{ opacity: i ? 0.6 : 1 }} />
              {i ? "النصف الأيسر" : "النصف الأيمن"}: {displayName(m, me.id)}
            </span>
          ))}
        </p>}
      </section>

      <section className="mx-auto max-w-5xl px-4 pt-10">
        <h2 className="h2">حسابنا</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {members.map((m) => (
            <div key={m.id} className="card p-5">
              <div className="mb-3 flex items-center gap-3">
                <Avatar p={m} size={44} />
                <b className="text-lg">{displayName(m, me.id)}</b>
              </div>
              <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5">
                {KINDS.map((k) => {
                  const t = totals(index, m.id, k.kind);
                  return [
                    <dt key={k.kind + "t"} className="text-mute">{k.title}</dt>,
                    <dd key={k.kind + "v"} className="text-start font-semibold tabular-nums">{fmtNum(t.times)} مرة</dd>,
                    <dt key={k.kind + "s"} className="text-mute">أيام متتالية</dt>,
                    <dd key={k.kind + "sv"} className="text-start font-semibold tabular-nums" style={{ color: COLOR[k.kind] }}>{fmtNum(streak(index, m.id, k.kind))}</dd>,
                  ];
                })}
                {(() => {
                  const d = darsTotal(m.id);
                  return [
                    <dt key="dars" className="text-mute">الدرس الديني</dt>,
                    <dd key="darsv" className="text-start font-semibold tabular-nums text-ahd">{fmtNum(d.sum)} نقطة</dd>,
                    <dd key="darsd" className="col-span-2 -mt-1 text-xs text-mute">اختبارات {fmtNum(d.f)} · تمارين {fmtNum(d.t)}</dd>,
                  ];
                })()}
              </dl>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pt-10 pb-6">
        <h2 className="h2">آخر أسبوعين</h2>
        <div className="mt-3 overflow-x-auto rounded-2xl border border-line" tabIndex={0} role="region" aria-label="الجدول (يمكن تمريره أفقيًا)">
          <table className="w-full border-collapse bg-card text-center text-sm">
            <thead>
              <tr className="text-mute">
                <th className="px-3 py-2.5 text-start font-medium">اليوم</th>
                {pair.map((m) => KINDS.map((k) => (
                  <th key={m.id + k.kind} className="px-3 py-2.5 font-medium whitespace-nowrap">{pair.length > 1 && `${displayName(m, me.id)} · `}{k.kind === "ashura" ? "زيارة" : k.kind === "ahd" ? "عهد" : k.kind === "layl" ? "صلاة الليل" : "تسبيحة"}</th>
                )))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 14 }, (_, i) => addDays(today, -i)).map((d, i) => (
                <tr key={d} className="border-t border-line">
                  <td className="px-3 py-2 text-start whitespace-nowrap">{i === 0 ? "اليوم" : fmtDay(d)}</td>
                  {pair.map((m) => KINDS.map((k) => {
                    const c = countOn(index, m.id, k.kind, d);
                    return (
                      <td key={m.id + k.kind} className="px-3 py-2 font-semibold" style={{ color: c ? COLOR[k.kind] : "var(--mute)" }}>
                        {c ? (c > 1 ? `✓×${fmtNum(c)}` : "✓") : "·"}
                      </td>
                    );
                  }))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
