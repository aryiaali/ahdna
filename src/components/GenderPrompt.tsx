"use client";

import { useState } from "react";
import { useApp } from "./AppData";
import Seal from "./Seal";
import { AGES } from "@/lib/gender";
import type { AgeGroup } from "@/lib/types";

/** أول ما يدخل: ذكر أو أنثى، وبعدها الفئة العمرية (للقب وصيغة الكلام ولون علامة التوثيق) */
export default function GenderPrompt() {
  const { me, updateProfile } = useApp();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  if (me.gender && me.age) return null;
  const save = async (patch: { gender?: "m" | "f"; age?: AgeGroup }) => {
    setBusy(true); setErr("");
    try { await updateProfile(patch); } catch { setErr("لم يُحفَظ الاختيار، حاوِل مرةً أخرى"); }
    setBusy(false);
  };
  const f = me.gender === "f";
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="gp-t" className="fixed inset-0 z-[70] grid place-items-center bg-black/60 p-5 backdrop-blur-sm">
      <div className="dars w-full max-w-sm !px-6 py-7 text-center">
        <p className="text-4xl" aria-hidden>🤍</p>
        {!me.gender ? (
          <>
            <h2 id="gp-t" className="dars-gold mt-2 font-serif text-3xl font-bold">السلام عليكم ورحمة الله وبركاته</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#f3ead2]/85">يُرجى اختيار اللقب، وعلى حسبه تظهر صيغة الكلام في التطبيق</p>
            <div className="mt-6 grid gap-3">
              {([["m", "خادم أهل البيت عليهم السلام", "ذكر"], ["f", "خادمة أهل البيت عليهم السلام", "أنثى"]] as const).map(([v, t, s]) => (
                <button key={v} disabled={busy} onClick={() => save({ gender: v })} className="rounded-2xl border border-[#d4af5a]/70 bg-[#123d2f] px-4 py-4 text-start">
                  <b className="block font-serif text-xl text-[#f1dfa6]">{t}</b>
                  <small className="text-[#f3ead2]/70">{s}</small>
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <h2 id="gp-t" className="dars-gold mt-2 font-serif text-3xl font-bold">{f ? "اختاري فئتكِ العمرية" : "اختر فئتك العمرية"}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#f3ead2]/85">{f ? "يظهر بجانب اسمكِ علامة توثيق بلونٍ حسب العمر" : "يظهر بجانب اسمك علامة توثيق بلونٍ حسب العمر"}</p>
            <div className="mt-5 grid gap-2">
              {AGES.map((a) => (
                <button key={a.v} disabled={busy} onClick={() => save({ age: a.v })} className="flex items-center justify-between rounded-2xl border border-[#d4af5a]/60 bg-[#123d2f] px-4 py-3 text-start">
                  <b className="text-[#f1dfa6]">{a.v === "c" ? (f ? "طفلة (أقل من ١٣)" : "طفل (أقل من ١٣)") : a.t}</b>
                  <Seal p={{ ...me, age: a.v }} size={22} />
                </button>
              ))}
            </div>
          </>
        )}
        {err && <p role="alert" className="mt-3 text-sm text-ashura">{err}</p>}
        <p className="mt-4 text-xs text-[#f3ead2]/60">يمكن تغييره لاحقًا من «حسابي»</p>
      </div>
    </div>
  );
}
