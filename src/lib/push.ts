import { doc, getDoc } from "firebase/firestore";
import { db } from "./firebase";

/**
 * إشعارات فورية مجانية: بعد ما ترسل رسالة أو صورة، الجهاز نفسه يطلب من GitHub يشغّل مهمة
 * الإشعارات (.github/workflows/reminders.yml) على طول بدل ما تنتظر موعدها كل نص ساعة.
 * الرمز محفوظ في circles/{cid}/private/push (يقراه أفراد المجموعة بس)، وصلاحيته تشغيل المهام في المستودع فقط.
 */
const DISPATCH = "https://api.github.com/repos/aryiaali/ahdna/actions/workflows/reminders.yml/dispatches";
const LAST = "ahdna:pushPing";
/** المهمة تاخذ حوالي نص دقيقة، وأي رسالة توصل قبل ما تبدأ تنرسل معها */
const GAP = 40_000;

export async function pushToken(cid: string): Promise<string | null> {
  try { return ((await getDoc(doc(db, "circles", cid, "private", "push"))).get("token") as string | undefined) ?? null; }
  catch { return null; }
}

/** يرجّع رقم استجابة GitHub (204 = تمام) أو null لو ما فيه رمز */
export async function dispatchNow(token: string): Promise<number> {
  const r = await fetch(DISPATCH, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" },
    body: JSON.stringify({ ref: "main" }),
  });
  return r.status;
}

let timer: ReturnType<typeof setTimeout> | null = null;

/** ينادى بعد إرسال رسالة أو صورة. ما يوقف شي لو فشل: الموعد الدوري كل نص ساعة يغطّي */
export function pingPush(circles: string[], current: string) {
  const go = async () => {
    timer = null;
    try { localStorage.setItem(LAST, String(Date.now())); } catch {}
    for (const cid of [current, ...circles.filter((c) => c !== current)]) {
      const t = await pushToken(cid);
      if (t) { await dispatchNow(t).catch(() => {}); return; }
    }
  };
  let last = 0;
  try { last = Number(localStorage.getItem(LAST) || 0); } catch {}
  const wait = last + GAP - Date.now();
  if (timer) return; // فيه تشغيل منتظر بيغطّي هذي بعد
  if (wait <= 0) void go();
  else timer = setTimeout(go, wait);
}
