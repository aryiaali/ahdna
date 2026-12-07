"use client";

import { useState } from "react";
import { PEOPLE } from "@/lib/people";
import type { Profile } from "@/lib/types";

/** أول دخول: يختار كل واحد اسمه */
export default function WhoAmI({ others, onPick }: { others: Profile[]; onPick: (name: string) => Promise<void> }) {
  const taken = new Set(others.map((o) => o.name.trim()));
  const options = PEOPLE.filter((n) => !taken.has(n));
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);
  const pick = async (n: string) => { if (!n.trim()) return; setBusy(true); try { await onPick(n.trim()); } catch { setBusy(false); } };

  return (
    <main className="grid min-h-dvh place-items-center bg-band px-4 py-10 text-band-ink">
      <div className="w-full max-w-sm text-center">
        <h1 className="font-serif text-5xl font-bold">مين أنت؟</h1>
        <p className="mt-2 text-band-mute">اختر اسمك عشان يعرف شريكك قراءاتك</p>
        <div className="mt-8 grid gap-3">
          {options.map((n) => (
            <button key={n} disabled={busy} onClick={() => pick(n)}
              className="min-h-16 rounded-2xl bg-card font-serif text-3xl font-bold text-ink shadow-lg transition active:scale-[.98] disabled:opacity-60">
              {n}
            </button>
          ))}
        </div>
        <form className="mt-6 flex gap-2" onSubmit={(e) => { e.preventDefault(); pick(custom); }}>
          <input className="input border-white/20 bg-white/10 text-band-ink placeholder:text-band-mute" placeholder="اسم ثاني" maxLength={30}
            value={custom} onChange={(e) => setCustom(e.target.value)} />
          <button className="btn shrink-0 border-white/30" disabled={busy || !custom.trim()}>حفظ</button>
        </form>
      </div>
    </main>
  );
}
