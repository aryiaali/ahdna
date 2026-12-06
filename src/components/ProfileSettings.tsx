"use client";

import { useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useCircle } from "./CircleProvider";
import Avatar, { displayName } from "./Avatar";
import { todayKey } from "@/lib/dates";

/** قص مربع وتصغير لـ 512px قبل الرفع */
async function squareJpeg(file: File, size = 512): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const s = Math.min(bmp.width, bmp.height);
  const c = document.createElement("canvas");
  c.width = c.height = size;
  c.getContext("2d")!.drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, size, size);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/jpeg", 0.85));
}

export default function ProfileSettings() {
  const supabase = createClient();
  const router = useRouter();
  const invite = useSearchParams().get("invite");
  const { me, circle, members, updateProfile, setCircle } = useCircle();
  const [name, setName] = useState(me.display_name);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    try { await updateProfile({ display_name: name.trim() }); setMsg("تم حفظ الاسم"); }
    catch { setMsg("تعذّر الحفظ"); }
  }

  async function upload(f: File) {
    setBusy(true); setMsg("جاري رفع الصورة…");
    try {
      const blob = await squareJpeg(f);
      const path = `${me.id}/avatar.jpg`;
      const { error } = await supabase.storage.from("avatars").upload(path, blob, { upsert: true, contentType: "image/jpeg", cacheControl: "3600" });
      if (error) throw error;
      await updateProfile({ avatar_path: path });
      setMsg("تم تحديث الصورة");
    } catch { setMsg("تعذّر رفع الصورة، جرّب صورة ثانية"); }
    setBusy(false);
  }

  async function removePhoto() {
    setBusy(true);
    await supabase.storage.from("avatars").remove([`${me.id}/avatar.jpg`]);
    await updateProfile({ avatar_path: null }).catch(() => {});
    setBusy(false); setMsg("تم حذف الصورة");
  }

  async function copyCode() {
    const text = `انضم لحلقتنا في «عهدنا» بالكود: ${circle.invite_code}\n${location.origin}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    } catch {}
  }

  async function restart() {
    const { error } = await supabase.rpc("restart_cycle", { p_start: todayKey() });
    if (!error) { setCircle({ ...circle, cycle_start: todayKey() }); setMsg("بدأت أربعين جديدة من اليوم"); }
  }

  async function leave() {
    await supabase.rpc("leave_circle");
    router.replace("/onboarding"); router.refresh();
  }

  async function signOut() {
    await supabase.auth.signOut();
    router.replace("/login"); router.refresh();
  }

  const partnerMissing = members.length < circle.max_members;

  return (
    <main className="mx-auto grid max-w-xl gap-6 px-4 pt-[calc(24px+env(safe-area-inset-top))]">
      <h1 className="h2">حسابي</h1>

      <section className="card grid gap-4 p-5">
        <div className="flex items-center gap-4">
          <Avatar p={me} size={88} />
          <div className="flex flex-wrap gap-2">
            <button className="btn" onClick={() => fileRef.current?.click()} disabled={busy}>تغيير الصورة</button>
            {me.avatar_path && <button className="btn text-mute" onClick={removePhoto} disabled={busy}>حذف</button>}
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
          </div>
        </div>
        <form onSubmit={saveName} className="grid gap-2">
          <label htmlFor="nm" className="text-sm">الاسم</label>
          <div className="flex gap-2">
            <input id="nm" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} />
            <button className="btn-solid shrink-0" disabled={!name.trim() || name === me.display_name}>حفظ</button>
          </div>
        </form>
        {msg && <p role="status" className="text-sm text-mute">{msg}</p>}
      </section>

      <section className={`card grid gap-3 p-5 ${invite && partnerMissing ? "ring-2 ring-ahd" : ""}`}>
        <h2 className="font-serif text-2xl font-bold">حلقتنا</h2>
        <ul className="grid gap-2">
          {members.map((m) => (
            <li key={m.id} className="flex items-center gap-3"><Avatar p={m} size={36} /> {displayName(m, me.id)}</li>
          ))}
        </ul>
        {partnerMissing && (
          <>
            <p className="text-sm text-mute">أرسل هذا الكود لشريكك، يسجّل حساب ويكتبه في صفحة «عندي كود».</p>
            <div className="flex items-center gap-2">
              <code dir="ltr" className="flex-1 rounded-xl bg-empty py-3 text-center font-mono text-2xl tracking-[.35em]">{circle.invite_code}</code>
              <button className="btn" onClick={copyCode}>{copied ? "تم النسخ" : "مشاركة"}</button>
            </div>
          </>
        )}
        <button className="btn" onClick={restart}>ابدأ أربعين جديدة من اليوم</button>
      </section>

      <section className="grid gap-2 pb-6">
        <button className="btn" onClick={signOut}>تسجيل الخروج</button>
        {!confirmLeave
          ? <button className="btn text-ashura" onClick={() => setConfirmLeave(true)}>مغادرة الحلقة</button>
          : (
            <div className="card grid gap-2 p-4">
              <p className="text-sm">بتنحذف قراءاتك من هذي الحلقة. متأكد؟</p>
              <div className="flex gap-2">
                <button className="btn flex-1 border-ashura text-ashura" onClick={leave}>نعم، غادر</button>
                <button className="btn flex-1" onClick={() => setConfirmLeave(false)}>إلغاء</button>
              </div>
            </div>
          )}
      </section>
    </main>
  );
}
