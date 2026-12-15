"use client";

import { useState } from "react";
import { useApp } from "./AppData";

/** أول ما يدخل: ذكر أو أنثى؟ عشان اللقب (خادم / خادمة أهل البيت عليهم السلام) وصيغة الكلام */
export default function GenderPrompt() {
  const { me, updateProfile } = useApp();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  if (me.gender) return null;
  const pick = async (gender: "m" | "f") => {
    setBusy(true); setErr("");
    try { await updateProfile({ gender }); } catch { setErr("لم يُحفَظ الاختيار، حاوِل مرةً أخرى"); setBusy(false); }
  };
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="gp-t" className="fixed inset-0 z-[70] grid place-items-center bg-black/60 p-5 backdrop-blur-sm">
      <div className="dars w-full max-w-sm !px-6 py-7 text-center">
        <p className="text-4xl" aria-hidden>🤍</p>
        <h2 id="gp-t" className="dars-gold mt-2 font-serif text-3xl font-bold">أهلًا بك في عهدنا</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#f3ead2]/85">يُرجى اختيار اللقب، وعلى حسبه تظهر صيغة الكلام في التطبيق</p>
        <div className="mt-6 grid gap-3">
          <button disabled={busy} onClick={() => pick("m")} className="rounded-2xl border border-[#d4af5a]/70 bg-[#123d2f] px-4 py-4 text-start">
            <b className="block font-serif text-xl text-[#f1dfa6]">خادم أهل البيت عليهم السلام</b>
            <small className="text-[#f3ead2]/70">ذكر</small>
          </button>
          <button disabled={busy} onClick={() => pick("f")} className="rounded-2xl border border-[#d4af5a]/70 bg-[#123d2f] px-4 py-4 text-start">
            <b className="block font-serif text-xl text-[#f1dfa6]">خادمة أهل البيت عليهم السلام</b>
            <small className="text-[#f3ead2]/70">أنثى</small>
          </button>
        </div>
        {err && <p role="alert" className="mt-3 text-sm text-ashura">{err}</p>}
        <p className="mt-4 text-xs text-[#f3ead2]/60">يمكن تغييره لاحقًا من «حسابي»</p>
      </div>
    </div>
  );
}
