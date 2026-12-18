"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { collection, deleteDoc, doc, getDoc, getDocs, increment, onSnapshot, query, serverTimestamp, setDoc, updateDoc, where, type FirestoreError, type Timestamp } from "firebase/firestore";
import type { User } from "firebase/auth";
import { db, NO_CACHE_KEY, usingCache } from "@/lib/firebase";
import { addDays, todayKey } from "@/lib/dates";
import { indexReadings, type ReadingIndex } from "@/lib/stats";
import CircleSetup from "./CircleSetup";
import { dropCircle, leaveCircle, switchCircle, type Circle } from "@/lib/circle";
import { wirdId, type WirdDay } from "@/lib/wird";
import { POINT_CAP } from "@/lib/score";
import { MAX_COUNT, readingId, type Kind, type Profile, type Reading, type Settings } from "@/lib/types";

type Ctx = {
  me: Profile;
  /** أنا أولاً، بعدين باقي المجموعة */
  members: Profile[];
  circle: Circle;
  settings: Settings;
  index: ReadingIndex;
  readings: Reading[];
  today: string;
  /** false لما الجهاز يعرض بيانات محفوظة ولسه ما وصل للسيرفر */
  synced: boolean;
  error: string;
  setCount: (kind: Kind, day: string, count: number) => Promise<void>;
  /** أذكار الورد لكل واحد باليوم */
  wird: WirdDay[];
  /** يضيف (أو ينقص) من أعداد الورد على السيرفر، فالأجهزة اللي تعدّ بنفس الوقت تنجمع وما تمسح بعض */
  addWird: (day: string, deltas: Record<string, number>, labels: Record<string, string>) => Promise<void>;
  updateProfile: (patch: Partial<Pick<Profile, "name" | "photo" | "gender" | "age">>) => Promise<void>;
  updateSettings: (patch: Partial<Settings & { name: string }>) => Promise<void>;
  leave: () => Promise<void>;
  /** كل مجموعاتي (العبادات تنحسب فيها كلها) */
  circles: string[];
  switchTo: (cid: string) => Promise<void>;
  /** يفتح شاشة «مجموعة جديدة / انضم بكود» */
  addGroup: () => void;
};
const AppContext = createContext<Ctx | null>(null);

export const useApp = () => {
  const c = useContext(AppContext);
  if (!c) throw new Error("useApp outside AppData");
  return c;
};

const HISTORY_DAYS = 400;

export default function AppData({ user, children }: { user: User; children: React.ReactNode }) {
  // undefined: لسه نقرأ، null: مو في مجموعة
  const [cid, setCid] = useState<string | null | undefined>(undefined);
  const [circles, setCircles] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  const [adding, setAdding] = useState(false);

  useEffect(() => onSnapshot(doc(db, "users", user.uid), { includeMetadataChanges: true },
    (s) => {
      const c = (s.get("circle") as string | null | undefined) ?? null;
      // انضمام: ننتظر السيرفر يأكده، وإلا القواعد ترفض القراءة لأنه لسه مو عضو
      if (c && s.metadata.hasPendingWrites) return;
      // الحسابات القديمة: مجموعة وحدة بدون قائمة
      const list = (s.get("circles") as string[] | undefined) ?? [];
      setCircles([...new Set([...list, ...(c ? [c] : [])])]);
      setFailed(false); setCid(c);
    },
    () => setFailed(true)), [user.uid]);

  // رابط دعوة لمجموعة ثانية وأنا أصلاً في مجموعة: نفتح شاشة الانضمام
  useEffect(() => { if (cid && new URLSearchParams(location.search).get("join")) setAdding(true); }, [cid]);

  if (failed) return <Shell><p>تعذّر الوصول إلى البيانات. يُرجى التحقّق من الاتصال بالإنترنت ثم تحديث الصفحة.</p><SignOutButton /></Shell>;
  if (cid === undefined) return <Loading />;
  if (cid === null) return <CircleSetup user={user} prev={circles} onDone={setCid} />;
  if (adding) return <CircleSetup user={user} prev={circles} onDone={(c) => { setAdding(false); setCid(c); }}
    onCancel={() => { setAdding(false); if (location.search.includes("join")) history.replaceState(null, "", location.pathname); }} />;
  return <CircleData key={cid} user={user} cid={cid} circles={circles} addGroup={() => setAdding(true)}>{children}</CircleData>;
}

/** «لحظة…»: إذا طوّلت، غالبًا كاش الجهاز عالق، فنعيد الفتح مرة بدون كاش. وإذا بعد طوّلت نعرض زر */
function Loading() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => {
      if (usingCache && navigator.onLine) {
        try { localStorage.setItem(NO_CACHE_KEY, String(Date.now())); location.reload(); return; } catch {}
      }
      setSlow(true);
    }, 9000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="grid min-h-dvh place-items-center p-6 text-center text-mute" aria-busy="true">
      {!slow ? <p>لحظة…</p> : (
        <div>
          <p>استغرق التحميل وقتًا أطول من المعتاد، وقد يكون الاتصال بالإنترنت ضعيفًا.</p>
          <button className="btn-solid mt-4 px-6 py-3" onClick={() => location.reload()}>إعادة المحاولة</button>
        </div>
      )}
    </div>
  );
}

function CircleData({ user, cid, circles, addGroup, children }: { user: User; cid: string; circles: string[]; addGroup: () => void; children: React.ReactNode }) {
  const [profiles, setProfiles] = useState<Profile[] | null>(null);
  const [readings, setReadings] = useState<Reading[]>([]);
  const [wird, setWird] = useState<WirdDay[]>([]);
  const [circle, setCircle] = useState<(Circle & Settings) | null>(null);
  const [today, setToday] = useState(todayKey);
  const [synced, setSynced] = useState(false);
  const [error, setError] = useState("");
  const [denied, setDenied] = useState(false);
  // وهو يطلع من المجموعة القراءة تنرفض قبل ما توصل «مجموعتي = لا شي»، فما نعرض خطأ
  const [leaving, setLeaving] = useState(false);

  // "اليوم" يتحدّث عند منتصف الليل أو الرجوع للتطبيق
  useEffect(() => {
    const tick = () => setToday(todayKey());
    const t = setInterval(tick, 60_000);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", tick); };
  }, []);

  // اشتراك مباشر: أي تغيير من أحد في المجموعة يوصل فوراً
  useEffect(() => {
    const onErr = (e: FirestoreError) => {
      if (e.code === "permission-denied") setDenied(true);
      else setError("انقطع الاتصال، نحاول مجدّدًا…");
    };
    const since = addDays(todayKey(), -HISTORY_DAYS);
    const c = doc(db, "circles", cid);
    const unsubs = [
      onSnapshot(c, (s) => {
        if (!s.exists()) return;
        setCircle({ id: s.id, name: String(s.get("name") ?? ""), code: String(s.get("code") ?? ""), owner: String(s.get("owner") ?? ""),
          memberCount: Number(s.get("memberCount") ?? 1), cycleStart: s.get("cycleStart"), hijriOffset: s.get("hijriOffset") ?? 0 });
      }, onErr),
      onSnapshot(collection(c, "members"), (s) => {
        setProfiles(s.docs.map((d) => ({ id: d.id, name: String(d.get("name") ?? ""), photo: (d.get("photo") as string) ?? null, gender: (["m", "f"].includes(d.get("gender")) ? d.get("gender") : null) as Profile["gender"], age: (["c", "t", "y", "m", "s"].includes(d.get("age")) ? d.get("age") : null) as Profile["age"] })));
      }, onErr),
      onSnapshot(query(collection(c, "readings"), where("day", ">=", since)), { includeMetadataChanges: true }, (s) => {
        setReadings(s.docs.map((d) => {
          // "estimate": وقت تقريبي من الجهاز لين يأكده السيرفر، عشان يطلع في الجدول على طول
          const x = d.data({ serverTimestamps: "estimate" });
          return { uid: x.uid, kind: x.kind, day: x.day, count: x.count, firstAt: (x.firstAt as Timestamp | undefined)?.toMillis?.() ?? null };
        }));
        setSynced(!s.metadata.fromCache);
        if (!s.metadata.fromCache) setError("");
      }, onErr),
      onSnapshot(query(collection(c, "wird"), where("day", ">=", since)), (s) => {
        setWird(s.docs.map((d) => ({ uid: d.get("uid"), day: d.get("day"), counts: d.get("counts") ?? {}, labels: d.get("labels") ?? {} })));
      }, onErr),
    ];
    return () => unsubs.forEach((u) => u());
  }, [cid]);

  // مزامنة أعمالي بين مجموعاتي: لما أفتح مجموعة، أي قراءة أو ورد أو هدية سوّيتها في مجموعة ثانية
  // (قبل ما أنضم، أو انقطع النت وقتها) تنضاف هنا بعد. نأخذ الأكبر وما ننقص شي.
  useEffect(() => {
    const others = circles.filter((c) => c !== cid);
    if (!others.length) return;
    let stop = false;
    const t = setTimeout(async () => {
      const since = addDays(todayKey(), -HISTORY_DAYS);
      const mine = async (c: string, col: string) =>
        (await getDocs(query(collection(db, "circles", c, col), where("day", ">=", since)))).docs.filter((d) => d.get("uid") === user.uid);
      try {
        // القراءات
        const here = new Map((await mine(cid, "readings")).map((d) => [d.id, Number(d.get("count") ?? 0)]));
        const best = new Map<string, { kind: Kind; day: string; count: number }>();
        for (const c of others) {
          try {
            for (const d of await mine(c, "readings")) {
              const n = Number(d.get("count") ?? 0);
              if ((best.get(d.id)?.count ?? 0) < n) best.set(d.id, { kind: d.get("kind"), day: d.get("day"), count: n });
            }
          } catch {}
        }
        for (const [id, r] of best) {
          if (stop) return;
          const cur = here.get(id) ?? 0;
          const n = Math.min(MAX_COUNT[r.kind] ?? r.count, r.count);
          if (n <= cur) continue;
          const ref = doc(db, "circles", cid, "readings", id);
          await (cur ? updateDoc(ref, { count: n, lastAt: serverTimestamp() })
            : setDoc(ref, { uid: user.uid, kind: r.kind, day: r.day, count: n, firstAt: serverTimestamp(), lastAt: serverTimestamp() })).catch(() => {});
        }
        // الورد (الأذكار): لكل ذكر الأكبر
        const wHere = new Map((await mine(cid, "wird")).map((d) => [d.id, (d.get("counts") ?? {}) as Record<string, number>]));
        const wBest = new Map<string, { day: string; counts: Record<string, number>; labels: Record<string, string> }>();
        for (const c of others) {
          try {
            for (const d of await mine(c, "wird")) {
              const w = wBest.get(d.id) ?? { day: String(d.get("day")), counts: {} as Record<string, number>, labels: {} as Record<string, string> };
              for (const [k, v] of Object.entries((d.get("counts") ?? {}) as Record<string, number>)) w.counts[k] = Math.max(w.counts[k] ?? 0, Number(v) || 0);
              Object.assign(w.labels, d.get("labels") ?? {});
              wBest.set(d.id, w);
            }
          } catch {}
        }
        for (const [id, w] of wBest) {
          if (stop) return;
          const cur: Record<string, number> = wHere.get(id) ?? {};
          const up = Object.fromEntries(Object.entries(w.counts).filter(([k, v]) => v > (Number(cur[k]) || 0)));
          if (!Object.keys(up).length) continue;
          await setDoc(doc(db, "circles", cid, "wird", id), { uid: user.uid, day: w.day, counts: { ...cur, ...up }, labels: w.labels, at: serverTimestamp() }, { merge: true }).catch(() => {});
        }
        // الهدايا (سحابة كرم): نفس الهدية بنفس رقمها
        const gHere = new Set((await getDocs(query(collection(db, "circles", cid, "gifts"), where("uid", "==", user.uid)))).docs.map((d) => d.id));
        for (const c of others) {
          try {
            for (const d of (await getDocs(query(collection(db, "circles", c, "gifts"), where("uid", "==", user.uid)))).docs) {
              if (stop) return;
              if (gHere.has(d.id)) continue;
              gHere.add(d.id);
              await setDoc(doc(db, "circles", cid, "gifts", d.id), { uid: user.uid, kind: String(d.get("kind") ?? ""), day: String(d.get("day") ?? ""), mahdi: !!d.get("mahdi"), text: String(d.get("text") ?? ""), at: serverTimestamp() }).catch(() => {});
            }
          } catch {}
        }
      } catch {}
    }, 2500);
    return () => { stop = true; clearTimeout(t); };
  }, [cid, circles, user.uid]);

  // Firestore يحدّث الشاشة فوراً (latency compensation)، فما نحتاج تحديث متفائل يدوي
  const setCount = useCallback(async (kind: Kind, day: string, count: number) => {
    const ref = doc(db, "circles", cid, "readings", readingId(user.uid, kind, day));
    const prev = readings.find((r) => r.uid === user.uid && r.kind === kind && r.day === day);
    const exists = !!prev;
    const n = Math.min(MAX_COUNT[kind], Math.round(count));
    try {
      if (n <= 0) await deleteDoc(ref);
      // أول قراءة باليوم: نحفظ وقتها (firstAt). بعدها نغيّر العدد بس ويبقى الوقت الأول
      else if (exists) await updateDoc(ref, { count: n, lastAt: serverTimestamp() });
      else await setDoc(ref, { uid: user.uid, kind, day, count: n, firstAt: serverTimestamp(), lastAt: serverTimestamp() });
    } catch {
      setError("لم تُحفَظ القراءة. يُرجى المحاولة مرةً أخرى");
      return;
    }
    // فوق الحد اليومي للنقاط: المرة الزيادة هدية، نسأله لمن يهدي ثوابها
    if (n > (prev?.count ?? 0) && n > POINT_CAP[kind]) window.dispatchEvent(new CustomEvent("ahdna:gift", { detail: { kind, day } }));
    // نفس العبادة تنحسب في باقي مجموعاتي
    await Promise.all(circles.filter((c) => c !== cid).map(async (c) => {
      const r = doc(db, "circles", c, "readings", readingId(user.uid, kind, day));
      try {
        if (n <= 0) { await deleteDoc(r); return; }
        if ((await getDoc(r)).exists()) await updateDoc(r, { count: n, lastAt: serverTimestamp() });
        else await setDoc(r, { uid: user.uid, kind, day, count: n, firstAt: serverTimestamp(), lastAt: serverTimestamp() });
      } catch {} // طلعت منها أو انقطع النت: المجموعة المفتوحة هي الأساس
    }));
  }, [cid, circles, user.uid, readings]);

  const addWird = useCallback(async (day: string, deltas: Record<string, number>, labels: Record<string, string>) => {
    const counts = Object.fromEntries(Object.entries(deltas).filter(([, d]) => d).map(([id, d]) => [id, increment(d)]));
    if (!Object.keys(counts).length) return;
    const write = (c: string) => setDoc(doc(db, "circles", c, "wird", wirdId(user.uid, day)), { uid: user.uid, day, counts, labels, at: serverTimestamp() }, { merge: true });
    try {
      await write(cid);
    } catch {
      setError("لم يُحفَظ الورد. يُرجى المحاولة مرةً أخرى");
      return;
    }
    await Promise.all(circles.filter((c) => c !== cid).map((c) => write(c).catch(() => {})));
  }, [cid, circles, user.uid]);

  const updateProfile = useCallback(async (patch: Partial<Pick<Profile, "name" | "photo" | "gender" | "age">>) => {
    const p: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.name !== undefined) p.name = patch.name.trim().slice(0, 30);
    if (patch.photo !== undefined) p.photo = patch.photo;
    if (patch.gender !== undefined) p.gender = patch.gender;
    if (patch.age !== undefined) p.age = patch.age;
    await updateDoc(doc(db, "circles", cid, "members", user.uid), p);
    // الجنس والفئة العمرية يتسجّلون في كل مجموعاتي
    const shared: Record<string, unknown> = {};
    if (patch.gender !== undefined) shared.gender = patch.gender;
    if (patch.age !== undefined) shared.age = patch.age;
    if (Object.keys(shared).length) await Promise.all(circles.filter((c) => c !== cid).map((c) =>
      updateDoc(doc(db, "circles", c, "members", user.uid), { ...shared, updatedAt: serverTimestamp() }).catch(() => {})));
  }, [cid, circles, user.uid]);

  const updateSettings = useCallback(async (patch: Partial<Settings & { name: string }>) => {
    await updateDoc(doc(db, "circles", cid), patch);
  }, [cid]);

  const leave = useCallback(async () => {
    setLeaving(true);
    try { await leaveCircle(user.uid, cid, circles); } catch (e) { setLeaving(false); throw e; }
  }, [cid, circles, user.uid]);

  const switchTo = useCallback(async (c: string) => { if (c !== cid) await switchCircle(user.uid, c, circles); }, [cid, circles, user.uid]);

  const index = useMemo(() => indexReadings(readings), [readings]);

  // انحذف من المجموعة أو صار خطأ بالصلاحيات: يرجع يختار مجموعة
  if (leaving) return <Loading />;
  if (denied) return <Shell><p>لا يمكنك فتح هذه المجموعة.</p><button className="btn mt-6 border-white/30" onClick={() => dropCircle(user.uid, cid, circles)}>العودة إلى مجموعاتي</button><SignOutButton /></Shell>;
  const me = profiles?.find((p) => p.id === user.uid);
  if (!profiles || !circle || !me) return <Loading />;
  const members = [me, ...profiles.filter((p) => p.id !== me.id).sort((a, b) => (a.id < b.id ? -1 : 1))];
  const settings = { cycleStart: circle.cycleStart, hijriOffset: circle.hijriOffset };

  return (
    <AppContext.Provider value={{ me, members, circle, settings, index, readings, wird, today, synced, error, setCount, addWird, updateProfile, updateSettings, leave, circles, switchTo, addGroup }}>
      {children}
    </AppContext.Provider>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-band px-6 text-center text-band-ink">
      <div className="grid max-w-sm justify-items-center">{children}</div>
    </main>
  );
}

export function SignOutButton({ className = "btn mt-6 border-white/30" }: { className?: string }) {
  return (
    <button className={className} onClick={async () => { const { auth } = await import("@/lib/firebase"); await auth.signOut(); }}>
      تسجيل الخروج
    </button>
  );
}
