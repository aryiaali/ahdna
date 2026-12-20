"use client";

import { royalSrc, useRoyal } from "@/lib/royal";
import { pingPush } from "@/lib/push";
import { useG } from "./useG";
import { useEffect, useRef, useState } from "react";
import { addDoc, collection, deleteDoc, doc, updateDoc, limit, onSnapshot, orderBy, query, serverTimestamp, type Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useApp } from "./AppData";
import Link from "./Link";
import { DUA_SLUGS, DUAS } from "@/lib/duas";
import { displayName } from "./Avatar";
import { fmtNum } from "@/lib/dates";
import { hikmaOf } from "@/lib/hikam";
import { ayaOf } from "@/lib/ayat";
import { riwayaOf } from "@/lib/kamil";
import { countOn } from "@/lib/stats";
import { MAX_COUNT } from "@/lib/types";
import { POINTS } from "@/lib/score";
import { SEEN_KEY } from "./MessageAlert";
import PushPrompt from "./PushPrompt";
import { isOnline, lastSeenLabel, markSeen, usePresence } from "./Presence";
import { FIRST_CIRCLE } from "@/lib/circle";

type Note = { id: string; uid: string; text: string; at: Timestamp | null; pending: boolean; edited: boolean };
const CHIPS = ["أنا فخورةٌ بك 🤍", "قوّاك الله", "أنا معك دائمًا", "ادعُ لي", "أشعر بالتعب اليوم", "أحتاج أن أسمع صوتك"];

export default function Support() {
  const royal = useRoyal();
  const G = useG();
  const { me, members, today, circle, circles, index, setCount } = useApp();
  // الاقتراحات الجاهزة للرسائل خاصة بآريا وسيد محمد في مجموعتهم
  const ours = circle.id === FIRST_CIRCLE && (me.name === "آريا" || me.name === "سيد محمد");
  const [shift, setShift] = useState(0);
  const h = hikmaOf(today, shift);
  const [ashift, setAshift] = useState(0);
  const aya = ayaOf(today, ashift);
  const [rshift, setRshift] = useState(0);
  const r = riwayaOf(today, rshift);
  // الروايات اللي قريتها اليوم (أرقامها)، عشان ما تنحسب الرواية مرتين
  const readKey = `ahdna:riwayaRead:${today}`;
  const [readSet, setReadSet] = useState<number[]>([]);
  useEffect(() => { try { setReadSet(JSON.parse(localStorage.getItem(readKey) || "[]")); } catch { setReadSet([]); } }, [readKey]);
  const readToday = countOn(index, me.id, "riwaya", today);
  const isRead = readSet.includes(r.i);
  // اختبار قبل النقاط: سؤال عن الرواية نفسها. الغلط يقفل الرواية لليوم (عشان ما ينجرّب كل الأجوبة)
  const failKey = `ahdna:riwayaFail:${today}`;
  const [failSet, setFailSet] = useState<number[]>([]);
  useEffect(() => { try { setFailSet(JSON.parse(localStorage.getItem(failKey) || "[]")); } catch { setFailSet([]); } }, [failKey]);
  const isFailed = failSet.includes(r.i);
  const [quiz, setQuiz] = useState<"off" | "ask" | "right">("off");
  useEffect(() => setQuiz("off"), [rshift, today]);
  // الأجوبة مخلوطة، وترتيبها ثابت لنفس الرواية
  const options = [r.quiz.a, ...r.quiz.w];
  const rot = r.i % 3;
  const shuffled = [...options.slice(rot), ...options.slice(0, rot)];
  const answer = async (o: string) => {
    if (o === r.quiz.a) { setQuiz("right"); await markRead(); return; }
    const next = [...failSet, r.i];
    setFailSet(next);
    try { localStorage.setItem(failKey, JSON.stringify(next)); } catch {}
    setQuiz("off");
  };
  const markRead = async () => {
    if (isRead) return;
    const next = [...readSet, r.i];
    setReadSet(next);
    try { localStorage.setItem(readKey, JSON.stringify(next)); } catch {}
    await setCount("riwaya", today, Math.min(MAX_COUNT.riwaya, readToday + 1));
  };
  const [notes, setNotes] = useState<Note[]>([]);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const sendLabel = members.length === 2 ? (me.name === "آريا" ? "أرسِلها إليه 🤍" : me.name === "سيد محمد" ? "أرسِلها إليها 🤍" : "أرسِلها 🤍") : "أرسِلها إلى المجموعة 🤍";
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = query(collection(db, "circles", circle.id, "notes"), orderBy("at", "desc"), limit(200));
    return onSnapshot(q, { includeMetadataChanges: true }, (s) => {
      setNotes(s.docs.map((d) => ({ id: d.id, uid: String(d.get("uid")), text: String(d.get("text") ?? ""), at: d.get("at") as Timestamp | null, pending: d.metadata.hasPendingWrites, edited: d.get("editedAt") != null })).reverse());
      try { localStorage.setItem(SEEN_KEY, String(Date.now())); } catch {}
      if (document.visibilityState === "visible") markSeen(circle.id, me.id);
    }, () => setErr("تعذّر تحميل الرسائل. يُرجى التحقّق من الاتصال بالإنترنت ثم تحديث الصفحة."));
  }, [circle.id, me.id]);
  // رجعت للتطبيق وأنا في المحادثة: أسجّل إني شفت
  useEffect(() => {
    const onVis = () => { if (document.visibilityState === "visible") markSeen(circle.id, me.id); };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [circle.id, me.id]);
  const presence = usePresence();
  const others = members.filter((m) => m.id !== me.id);
  // ✓ وصلت للسيرفر، ✓✓ شافها الكل
  const seenByAll = (n: Note) => !!n.at && others.length > 0 && others.every((m) => (presence[m.id]?.seen ?? 0) >= n.at!.toMillis());
  // أول تحميل نخلي الصفحة من فوق (حكمة اليوم)، وبعدها أي رسالة جديدة ننزل لها
  const loadedCount = useRef(-1);
  useEffect(() => {
    if (loadedCount.current === -1) { if (notes.length) loadedCount.current = notes.length; return; }
    if (notes.length > loadedCount.current) end.current?.scrollIntoView({ block: "end", behavior: "smooth" });
    loadedCount.current = notes.length;
  }, [notes.length]);

  const send = async (t: string) => {
    const v = t.trim().slice(0, 1000);
    if (!v) return;
    setText(""); setErr("");
    try { await addDoc(collection(db, "circles", circle.id, "notes"), { uid: me.id, text: v, at: serverTimestamp() }); pingPush(circles, circle.id); }
    catch { setErr("لم تُرسَل الرسالة. يُرجى المحاولة مرةً أخرى."); setText(v); }
  };
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);
  const saveEdit = async () => {
    if (!editing) return;
    const v = editing.text.trim().slice(0, 1000);
    if (!v) return;
    const id = editing.id;
    setEditing(null);
    try { await updateDoc(doc(db, "circles", circle.id, "notes", id), { text: v, editedAt: serverTimestamp() }); }
    catch { setErr("لم تُعدَّل الرسالة. يُرجى المحاولة مرةً أخرى."); }
  };
  const remove = async (id: string) => {
    if (!confirm("حذف هذه الرسالة؟ ستُحذَف عند الجميع، ولا يمكن التراجع عن ذلك.")) return;
    try { await deleteDoc(doc(db, "circles", circle.id, "notes", id)); } catch { setErr("لم تُحذَف الرسالة. يُرجى المحاولة مرةً أخرى."); }
  };
  const who = (uid: string) => displayName(members.find((m) => m.id === uid), me.id);
  const time = (t: Timestamp | null) => t ? t.toDate().toLocaleString("ar-SA", { weekday: "short", hour: "numeric", minute: "2-digit" }) : "…";

  return (
    <main>
      <header className="bg-band px-4 pb-8 pt-[calc(24px+env(safe-area-inset-top))] text-band-ink">
        <div className="mx-auto max-w-3xl">
          <h1 className="font-serif text-4xl font-bold sm:text-5xl">أمان القائم</h1>
          <p className="mt-2 text-sm text-band-mute">{members.length === 2 ? "مساحةٌ خاصّة بكما، يكتب فيها كلٌّ منكما للآخر 🤍" : `مساحةٌ خاصّة بـ«${circle.name}»، لا يراها أحدٌ غيركم 🤍`}</p>

          {/* آية اليوم */}
          <figure className="mt-5 rounded-3xl border border-white/15 bg-white/5 p-5">
            <figcaption className="flex items-center justify-between gap-2 text-sm text-band-mute">
              <span>📖 {ashift ? "آية أخرى" : "آية اليوم"}</span>
              <span>سورة {aya.n}، الآية {fmtNum(aya.a)}</span>
            </figcaption>
            <blockquote className="mt-3 font-serif text-2xl leading-[2] sm:text-3xl">﴿{aya.ar}﴾</blockquote>
            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={() => setAshift((v) => v + 1)} className="min-h-11 rounded-full border border-white/25 px-4 py-2 text-sm">آية أخرى ↻</button>
              <Link href={`/book/quran#${aya.s - 1}`} className="min-h-11 rounded-full border border-white/25 px-4 py-2 text-sm">{G("اقرأ", "اقرئي")} السورة</Link>
              <button onClick={() => send(`﴿${aya.ar}﴾\n— سورة ${aya.n}، الآية ${fmtNum(aya.a)}`)} className="min-h-11 rounded-full border border-white/25 px-4 py-2 text-sm">{sendLabel}</button>
            </div>
          </figure>

          <figure className="mt-4 rounded-3xl border border-white/15 bg-white/5 p-5">
            <figcaption className="flex items-center justify-between gap-2 text-sm text-band-mute">
              <span>✨ {shift ? "حكمة من نهج البلاغة" : "حكمة اليوم"}</span>
              <span>نهج البلاغة، الحكمة {fmtNum(h.n)}</span>
            </figcaption>
            <blockquote className="mt-3 font-serif text-2xl leading-[1.9] sm:text-3xl">«{h.ar.replace(/[.،]$/, "")}»</blockquote>
            <p className="mt-2 text-sm text-band-mute">— أمير المؤمنين علي عليه السلام</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={() => setShift((v) => v + 1)} className="min-h-11 rounded-full border border-white/25 px-4 py-2 text-sm">حكمة أخرى ↻</button>
              <button onClick={() => send(`«${h.ar.replace(/[.،]$/, "")}»\n— أمير المؤمنين ع، نهج البلاغة ${fmtNum(h.n)}`)} className="min-h-11 rounded-full border border-white/25 px-4 py-2 text-sm">{sendLabel}</button>
            </div>
          </figure>

          {/* روايات من كامل الزيارات */}
          <figure className="mt-4 rounded-3xl border border-white/15 bg-white/5 p-5">
            <figcaption className="flex items-center justify-between gap-2 text-sm text-band-mute">
              <span>🕊️ {rshift ? "رواية أخرى" : "رواية اليوم"}</span>
              <span>كامل الزيارات لابن قولويه</span>
            </figcaption>
            {quiz === "ask" ? (
              <div className="mt-3" role="group" aria-label="سؤال عن الرواية">
                <p className="text-sm text-band-mute">قبل النقاط، سؤالٌ قصير عن الرواية (إجابة واحدة فقط):</p>
                <p className="mt-2 font-serif text-xl leading-relaxed">{r.quiz.q}</p>
                <div className="mt-3 grid gap-2">
                  {shuffled.map((o) => (
                    <button key={o} onClick={() => answer(o)} className="rounded-2xl border border-white/25 bg-white/5 px-4 py-3 text-start leading-relaxed hover:bg-white/10">{o}</button>
                  ))}
                </div>
                <button onClick={() => setQuiz("off")} className="mt-3 text-sm text-band-mute underline">العودة إلى الرواية</button>
              </div>
            ) : (
              <>
                <blockquote className="mt-3 font-serif text-xl leading-[1.9] sm:text-2xl">«{r.ar.replace(/[.،]$/, "")}»</blockquote>
                <p className="mt-2 text-sm text-band-mute">— {r.by}</p>
                <p className="text-xs text-band-mute/80">باب: {r.bab}</p>
              </>
            )}
            {quiz === "right" && <p className="mt-3 rounded-2xl bg-white/10 px-4 py-2 text-sm">{G("أحسنتَ! إجابتك صحيحة،", "أحسنتِ! إجابتكِ صحيحة،")} +{fmtNum(POINTS.riwaya)} نقطة 🤍</p>}
            {isFailed && !isRead && <p className="mt-3 rounded-2xl bg-white/10 px-4 py-2 text-sm">الإجابة غير صحيحة، فلا تُحسَب هذه الرواية اليوم. {G("اقرأها بتمعُّن وجرِّب", "اقرئيها بتمعُّن وجرِّبي")} روايةً أخرى 🤍</p>}
            {readToday > 0 && <p className="mt-2 text-sm">{G("قرأتَ", "قرأتِ")} اليوم {fmtNum(readToday)} {readToday === 1 ? "رواية" : readToday === 2 ? "روايتين" : "روايات"} · {fmtNum(readToday * POINTS.riwaya)} نقطة 🤍</p>}
            {quiz !== "ask" && <div className="mt-4 flex flex-wrap gap-2">
              {isRead ? <span className="rounded-full bg-white/15 px-4 py-2 text-sm font-semibold text-band-mute">✓ قرأتُها</span>
                : isFailed ? <span className="rounded-full bg-white/15 px-4 py-2 text-sm text-band-mute">لم تُحسَب اليوم</span>
                : <button onClick={() => setQuiz("ask")} className="min-h-11 rounded-full bg-white px-4 py-2 text-sm font-semibold text-band">قرأتُها ✓ +{fmtNum(POINTS.riwaya)} نقطة</button>}
              <button onClick={() => setRshift((v) => v + 1)} className="min-h-11 rounded-full border border-white/25 px-4 py-2 text-sm">رواية أخرى ↻</button>
              <button onClick={() => send(`«${r.ar.replace(/[.،]$/, "")}»\n— ${r.by}، كامل الزيارات`)} className="min-h-11 rounded-full border border-white/25 px-4 py-2 text-sm">{sendLabel}</button>
            </div>}
          </figure>

          {/* أدعية من الصحيفة السجادية، وطب الأئمة */}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <BookCard slug="quran" icon="📖" title="القرآن الكريم" sub="السور كاملة بالرسم العثماني" wide />
            {DUA_SLUGS.map((d) => (
              <Link key={d} href={`/read/${d}`} className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/5 p-4">
                <span className="text-2xl" aria-hidden>{d === "shifa" ? "🤲" : "🌙"}</span>
                <span className="leading-tight"><b className="block font-serif text-xl">{DUAS[d].title}</b><small className="text-band-mute">من الصحيفة السجادية</small></span>
              </Link>
            ))}
            <Link href="/read/tibb" className="col-span-2 flex items-center gap-3 rounded-2xl border border-white/15 bg-white/5 p-4">
              <span className="text-2xl" aria-hidden>🌿</span>
              <span className="leading-tight"><b className="block font-serif text-xl">طب الأئمة</b><small className="text-band-mute">أدعيةٌ ونصائح للمريض من آل محمد عليهم السلام</small></span>
            </Link>
            <Link href="/class" className="col-span-2 flex items-center gap-3 rounded-2xl border border-white/15 bg-white/5 p-4">
              <img src={royalSrc("/icons/dars.png", royal)} alt="" className="h-12 w-12 shrink-0 rounded-xl shadow-md" />
              <span className="leading-tight"><b className="block font-serif text-xl">الدرس الديني: الفقه للمغتربين</b><small className="text-band-mute">دروس قصيرة للسيد السيستاني، واختبار على ١٠٠ نقطة</small></span>
            </Link>
            <Link href="/qa" className="col-span-2 flex items-center gap-3 rounded-2xl border border-white/15 bg-white/5 p-4">
              <span className="text-2xl" aria-hidden>🔎</span>
              <span className="leading-tight"><b className="block font-serif text-xl">الأحكام الشرعية</b><small className="text-band-mute">البحث في «منهاج الصالحين» و«المسائل المنتخبة» والاستفتاءات</small></span>
            </Link>
            <BookCard slug="mafatih" icon="🗝️" title="مفاتيح الجنان" sub="الكتاب كاملًا" />
            <BookCard slug="sahifa" icon="📿" title="الصحيفة السجادية" sub="الكتاب كامل" />
          </div>
        </div>
      </header>
      <section className="mx-auto max-w-3xl px-4 py-5">
        <PushPrompt />
        {others.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-2">
            {others.map((m) => {
              const p = presence[m.id], on = isOnline(p), label = lastSeenLabel(p);
              return (
                <span key={m.id} className="flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1.5 text-sm">
                  <span className={`h-2.5 w-2.5 rounded-full ${on ? "bg-green-500 live-dot" : "bg-line"}`} aria-hidden />
                  <b>{who(m.id)}</b>
                  {label && <span className={on ? "text-green-600 live-txt" : "text-mute"}>· {label}</span>}
                </span>
              );
            })}
          </div>
        )}
        <div className="grid gap-3">
          {notes.length === 0 && <p className="text-center text-mute">لا توجد رسائل بعد. {G("اكتب", "اكتبي")} أوّل كلمةٍ طيّبة 🤍</p>}
          {notes.map((n) => {
            const mine = n.uid === me.id;
            return (
              <div key={n.id} className={`max-w-[85%] rounded-2xl border px-4 py-3 ${mine ? "ms-auto border-ahd/40 bg-card" : "me-auto border-line bg-empty"}`}>
                <small className="flex items-center justify-between gap-3 text-xs text-mute">
                  <span>
                    {mine ? "أنا" : who(n.uid)} · {time(n.at)}
                    {mine && (n.pending ? <span className="ms-1.5" aria-label="جارٍ الإرسال">🕓</span>
                      : seenByAll(n) ? <b className="ms-1.5 tracking-[-0.25em] text-sky-500" aria-label="قُرِئت">✓✓</b>
                      : <b className="ms-1.5 text-mute" aria-label="وصلت">✓</b>)}
                  </span>
                  {mine && editing?.id !== n.id && (
                    <span className="flex gap-1">
                      <button onClick={() => setEditing({ id: n.id, text: n.text })} aria-label="تعديل الرسالة" className="-my-2 p-2 text-mute hover:text-ink">تعديل</button>
                      <button onClick={() => remove(n.id)} aria-label="حذف الرسالة" className="-my-2 p-2 text-mute hover:text-ashura">حذف</button>
                    </span>
                  )}
                </small>
                {editing?.id === n.id ? (
                  <form className="mt-2" onSubmit={(e) => { e.preventDefault(); saveEdit(); }}>
                    <textarea autoFocus value={editing.text} onChange={(e) => setEditing({ id: n.id, text: e.target.value })} rows={3} maxLength={1000} aria-label="عدّل رسالتك"
                      className="w-full rounded-xl border border-line bg-card px-3 py-2 text-lg" />
                    <div className="mt-2 flex justify-end gap-2">
                      <button type="button" onClick={() => setEditing(null)} className="rounded-full border border-line px-4 py-1.5 text-sm">إلغاء</button>
                      <button disabled={!editing.text.trim()} className="rounded-full bg-band px-4 py-1.5 text-sm font-bold text-band-ink">حفظ</button>
                    </div>
                  </form>
                ) : (
                  <p className="mt-1 whitespace-pre-wrap text-lg leading-relaxed">{n.text}{n.edited && <small className="ms-2 text-xs text-mute">(معدّلة)</small>}</p>
                )}
              </div>
            );
          })}
          <div ref={end} />
        </div>
        {ours && <div className="mt-6 flex flex-wrap gap-2">
          {CHIPS.map((c) => <button key={c} onClick={() => send(c)} className="rounded-full border border-line bg-card px-3 py-2 text-sm">{c}</button>)}
        </div>}
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); send(text); }}>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={1000} placeholder={G("اكتب رسالتك…", "اكتبي رسالتكِ…")} aria-label="رسالتك"
            className="min-h-14 flex-1 rounded-2xl border border-line bg-card px-4 py-3 text-lg" />
          <button className="rounded-2xl bg-band px-5 font-bold text-band-ink" disabled={!text.trim()}>إرسال</button>
        </form>
        {err && <p className="mt-2 text-sm text-ashura" role="alert">{err}</p>}
      </section>
    </main>
  );
}

/** بطاقة كتاب، وتحتها زر صغير «أكمل القراءة» يرجّعه لنفس المكان اللي وقف عنده (يحفظه Book.tsx) */
function BookCard({ slug, icon, title, sub, wide }: { slug: string; icon: string; title: string; sub: string; wide?: boolean }) {
  const [last, setLast] = useState<{ h: string; t: string } | null>(null);
  useEffect(() => {
    try {
      const h = localStorage.getItem(`ahdna:book:${slug}`);
      if (h && /^#\d+\.\d+$/.test(h)) setLast({ h, t: localStorage.getItem(`ahdna:book:${slug}:t`) ?? "" });
    } catch {}
  }, [slug]);
  return (
    <div className={`flex flex-col rounded-2xl border border-white/15 bg-white/5 ${wide ? "col-span-2" : ""}`}>
      <Link href={`/book/${slug}`} className="flex flex-1 items-center gap-3 p-4">
        <span className="text-2xl" aria-hidden>{icon}</span>
        <span className="leading-tight"><b className="block font-serif text-xl">{title}</b><small className="text-band-mute">{sub}</small></span>
      </Link>
      {last && (
        <Link href={`/book/${slug}${last.h}`} className="mx-3 mb-3 flex items-center gap-1.5 self-start rounded-full border border-[#e3c06a]/50 bg-[#e3c06a]/10 px-3 py-1 text-xs text-[#f1dfa6]">
          <span aria-hidden>↩</span>
          <span className="max-w-[16rem] truncate">متابعة القراءة{last.t ? `: ${last.t}` : ""}</span>
        </Link>
      )}
    </div>
  );
}
