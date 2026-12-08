"use client";

import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { FIRST_CIRCLE } from "@/lib/circle";
import { useApp } from "./AppData";


/**
 * مفاجأة لسيد محمد: تطلع مرة كل ما يفتح التطبيق، ولآريا مرة وحدة بس.
 * خاصة بمجموعتنا الأولى، والصورة محفوظة داخلها (ما يقدر يشوفها أحد من برا).
 */
export default function Surprise() {
  const { circle } = useApp();
  return circle.id === FIRST_CIRCLE ? <Ours /> : null;
}

function Ours() {
  const { me, circle } = useApp();
  const [open, setOpen] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  useEffect(() => {
    if (!open || photo) return;
    getDoc(doc(db, "circles", circle.id, "private", "surprise")).then((s) => setPhoto((s.get("photo") as string) ?? null), () => {});
  }, [open, photo, circle.id]);
  useEffect(() => {
    if (new URLSearchParams(location.search).has("surprise")) { setOpen(true); return; }
    // آريا: تشوفها مرة وحدة بس على كل جهاز
    if (me.name === "آريا") {
      try { if (localStorage.getItem("ahdna:surpriseSeen")) return; localStorage.setItem("ahdna:surpriseSeen", "1"); } catch { return; }
      setOpen(true); return;
    }
    if (me.name !== "سيد محمد") return;
    // مرة كل ما يفتح التطبيق (مو مع كل صفحة)
    try { if (sessionStorage.getItem("ahdna:surpriseShown")) return; sessionStorage.setItem("ahdna:surpriseShown", "1"); } catch {}
    setOpen(true);
  }, [me.name]);
  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={() => setOpen(false)}>
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-card text-center shadow-xl" onClick={(e) => e.stopPropagation()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {photo ? <img src={photo} alt="الأطفال" className="max-h-[55vh] w-full object-cover object-top" /> : <div className="aspect-[4/3] w-full animate-pulse bg-empty" aria-hidden />}
        <div className="p-5">
          <p className="font-serif text-3xl font-bold">بابا 🤍</p>
          <p className="mt-3 text-lg leading-relaxed">احنا فخورين فيك مرة ونحبك، ونعرف إنك قدها وبتسوي المستحيل عشانا. دمت لنا في رعاية صاحب الزمان، وربي لا يحرمنا منك.</p>
          <button autoFocus onClick={() => setOpen(false)} className="mt-5 w-full rounded-2xl bg-band py-3 text-lg font-bold text-band-ink">ونحن نحبكم 🤍</button>
        </div>
      </div>
    </div>
  );
}
