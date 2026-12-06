"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const ERRORS: Record<string, string> = {
  "Invalid login credentials": "الإيميل أو كلمة المرور غير صحيحة",
  "User already registered": "هذا الإيميل مسجّل من قبل، سجّل الدخول",
  "Email not confirmed": "أكّد إيميلك أول من الرابط اللي وصلك",
};

export default function LoginPage() {
  const supabase = createClient();
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const res =
      mode === "in"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({
            email,
            password,
            options: {
              data: { display_name: name.trim() },
              emailRedirectTo: `${location.origin}/auth/callback`,
            },
          });
    setBusy(false);
    if (res.error) {
      setMsg({ ok: false, text: ERRORS[res.error.message] ?? res.error.message });
      return;
    }
    if (mode === "up" && !res.data.session) {
      setMsg({ ok: true, text: "أرسلنا رابط تأكيد على الإيميل. افتحه وبعدها سجّل الدخول." });
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-band px-4 py-10 text-band-ink">
      <div className="w-full max-w-sm">
        <img src="/icon.svg" alt="" className="mx-auto mb-5 h-20 w-20 rounded-3xl" />
        <h1 className="text-center font-serif text-5xl font-bold">عهدنا</h1>
        <p className="mt-2 text-center text-[#b9c9bf]">زيارة عاشوراء ودعاء العهد، نحسبها مع بعض</p>

        <form onSubmit={submit} className="mt-8 grid gap-3 rounded-3xl bg-card p-5 text-ink">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-empty p-1" role="tablist">
            {(["in", "up"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => { setMode(m); setMsg(null); }}
                className={`min-h-10 rounded-lg text-sm font-medium ${mode === m ? "bg-card shadow-sm" : "text-mute"}`}
              >
                {m === "in" ? "تسجيل الدخول" : "حساب جديد"}
              </button>
            ))}
          </div>

          {mode === "up" && (
            <label className="grid gap-1 text-sm">
              الاسم
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} required />
            </label>
          )}
          <label className="grid gap-1 text-sm">
            الإيميل
            <input className="input" type="email" dir="ltr" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label className="grid gap-1 text-sm">
            كلمة المرور
            <input
              className="input"
              type="password"
              dir="ltr"
              minLength={8}
              autoComplete={mode === "in" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          {msg && (
            <p role="status" className={`rounded-xl px-3 py-2 text-sm ${msg.ok ? "bg-empty" : "bg-ashura/10 text-ashura"}`}>
              {msg.text}
            </p>
          )}

          <button className="btn-solid mt-1" disabled={busy}>
            {busy ? "لحظة…" : mode === "in" ? "دخول" : "إنشاء الحساب"}
          </button>
        </form>
      </div>
    </main>
  );
}
