"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signInWithRedirect, type User } from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase";
import AppData from "./AppData";
import { isIOS, isNative, nativeApple, nativeGoogle } from "@/lib/nativeAuth";

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => onAuthStateChanged(auth, setUser), []);

  if (user === undefined) return <div className="min-h-dvh bg-band" aria-busy="true" />;
  if (!user) return <SignIn />;
  return <AppData key={user.uid} user={user}>{children}</AppData>;
}

function SignIn() {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  // زر Apple يطلع في تطبيق الآيفون بس
  const [ios, setIos] = useState(false);
  useEffect(() => setIos(isIOS()), []);

  async function go(provider: "google" | "apple" = "google") {
    setBusy(true);
    setErr("");
    try {
      if (isNative()) await (provider === "apple" ? nativeApple() : nativeGoogle());
      else await signInWithPopup(auth, googleProvider);
    } catch (e) {
      const code = (e as { code?: string }).code;
      // على الجوال: المستخدم سكّر نافذة الدخول
      if (isNative() && /cancel/i.test(String((e as Error).message))) { setBusy(false); return; }
      if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
        await signInWithRedirect(auth, googleProvider);
        return;
      }
      if (code !== "auth/popup-closed-by-user" && code !== "auth/cancelled-popup-request") {
        setErr("ما قدرنا نسجّل الدخول، حاول مرة ثانية");
      }
    }
    setBusy(false);
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-band px-4 py-10 text-band-ink">
      <div className="w-full max-w-sm text-center">
        <img src="/icon-512.png" alt="" className="mx-auto mb-5 h-28 w-28 rounded-[28px] shadow-lg" />
        <h1 className="font-serif text-5xl font-bold">عهدنا</h1>
        <p className="mt-2 text-band-mute">زيارة عاشوراء ودعاء العهد والورد، نحسبها مع أهلنا وأحبابنا</p>
        {ios && (
          <button onClick={() => go("apple")} disabled={busy}
            className="mt-10 inline-flex min-h-13 w-full items-center justify-center gap-3 rounded-2xl bg-black px-5 text-lg font-medium text-white shadow-lg transition active:scale-[.98] disabled:opacity-60">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden><path d="M16.37 12.6c-.02-2.2 1.8-3.26 1.88-3.31-1.03-1.5-2.62-1.7-3.19-1.73-1.36-.14-2.65.8-3.34.8-.69 0-1.75-.78-2.88-.76-1.48.02-2.85.86-3.61 2.19-1.54 2.67-.39 6.62 1.1 8.79.73 1.06 1.6 2.25 2.74 2.2 1.1-.04 1.52-.71 2.85-.71s1.7.71 2.87.69c1.19-.02 1.94-1.08 2.66-2.14.84-1.23 1.19-2.42 1.2-2.48-.03-.01-2.3-.88-2.33-3.5zM14.2 6.13c.6-.74 1.02-1.76.9-2.78-.87.04-1.94.58-2.57 1.31-.56.65-1.06 1.7-.93 2.7.98.08 1.98-.49 2.6-1.23z"/></svg>
            الدخول مع Apple
          </button>
        )}
        <button onClick={() => go()} disabled={busy}
          className={`${ios ? "mt-3" : "mt-10"} inline-flex min-h-13 w-full items-center justify-center gap-3 rounded-2xl bg-card px-5 text-lg font-medium text-ink shadow-lg transition active:scale-[.98] disabled:opacity-60`}>
          <svg viewBox="0 0 48 48" className="h-6 w-6" aria-hidden>
            <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
            <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
            <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
            <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/>
          </svg>
          {busy ? "لحظة…" : "الدخول بحساب Google"}
        </button>
        <p className="mt-8 text-xs text-band-mute">نسخة تجريبية خاصة بالدعوة · © ٢٠٢٦ عهدنا، جميع الحقوق محفوظة</p>
        {process.env.NEXT_PUBLIC_DEMO === "1" && (
          <div className="mt-6 grid gap-2 rounded-2xl border border-dashed border-white/30 p-4">
            <p className="text-sm text-band-mute">نسخة تجريبية: ادخل باسم</p>
            <div className="grid grid-cols-2 gap-2">
              {[["demo-aria", "aria@demo.test", "آريا"], ["demo-sayed", "sayed@demo.test", "سيد محمد"], ["demo-new", "new@demo.test", "زينب (جديدة)"]].map(([uid, email, name]) => (
                <button key={uid} className="btn border-white/30 font-serif text-lg" disabled={busy}
                  onClick={() => (window as unknown as { __emulatorSignIn: (u: string, e: string, n: string) => Promise<unknown> }).__emulatorSignIn(uid, email, name)}>
                  {name}
                </button>
              ))}
            </div>
          </div>
        )}
        {err && <p role="alert" className="mt-4 text-sm text-[#ffb3bd]">{err}</p>}
        <p className="mt-6 text-xs text-band-mute">كل مجموعة بياناتها خاصة فيها، ما يشوفها إلا أعضاؤها.</p>
      </div>
    </main>
  );
}
