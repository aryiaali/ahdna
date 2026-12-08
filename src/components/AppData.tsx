"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { collection, deleteDoc, doc, getDoc, onSnapshot, query, serverTimestamp, setDoc, updateDoc, where, type FirestoreError, type Timestamp } from "firebase/firestore";
import type { User } from "firebase/auth";
import { db } from "@/lib/firebase";
import { addDays, todayKey } from "@/lib/dates";
import { indexReadings, type ReadingIndex } from "@/lib/stats";
import WhoAmI from "./WhoAmI";
import { wirdId, type WirdDay } from "@/lib/wird";
import { MAX_COUNT, readingId, type Kind, type Profile, type Reading, type Settings } from "@/lib/types";

type Ctx = {
  me: Profile;
  /** أنا أولاً، بعدين شريكي (إذا سجّل دخول) */
  members: Profile[];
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
  saveWird: (day: string, counts: Record<string, number>, labels: Record<string, string>) => Promise<void>;
  updateProfile: (patch: Partial<Pick<Profile, "name" | "photo">>) => Promise<void>;
  updateSettings: (patch: Partial<Settings>) => Promise<void>;
};

const AppContext = createContext<Ctx | null>(null);

export const useApp = () => {
  const c = useContext(AppContext);
  if (!c) throw new Error("useApp outside AppData");
  return c;
};

const HISTORY_DAYS = 400;

export default function AppData({ user, children }: { user: User; children: React.ReactNode }) {
  const [profiles, setProfiles] = useState<Profile[] | null>(null);
  const [readings, setReadings] = useState<Reading[]>([]);
  const [wird, setWird] = useState<WirdDay[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [today, setToday] = useState(todayKey);
  const [synced, setSynced] = useState(false);
  const [error, setError] = useState("");
  const [denied, setDenied] = useState(false);

  // "اليوم" يتحدّث عند منتصف الليل أو الرجوع للتطبيق
  useEffect(() => {
    const tick = () => setToday(todayKey());
    const t = setInterval(tick, 60_000);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", tick); };
  }, []);

  // أول دخول: ننشئ الملف الشخصي والإعدادات إذا ما كانت موجودة
  useEffect(() => {
    (async () => {
      try {
        const meRef = doc(db, "users", user.uid);
        if (!(await getDoc(meRef)).exists()) {
          await setDoc(meRef, { name: "", photo: null, updatedAt: serverTimestamp() }); // الاسم يختاره من «مين أنت؟»
        }
        const sRef = doc(db, "settings", "shared");
        if (!(await getDoc(sRef)).exists()) {
          await setDoc(sRef, { cycleStart: todayKey(), hijriOffset: 0 });
        }
      } catch (e) {
        if ((e as FirestoreError).code === "permission-denied") setDenied(true);
      }
    })();
  }, [user]);

  // اشتراك مباشر: أي تغيير من الطرف الثاني يوصل فوراً
  useEffect(() => {
    const onErr = (e: FirestoreError) => {
      if (e.code === "permission-denied") setDenied(true);
      else setError("انقطع الاتصال، بنحاول مرة ثانية…");
    };
    const since = addDays(todayKey(), -HISTORY_DAYS);
    const unsubs = [
      onSnapshot(collection(db, "users"), (s) => {
        setProfiles(s.docs.map((d) => ({ id: d.id, name: String(d.get("name") ?? ""), photo: (d.get("photo") as string) ?? null })));
      }, onErr),
      onSnapshot(query(collection(db, "readings"), where("day", ">=", since)), { includeMetadataChanges: true }, (s) => {
        setReadings(s.docs.map((d) => {
          // "estimate": وقت تقريبي من الجهاز لين يأكده السيرفر، عشان يطلع في الجدول على طول
          const x = d.data({ serverTimestamps: "estimate" });
          return { uid: x.uid, kind: x.kind, day: x.day, count: x.count, firstAt: (x.firstAt as Timestamp | undefined)?.toMillis?.() ?? null };
        }));
        setSynced(!s.metadata.fromCache);
        if (!s.metadata.fromCache) setError("");
      }, onErr),
      onSnapshot(query(collection(db, "wird"), where("day", ">=", since)), (s) => {
        setWird(s.docs.map((d) => ({ uid: d.get("uid"), day: d.get("day"), counts: d.get("counts") ?? {}, labels: d.get("labels") ?? {} })));
      }, onErr),
      onSnapshot(doc(db, "settings", "shared"), (s) => {
        if (s.exists()) setSettings({ cycleStart: s.get("cycleStart"), hijriOffset: s.get("hijriOffset") ?? 0 });
      }, onErr),
    ];
    return () => unsubs.forEach((u) => u());
  }, []);

  // Firestore يحدّث الشاشة فوراً (latency compensation)، فما نحتاج تحديث متفائل يدوي
  const setCount = useCallback(async (kind: Kind, day: string, count: number) => {
    const ref = doc(db, "readings", readingId(user.uid, kind, day));
    const exists = readings.some((r) => r.uid === user.uid && r.kind === kind && r.day === day);
    const n = Math.min(MAX_COUNT[kind], Math.round(count));
    try {
      if (n <= 0) await deleteDoc(ref);
      // أول قراءة باليوم: نحفظ وقتها (firstAt). بعدها نغيّر العدد بس ويبقى الوقت الأول
      else if (exists) await updateDoc(ref, { count: n, lastAt: serverTimestamp() });
      else await setDoc(ref, { uid: user.uid, kind, day, count: n, firstAt: serverTimestamp(), lastAt: serverTimestamp() });
    } catch {
      setError("ما انحفظت القراءة، حاول مرة ثانية");
    }
  }, [user.uid, readings]);

  const saveWird = useCallback(async (day: string, counts: Record<string, number>, labels: Record<string, string>) => {
    const ref = doc(db, "wird", wirdId(user.uid, day));
    try {
      if (!Object.keys(counts).length) await deleteDoc(ref);
      else await setDoc(ref, { uid: user.uid, day, counts, labels, at: serverTimestamp() });
    } catch {}
  }, [user.uid]);

  const updateProfile = useCallback(async (patch: Partial<Pick<Profile, "name" | "photo">>) => {
    const cur = profiles?.find((p) => p.id === user.uid);
    await setDoc(doc(db, "users", user.uid), {
      name: (patch.name ?? cur?.name ?? "").slice(0, 30),
      photo: patch.photo !== undefined ? patch.photo : (cur?.photo ?? null),
      updatedAt: serverTimestamp(),
    });
  }, [profiles, user.uid]);

  const updateSettings = useCallback(async (patch: Partial<Settings>) => {
    if (!settings) return;
    await setDoc(doc(db, "settings", "shared"), { ...settings, ...patch });
  }, [settings]);

  const index = useMemo(() => indexReadings(readings), [readings]);

  if (denied) return <NotAllowed email={user.email} />;
  const me = profiles?.find((p) => p.id === user.uid);
  if (!profiles || !settings || !me) {
    return <div className="grid min-h-dvh place-items-center text-mute" aria-busy="true">لحظة…</div>;
  }
  if (!me.name.trim()) {
    return <WhoAmI others={profiles.filter((p) => p.id !== me.id)} onPick={(name) => updateProfile({ name })} />;
  }
  const members = [me, ...profiles.filter((p) => p.id !== me.id).sort((a, b) => (a.id < b.id ? -1 : 1))];

  return (
    <AppContext.Provider value={{ me, members, settings, index, readings, wird, today, synced, error, setCount, saveWird, updateProfile, updateSettings }}>
      {children}
    </AppContext.Provider>
  );
}

function NotAllowed({ email }: { email: string | null }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-band px-6 text-center text-band-ink">
      <div className="max-w-sm">
        <h1 className="font-serif text-4xl font-bold">هذا التطبيق خاص</h1>
        <p className="mt-3 text-band-mute">
          الحساب <span dir="ltr" className="font-mono">{email}</span> مو من الحسابين المسموح لهم.
        </p>
        <SignOutButton />
      </div>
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
