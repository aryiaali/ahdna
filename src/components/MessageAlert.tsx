"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { collection, limit, onSnapshot, orderBy, query, type Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useApp } from "./AppData";
import Link from "./Link";
import { displayName } from "./Avatar";
export const SEEN_KEY = "ahdna:notesSeen";

type Latest = { id: string; uid: string; text: string; at: number };

/** آخر رسالة في «أمان القائم» للمجموعة المفتوحة */
function useLatestNote() {
  const { circle } = useApp();
  // undefined = لسه ما تحمّلت، null = ما فيه رسائل
  const [latest, setLatest] = useState<Latest | null | undefined>(undefined);
  useEffect(() => {
    setLatest(undefined);
    const q = query(collection(db, "circles", circle.id, "notes"), orderBy("at", "desc"), limit(1));
    return onSnapshot(q, (s) => {
      const d = s.docs[0];
      if (!d) return setLatest(null);
      const at = (d.get("at") as Timestamp | null)?.toMillis() ?? Date.now();
      setLatest({ id: d.id, uid: String(d.get("uid")), text: String(d.get("text") ?? ""), at });
    }, () => {});
  }, [circle.id]);
  return latest;
}

const onSupport = (path: string) => path.replace(/\/$/, "") === "/support";

/** فيه رسالة جديدة من غيري ما شفتها؟ (للنقطة على «أمان القائم» تحت) */
export function useUnread() {
  const { me } = useApp();
  const latest = useLatestNote();
  const path = usePathname();
  if (!latest || latest.uid === me.id || onSupport(path)) return false;
  let seen = 0;
  try { seen = Number(localStorage.getItem(SEEN_KEY) || 0); } catch {}
  return latest.at > seen;
}

/**
 * إشعار داخل التطبيق لما توصل رسالة جديدة وانت مو في صفحة المحادثة.
 * ولو التطبيق مفتوح بس بالخلفية، ومسموح بالإشعارات، يطلع إشعار من الجهاز.
 */
export default function MessageAlert() {
  const { me, members } = useApp();
  const latest = useLatestNote();
  const path = usePathname();
  const first = useRef<string | null | undefined>(undefined);
  const [toast, setToast] = useState<Latest | null>(null);

  useEffect(() => {
    if (latest === undefined) { first.current = undefined; return; }
    if (first.current === undefined) { first.current = latest?.id ?? null; return; }
    if (!latest || latest.id === first.current) return;
    first.current = latest.id;
    if (latest.uid === me.id || onSupport(path)) return;
    const from = displayName(members.find((m) => m.id === latest.uid), me.id);
    setToast(latest);
    if (typeof document !== "undefined" && document.hidden && "Notification" in window && Notification.permission === "granted") {
      navigator.serviceWorker?.ready.then((r) => r.showNotification(`💌 رسالة من ${from}`, {
        body: latest.text.slice(0, 140), icon: "/icon-192.png", badge: "/icon-192.png", dir: "rtl", lang: "ar",
        tag: "note", data: { url: "/support/" },
      })).catch(() => {});
    }
  }, [latest, me.id, members, path]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 9000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => { if (onSupport(path)) setToast(null); }, [path]);

  if (!toast) return null;
  const from = displayName(members.find((m) => m.id === toast.uid), me.id);
  return (
    <div role="status" className="fixed inset-x-3 top-[calc(12px+env(safe-area-inset-top))] z-50 mx-auto flex max-w-md items-start gap-2 rounded-2xl border border-line bg-card p-4 shadow-xl">
      <Link href="/support/" onClick={() => setToast(null)} className="flex min-w-0 flex-1 items-start gap-3">
        <span className="text-2xl" aria-hidden>💌</span>
        <span className="min-w-0 flex-1">
          <b className="block">رسالة جديدة من {from}</b>
          <span className="line-clamp-2 text-sm text-mute">{toast.text}</span>
        </span>
      </Link>
      <button onClick={() => setToast(null)} aria-label="إغلاق" className="-m-1 p-1 text-mute">✕</button>
    </div>
  );
}
