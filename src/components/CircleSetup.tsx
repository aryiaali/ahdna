"use client";

import { useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { createCircle, joinCircle, MAX_MEMBERS, normalizeCode } from "@/lib/circle";
import { fmtNum } from "@/lib/dates";
import { SignOutButton } from "./AppData";

/** أول دخول: اسمك، وبعدين تسوي مجموعة أو تنضم لمجموعة بكود */
export default function CircleSetup({ user, prev = [], onDone, onCancel }: { user: User; prev?: string[]; onDone: (cid: string) => void; onCancel?: () => void }) {
  const [name, setName] = useState((user.displayName ?? "").split(" ")[0].slice(0, 30));
  // نسخة تجريبية بالدعوة: اللي مو في أي مجموعة ينضم بكود بس
  const invited = prev.length > 0;
  const [mode, setMode] = useState<"join" | "create">(invited ? "create" : "join");
  const [code, setCode] = useState("");
  const [group, setGroup] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  // رابط الدعوة: ?join=CODE
  useEffect(() => {
    const j = new URLSearchParams(location.search).get("join");
    if (j) { setCode(normalizeCode(j)); setMode("join"); }
  }, []);

  async function go(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) { setErr("اكتب اسمك"); return; }
    setBusy(true); setErr("");
    try {
      if (mode === "create") { onDone(await createCircle(user.uid, name, group.trim() || `مجموعة ${name.trim()}`, prev)); return; }
      else {
        const r = await joinCircle(user.uid, code, name, prev);
        if (!r.ok) setErr(r.error === "not-found" ? "الكود غلط، تأكد منه" : r.error === "full" ? `المجموعة مكتملة (${fmtNum(MAX_MEMBERS)} أشخاص)` : "ما قدرنا ننضم، حاول مرة ثانية");
        else { if (location.search.includes("join")) history.replaceState(null, "", location.pathname); onDone(r.cid); return; }
      }
    } catch { setErr("صار خطأ، حاول مرة ثانية"); }
    setBusy(false);
  }

  const tab = (m: typeof mode, label: string) => (
    <button type="button" onClick={() => { setMode(m); setErr(""); }} aria-pressed={mode === m}
      className={`flex-1 rounded-xl py-2.5 font-medium transition ${mode === m ? "bg-card text-ink shadow" : "text-band-mute"}`}>{label}</button>
  );
  const input = "input border-white/20 bg-white/10 text-band-ink placeholder:text-band-mute";

  return (
    <main className="grid min-h-dvh place-items-center bg-band px-4 py-10 text-band-ink">
      <form onSubmit={go} className="w-full max-w-sm text-center">
        <h1 className="font-serif text-5xl font-bold">{onCancel ? "مجموعة ثانية" : "أهلاً 🤍"}</h1>
        <p className="mt-2 text-band-mute">
          {onCancel ? "سوِّ مجموعة جديدة وادعُ لها ناس، أو انضم لمجموعة بكودها. تبقى في مجموعاتك كلها، وعباداتك تنحسب فيها كلها."
            : <>عهدنا يجمعك مع أهلك وأحبابك: كل مجموعة لها جدولها ومنصتها ورسائلها، لين {fmtNum(MAX_MEMBERS)} أشخاص.</>}
        </p>

        <label className="mt-8 grid gap-1.5 text-start text-sm">اسمك (يشوفه أفراد مجموعتك)
          <input className={input} value={name} maxLength={30} onChange={(e) => setName(e.target.value)} required />
        </label>

        {invited ? <div className="mt-6 flex gap-1 rounded-2xl bg-white/10 p-1">{tab("create", "مجموعة جديدة")}{tab("join", "عندي كود")}</div>
          : <p className="mt-6 rounded-2xl bg-white/10 px-4 py-3 text-sm">عهدنا نسخة تجريبية خاصة، الدخول بدعوة بس. اطلب كود الدعوة من أحد في المجموعة.</p>}

        {mode === "create" ? (
          <label className="mt-4 grid gap-1.5 text-start text-sm">اسم المجموعة
            <input className={input} value={group} maxLength={40} placeholder="مثلاً: بيتنا، أهل الخير" onChange={(e) => setGroup(e.target.value)} />
          </label>
        ) : (
          <label className="mt-4 grid gap-1.5 text-start text-sm">كود الدعوة
            <input className={`${input} text-center font-mono text-2xl tracking-[.3em]`} dir="ltr" value={code} placeholder="ABC234" autoCapitalize="characters" autoComplete="off"
              onChange={(e) => setCode(normalizeCode(e.target.value))} />
            <small className="text-band-mute">خذه من أي أحد في المجموعة (من صفحة «حسابي»)</small>
          </label>
        )}

        <button disabled={busy || (mode === "join" && code.length !== 6)}
          className="mt-6 min-h-13 w-full rounded-2xl bg-card text-lg font-bold text-ink shadow-lg transition active:scale-[.98] disabled:opacity-60">
          {busy ? "لحظة…" : mode === "create" ? "سوِّ المجموعة" : "انضم"}
        </button>
        {err && <p role="alert" className="mt-4 text-sm text-[#ffb3bd]">{err}</p>}
        {onCancel ? <button type="button" onClick={onCancel} className="mt-8 text-sm text-band-mute underline">رجوع لمجموعتي</button>
          : <SignOutButton className="mt-8 text-sm text-band-mute underline" />}
      </form>
    </main>
  );
}
