"use client";

import { useRef, useState } from "react";
import { useApp, SignOutButton } from "./AppData";
import Avatar, { displayName } from "./Avatar";
import ReminderSettings from "./ReminderSettings";
import { fmtDay, todayKey } from "@/lib/dates";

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
  const { me, members, settings, updateProfile, updateSettings } = useApp();
  const [name, setName] = useState(me.name);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function run(label: string, fn: () => Promise<void>) {
    setBusy(true);
    try { await fn(); setMsg(label); } catch { setMsg("ما انحفظ، حاول مرة ثانية"); }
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
          <label htmlFor="nm" className="text-sm">الاسم اللي يشوفه شريكك</label>
          <div className="flex gap-2">
            <input id="nm" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} />
            <button className="btn-solid shrink-0" disabled={busy || !name.trim() || name.trim() === me.name}>حفظ</button>
          </div>
        </form>
        {msg && <p role="status" className="text-sm text-mute">{msg}</p>}
      </section>

      <ReminderSettings />

      <section className="card grid gap-3 p-5">
        <h2 className="font-serif text-2xl font-bold">احنا</h2>
        <ul className="grid gap-2">
          {members.map((m) => (
            <li key={m.id} className="flex items-center gap-3"><Avatar p={m} size={36} /> {displayName(m, me.id)}</li>
          ))}
        </ul>
        {members.length < 2 && (
          <p className="text-sm text-mute">أرسل رابط التطبيق لشريكك، ويدخل بحساب Google اللي إيميله مكتوب في قواعد الحماية.</p>
        )}
      </section>

      <section className="card grid gap-3 p-5">
        <h2 className="font-serif text-2xl font-bold">الأربعين</h2>
        <p className="text-sm text-mute">الأربعين الحالية بدأت {fmtDay(settings.cycleStart, { weekday: "long", day: "numeric", month: "long" })}. القراءات القديمة تبقى محفوظة.</p>
        {!confirmRestart
          ? <button className="btn" onClick={() => setConfirmRestart(true)}>ابدأ أربعين جديدة من اليوم</button>
          : (
            <div className="flex gap-2">
              <button className="btn-solid flex-1" disabled={busy}
                onClick={() => run("بدأت أربعين جديدة من اليوم", async () => { await updateSettings({ cycleStart: todayKey() }); setConfirmRestart(false); })}>
                نعم، ابدأ من اليوم
              </button>
              <button className="btn flex-1" onClick={() => setConfirmRestart(false)}>إلغاء</button>
            </div>
          )}
      </section>

      <div className="pb-6"><SignOutButton className="btn w-full" /></div>
    </main>
  );
}
