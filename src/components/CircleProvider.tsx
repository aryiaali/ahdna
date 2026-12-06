"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { addDays, todayKey } from "@/lib/dates";
import { indexReadings, type ReadingIndex } from "@/lib/stats";
import type { Circle, Kind, Profile, Reading } from "@/lib/types";

type Ctx = {
  me: Profile;
  circle: Circle;
  members: Profile[]; // أنا أولاً
  readings: Reading[];
  index: ReadingIndex;
  today: string;
  live: boolean;
  error: string;
  setCount: (kind: Kind, day: string, count: number) => Promise<void>;
  updateProfile: (patch: Partial<Pick<Profile, "display_name" | "avatar_path">>) => Promise<void>;
  setCircle: (c: Circle) => void;
  avatarUrl: (p: Profile) => string | null;
};

const CircleContext = createContext<Ctx | null>(null);

export const useCircle = () => {
  const c = useContext(CircleContext);
  if (!c) throw new Error("useCircle outside CircleProvider");
  return c;
};

const HISTORY_DAYS = 400;

export default function CircleProvider({
  initial,
  children,
}: {
  initial: { me: Profile; circle: Circle; members: Profile[]; readings: Reading[] };
  children: React.ReactNode;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [me, setMe] = useState(initial.me);
  const [circle, setCircle] = useState(initial.circle);
  const [members, setMembers] = useState(initial.members);
  const [readings, setReadings] = useState(initial.readings);
  const [today, setToday] = useState(todayKey);
  const [live, setLive] = useState(false);
  const [error, setError] = useState("");
  // "اليوم" يعتمد على توقيت الجهاز، فما نرسم شي على السيرفر (سيرفر Vercel على UTC)
  const [mounted, setMounted] = useState(false);
  const pending = useRef(new Map<string, Promise<unknown>>());

  // تحديث "اليوم" عند منتصف الليل أو الرجوع للتطبيق
  useEffect(() => {
    setMounted(true);
    const tick = () => setToday(todayKey());
    const t = setInterval(tick, 60_000);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", tick); };
  }, []);

  const refetch = useCallback(async () => {
    const since = addDays(todayKey(), -HISTORY_DAYS);
    const [{ data: r }, { data: m }, { data: c }] = await Promise.all([
      supabase.from("readings").select("user_id,circle_id,kind,day,count").eq("circle_id", circle.id).gte("day", since),
      supabase.from("profiles").select("id,display_name,avatar_path,circle_id,updated_at").eq("circle_id", circle.id),
      supabase.from("circles").select("id,name,invite_code,cycle_start,max_members,hijri_offset").eq("id", circle.id).single(),
    ]);
    if (r) setReadings(r as Reading[]);
    if (m) setMembers(sortMembers(m as Profile[], me.id));
    if (c) setCircle(c as Circle);
  }, [supabase, circle.id, me.id]);

  // Realtime: أي تغيير من الطرف الثاني يوصل فوراً
  useEffect(() => {
    const ch = supabase
      .channel(`circle:${circle.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "readings", filter: `circle_id=eq.${circle.id}` }, (p) => {
        setReadings((prev) => {
          const old = (p.old ?? {}) as Partial<Reading>;
          const row = p.new as Reading;
          const same = (a: Partial<Reading>, b: Partial<Reading>) => a.user_id === b.user_id && a.kind === b.kind && a.day === b.day;
          if (p.eventType === "DELETE") return prev.filter((x) => !same(x, old));
          return [...prev.filter((x) => !same(x, row)), row];
        });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles", filter: `circle_id=eq.${circle.id}` }, () => refetch())
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "circles", filter: `id=eq.${circle.id}` }, (p) =>
        setCircle((c) => ({ ...c, ...(p.new as Circle) })),
      )
      .subscribe((status) => {
        setLive(status === "SUBSCRIBED");
        if (status === "SUBSCRIBED") refetch(); // نلحق أي شي فاتنا
      });
    return () => { supabase.removeChannel(ch); };
  }, [supabase, circle.id, refetch]);

  const setCount = useCallback(
    async (kind: Kind, day: string, count: number) => {
      const key = `${kind}:${day}`;
      const prevRows = readings;
      // تحديث متفائل
      setReadings((prev) => {
        const rest = prev.filter((x) => !(x.user_id === me.id && x.kind === kind && x.day === day));
        return count > 0 ? [...rest, { user_id: me.id, circle_id: circle.id, kind, day, count }] : rest;
      });
      const run = async () => {
        await pending.current.get(key);
        const q =
          count > 0
            ? supabase.from("readings").upsert({ user_id: me.id, circle_id: circle.id, kind, day, count: Math.min(count, 100) })
            : supabase.from("readings").delete().match({ user_id: me.id, kind, day });
        const { error: e } = await q;
        if (e) {
          setReadings(prevRows);
          setError("ما انحفظت القراءة، تأكد من الاتصال وحاول مرة ثانية");
        } else setError("");
      };
      const p = run();
      pending.current.set(key, p);
      await p;
    },
    [supabase, me.id, circle.id, readings],
  );

  const updateProfile = useCallback(
    async (patch: Partial<Pick<Profile, "display_name" | "avatar_path">>) => {
      const { data, error: e } = await supabase.from("profiles").update(patch).eq("id", me.id).select().single();
      if (e) throw e;
      const p = data as Profile;
      setMe(p);
      setMembers((ms) => sortMembers(ms.map((m) => (m.id === p.id ? p : m)), p.id));
    },
    [supabase, me.id],
  );

  const avatarUrl = useCallback(
    (p: Profile) => {
      if (!p.avatar_path) return null;
      const { data } = supabase.storage.from("avatars").getPublicUrl(p.avatar_path);
      return `${data.publicUrl}?v=${encodeURIComponent(p.updated_at ?? "")}`;
    },
    [supabase],
  );

  const index = useMemo(() => indexReadings(readings), [readings]);

  return (
    <CircleContext.Provider
      value={{ me, circle, members, readings, index, today, live, error, setCount, updateProfile, setCircle, avatarUrl }}
    >
      {mounted ? children : <div className="grid min-h-dvh place-items-center text-mute" aria-busy="true">…</div>}
    </CircleContext.Provider>
  );
}

export function sortMembers(ms: Profile[], meId: string) {
  return [...ms].sort((a, b) => (a.id === meId ? -1 : b.id === meId ? 1 : a.id < b.id ? -1 : 1));
}
