"use client";

import { useG } from "./useG";
import { AGES, khadim } from "@/lib/gender";
import { useEffect, useRef, useState } from "react";
import { useApp, SignOutButton } from "./AppData";
import Seal from "./Seal";
import Avatar, { displayName } from "./Avatar";
import ReminderSettings from "./ReminderSettings";
import { setPalette, usePalette } from "./OccasionMood";
import { fmtDay, fmtNum, todayKey } from "@/lib/dates";
import { inviteLink, MAX_MEMBERS } from "@/lib/circle";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { isNative } from "@/lib/nativeAuth";

/**
 * يقص الصورة مربعة ويصغّرها لـ 256px ويرجعها data URL.
 * تنحفظ داخل مستند المستخدم في Firestore، فما نحتاج Firebase Storage (اللي يتطلب خطة مدفوعة).
 */
async function toAvatarDataUrl(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const s = Math.min(bmp.width, bmp.height);
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  c.getContext("2d")!.drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, 256, 256);
  for (const q of [0.82, 0.7, 0.55]) {
    const url = c.toDataURL("image/jpeg", q);
    if (url.length < 190_000) return url;
  }
  throw new Error("too large");
}

export default function ProfileSettings() {
  const G = useG();
  const { me, members, circle, settings, updateProfile, updateSettings, leave, circles, switchTo, addGroup } = useApp();
  const [group, setGroup] = useState(circle.name);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [native, setNative] = useState(false);
  useEffect(() => setNative(isNative()), []);
  const [name, setName] = useState(me.name);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function run(label: string, fn: () => Promise<void>) {
    setBusy(true);
    try { await fn(); setMsg(label); } catch { setMsg("لم يُحفَظ، حاوِل مرةً أخرى"); }
    setBusy(false);
  }

  return (
    <main className="mx-auto grid max-w-xl gap-6 px-4 pt-[calc(24px+env(safe-area-inset-top))]">
      <h1 className="h2">حسابي</h1>

      <section className="card grid gap-4 p-5">
        <div className="flex items-center gap-4">
          <Avatar p={me} size={88} />
          <div className="flex flex-wrap gap-2">
            <button className="btn" onClick={() => fileRef.current?.click()} disabled={busy}>تغيير الصورة</button>
            {me.photo && <button className="btn text-mute" onClick={() => run("تم حذف الصورة", () => updateProfile({ photo: null }))} disabled={busy}>حذف</button>}
            <input ref={fileRef} type="file" accept="image/*" hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) run("تم تحديث الصورة", async () => updateProfile({ photo: await toAvatarDataUrl(f) }));
              }} />
          </div>
        </div>
        <form className="grid gap-2" onSubmit={(e) => { e.preventDefault(); run("تم حفظ الاسم", () => updateProfile({ name: name.trim() })); }}>
          <label htmlFor="nm" className="text-sm">{G("الاسم الذي تراه مجموعتك", "الاسم الذي تراه مجموعتكِ")}</label>
          <div className="flex gap-2">
            <input id="nm" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} />
            <button className="btn-solid shrink-0" disabled={busy || !name.trim() || name.trim() === me.name}>حفظ</button>
          </div>
        </form>
        <div className="grid gap-2">
          <p className="text-sm">اللقب (وعلى حسبه صيغة الكلام)</p>
          <div className="grid grid-cols-2 gap-2">
            {([["m", "خادم أهل البيت"], ["f", "خادمة أهل البيت"]] as const).map(([v, t]) => (
              <button key={v} disabled={busy} onClick={() => run("تم حفظ اللقب", () => updateProfile({ gender: v }))}
                className={`rounded-xl border px-3 py-2.5 text-sm ${me.gender === v ? "border-ahd bg-ahd/15 font-bold text-ahd" : "border-line"}`}>{t} عليهم السلام</button>
            ))}
          </div>
        </div>
        <div className="grid gap-2">
          <p className="text-sm">الفئة العمرية (لون علامة التوثيق بجانب الاسم)</p>
          <div className="grid grid-cols-2 gap-2">
            {AGES.map((a) => (
              <button key={a.v} disabled={busy} onClick={() => run("تم حفظ الفئة العمرية", () => updateProfile({ age: a.v }))}
                className={`flex items-center justify-between gap-1 rounded-xl border px-3 py-2.5 text-start text-sm ${me.age === a.v ? "border-ahd bg-ahd/15 font-bold text-ahd" : "border-line"}`}>
                <span>{a.v === "c" ? G("طفل (أقل من ١٣)", "طفلة (أقل من ١٣)") : a.t}</span>
                <Seal p={{ ...me, gender: me.gender ?? "m", age: a.v }} />
              </button>
            ))}
          </div>
        </div>
        {msg && <p role="status" className="text-sm text-mute">{msg}</p>}
      </section>

      {/* إشعارات الويب ما تشتغل داخل تطبيق الجوال (بتنضاف إشعارات خاصة فيه بعدين) */}
      <PaletteSection />

      {!native && <ReminderSettings />}

      <section className="card grid gap-4 p-5">
        <h2 className="font-serif text-2xl font-bold">{circles.length > 1 ? `مجموعة «${circle.name}»` : "مجموعتنا"}</h2>
        <form className="grid gap-2" onSubmit={(e) => { e.preventDefault(); run("تم حفظ اسم المجموعة", () => updateSettings({ name: group.trim() })); }}>
          <label htmlFor="gn" className="text-sm">اسم المجموعة</label>
          <div className="flex gap-2">
            <input id="gn" className="input" value={group} onChange={(e) => setGroup(e.target.value)} maxLength={40} />
            <button className="btn-solid shrink-0" disabled={busy || !group.trim() || group.trim() === circle.name}>حفظ</button>
          </div>
        </form>
        <ul className="grid gap-2">
          {members.map((m) => (
            <li key={m.id} className="flex items-center gap-3"><Avatar p={m} size={36} /> <span>{displayName(m, me.id)}<Seal p={m} />{khadim(m) && <small className="block text-xs text-ahd">{khadim(m)}</small>}</span></li>
          ))}
        </ul>
        {members.length < MAX_MEMBERS ? (
          <div className="grid gap-2 rounded-2xl bg-empty/50 p-4">
            <p className="text-sm">{G("ادعُ أهلك", "ادعي أهلكِ")} (حتى {fmtNum(MAX_MEMBERS)} أشخاص): يفتحون التطبيق، ويدخلون بحساب Google، ثم يكتبون الرمز:</p>
            <p dir="ltr" className="select-all text-center font-mono text-3xl font-bold tracking-[.3em]">{circle.code}</p>
            <Invite code={circle.code} name={circle.name} />
          </div>
        ) : <p className="text-sm text-mute">المجموعة مكتملة ({fmtNum(MAX_MEMBERS)} أشخاص).</p>}
        {!confirmLeave
          ? <button className="btn text-mute" onClick={() => setConfirmLeave(true)}>مغادرة المجموعة</button>
          : (
            <div className="grid gap-2 rounded-2xl border border-ashura/40 p-3">
              <p className="text-sm">{G("هل أنت متأكِّد؟ تبقى قراءاتك في المجموعة، ويمكنك العودة إليها بالرمز نفسه.", "هل أنتِ متأكِّدة؟ تبقى قراءاتكِ في المجموعة، ويمكنكِ العودة إليها بالرمز نفسه.")}</p>
              <div className="flex gap-2">
                <button className="btn-solid flex-1" disabled={busy} onClick={() => run(G("غادرتَ المجموعة", "غادرتِ المجموعة"), leave)}>{G("نعم، غادِر", "نعم، غادِري")}</button>
                <button className="btn flex-1" onClick={() => setConfirmLeave(false)}>إلغاء</button>
              </div>
            </div>
          )}
      </section>

      <MyGroups current={circle.id} circles={circles} switchTo={switchTo} addGroup={addGroup} />

      {!native && <GetApp />}

      <section className="card grid gap-3 p-5">
        <h2 className="font-serif text-2xl font-bold">الأربعون</h2>
        <p className="text-sm text-mute">بدأت الأربعون الحالية {fmtDay(settings.cycleStart, { weekday: "long", day: "numeric", month: "long" })}. وتبقى القراءات السابقة محفوظة.</p>
        {!confirmRestart
          ? <button className="btn" onClick={() => setConfirmRestart(true)}>ابدأ أربعينَ جديدةً من اليوم</button>
          : (
            <div className="flex gap-2">
              <button className="btn-solid flex-1" disabled={busy}
                onClick={() => run("بدأت أربعونَ جديدةٌ من اليوم", async () => { await updateSettings({ cycleStart: todayKey() }); setConfirmRestart(false); })}>
                نعم، ابدأ من اليوم
              </button>
              <button className="btn flex-1" onClick={() => setConfirmRestart(false)}>إلغاء</button>
            </div>
          )}
      </section>

      <div className="pb-6">
        <SignOutButton className="btn w-full" />
        <p className="mt-4 text-center text-xs text-mute">عهدنا نسخة تجريبية خاصة · © ٢٠٢٦ جميع الحقوق محفوظة</p>
      </div>
    </main>
  );
}

function Invite({ code, name }: { code: string; name: string }) {
  const [done, setDone] = useState("");
  const link = inviteLink(code);
  const text = `انضمّ إلينا في «${name}» على تطبيق عهدنا 🤍\nرمز المجموعة: ${code}\n${link}`;
  async function share() {
    try {
      if (navigator.share) { await navigator.share({ title: "عهدنا", text }); return; }
      await navigator.clipboard.writeText(text); setDone("نُسِخ ✓");
    } catch { /* سكّر نافذة المشاركة */ }
  }
  return (
    <div className="flex gap-2">
      <button className="btn-solid flex-1" onClick={share}>أرسِل الدعوة</button>
      <button className="btn flex-1" onClick={async () => { try { await navigator.clipboard.writeText(link); setDone("نُسِخ ✓"); } catch {} }}>{done || "انسخ الرابط"}</button>
    </div>
  );
}

/** تثبيت الموقع كتطبيق على الجوال (بدون متجر) */
function GetApp() {
  const G = useG();
  return (
    <section className="card grid gap-3 p-5">
      <h2 className="font-serif text-2xl font-bold">ثبِّت «عهدنا» على هاتفك</h2>
      <div className="grid gap-1 rounded-2xl bg-empty/50 p-4">
        <b>آيفون</b>
        <p className="text-sm">{G("افتح", "افتحي")} الموقع في <b>Safari</b> ← زر المشاركة (المربع والسهم) ← <b>«إضافة إلى الشاشة الرئيسية»</b>.</p>
      </div>
      <div className="grid gap-1 rounded-2xl bg-empty/50 p-4">
        <b>أندرويد</b>
        <p className="text-sm">{G("افتح", "افتحي")} الموقع في <b>Chrome</b> ← القائمة (⋮) ← <b>«تثبيت التطبيق»</b> أو «إضافة إلى الشاشة الرئيسية».</p>
      </div>
      <p className="text-sm text-mute">{G("تظهر لك", "تظهر لكِ")} أيقونة «عهدنا»، ويُفتَح بشاشةٍ كاملة كأيِّ تطبيق.</p>
    </section>
  );
}

/** كل مجموعاتي: أفتح أي وحدة، أو أسوي/أنضم لمجموعة جديدة */
function MyGroups({ current, circles, switchTo, addGroup }: { current: string; circles: string[]; switchTo: (c: string) => Promise<void>; addGroup: () => void }) {
  const G = useG();
  const [names, setNames] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState("");
  useEffect(() => {
    circles.forEach((c) => getDoc(doc(db, "circles", c)).then((d) => setNames((p) => ({ ...p, [c]: String(d.get("name") ?? "مجموعة") }))).catch(() => {}));
  }, [circles.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section id="groups" className="card grid gap-3 p-5">
      <h2 className="font-serif text-2xl font-bold">مجموعاتي</h2>
      <p className="text-sm text-mute">{G("يمكنك أن تكون في أكثر من مجموعة، وأيُّ عبادةٍ تسجِّلها تُحسَب في مجموعاتك كلِّها.", "يمكنكِ أن تكوني في أكثر من مجموعة، وأيُّ عبادةٍ تسجِّلينها تُحسَب في مجموعاتكِ كلِّها.")}</p>
      {circles.length > 1 && (
        <ul className="grid gap-2">
          {circles.map((c) => (
            <li key={c}>
              <button disabled={c === current || !!busy} onClick={async () => { setBusy(c); try { await switchTo(c); } finally { setBusy(""); } }}
                className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-start ${c === current ? "border-ahd bg-ahd/10" : "border-line"}`}>
                <b>{names[c] ?? "…"}</b>
                <small className="text-mute">{c === current ? "مفتوحة الآن ✓" : busy === c ? "لحظة…" : "افتحها ←"}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
      <button className="btn-solid w-full" onClick={addGroup}>＋ مجموعة جديدة أو انضمّ برمز</button>
    </section>
  );
}

/** ألوان التطبيق: الأخضر الأصلي أو الألوان الملكية (تنحفظ على هذا الجهاز) */
function PaletteSection() {
  const p = usePalette();
  const opts = [
    { v: "green" as const, t: "الأخضر الأصلي", c: ["#0b241d", "#12352b", "#dbb65c", "#f2ebd8"] },
    { v: "royal" as const, t: "الألوان الملكية", c: ["#2b0b0e", "#4a0e17", "#c59b27", "#8b4513", "#111113", "#e6d5b8"] },
  ];
  return (
    <section className="card grid gap-3 p-5" aria-labelledby="pal-t">
      <h2 id="pal-t" className="font-serif text-2xl font-bold">ألوان التطبيق</h2>
      <div className="grid grid-cols-2 gap-2">
        {opts.map((o) => (
          <button key={o.v} onClick={() => setPalette(o.v)} aria-pressed={p === o.v}
            className={`grid gap-2 rounded-xl border px-3 py-3 text-sm ${p === o.v ? "border-ahd bg-ahd/15 font-bold text-ahd" : "border-line"}`}>
            <span className="flex justify-center gap-1" aria-hidden>{o.c.map((c) => <i key={c} className="h-5 w-5 rounded-full border border-white/25" style={{ background: c }} />)}</span>
            {o.t}
          </button>
        ))}
      </div>
      <p className="text-xs text-mute">في أيام المناسبات (المواليد والوفيات) يلبس التطبيق ثيم المناسبة مثل العادة. الاختيار ينحفظ على هذا الجهاز.</p>
    </section>
  );
}
