"use client";

import { useEffect, useState } from "react";
import { deleteDoc, doc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { dispatchNow, pushToken } from "@/lib/push";
import { useApp } from "./AppData";
import { useG } from "./useG";

const NEW_TOKEN = "https://github.com/settings/personal-access-tokens/new";

/** «الإشعارات الفورية»: رمز GitHub يخلي الرسائل والصور توصل خلال دقيقة بدل نص ساعة، ببلاش */
export default function PushSettings() {
  const { me, circle } = useApp();
  const G = useG();
  const [has, setHas] = useState<boolean | null>(null);
  const [edit, setEdit] = useState(false);
  const [v, setV] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { pushToken(circle.id).then((t) => setHas(!!t)); }, [circle.id]);

  const save = async () => {
    const t = v.trim();
    if (!/^(github_pat_|ghp_)[A-Za-z0-9_]{20,}$/.test(t)) { setMsg("هذا لا يبدو رمزًا من GitHub. يبدأ الرمز عادةً بـ github_pat_"); return; }
    setBusy(true); setMsg("");
    try {
      // نجرّبه قبل الحفظ: 204 يعني GitHub شغّل المهمة
      const code = await dispatchNow(t);
      if (code !== 204) { setMsg(code === 401 ? "الرمز غير صحيح أو منتهي. يُرجى إنشاء رمز جديد." : code === 403 || code === 404 ? "الرمز لا يملك صلاحية «Actions: Read and write» على مستودع ahdna." : "تعذّر التحقّق من الرمز. يُرجى المحاولة مرةً أخرى."); return; }
      await setDoc(doc(db, "circles", circle.id, "private", "push"), { token: t, by: me.id, at: serverTimestamp() });
      setHas(true); setEdit(false); setV(""); setMsg("تمّ التفعيل ✓ وصلت تجربة إلى GitHub.");
    } catch { setMsg("لم يُحفَظ الرمز. يُرجى المحاولة مرةً أخرى."); }
    finally { setBusy(false); }
  };

  const off = async () => {
    if (!confirm("إيقاف الإشعارات الفورية؟ ستصل الرسائل والصور كلَّ نصف ساعة كما كانت.")) return;
    try { await deleteDoc(doc(db, "circles", circle.id, "private", "push")); setHas(false); setMsg(""); }
    catch { setMsg("لم يُحذَف الرمز. يُرجى المحاولة مرةً أخرى."); }
  };

  return (
    <section className="card grid gap-3 p-5" aria-labelledby="push-t">
      <h2 id="push-t" className="font-serif text-2xl font-bold">الإشعارات الفورية</h2>
      <p className="text-sm text-mute">
        إشعارات رسائل «أمان القائم» وصور «معرضنا» تصل كلَّ نصف ساعة. ومع رمزٍ من GitHub تصل خلال دقيقة تقريبًا، مجانًا.
      </p>
      {has === null ? <p className="text-sm text-mute" role="status">جارٍ التحميل…</p>
        : has && !edit ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-ahd">مفعّلة لهذه المجموعة ✓</span>
            <button className="btn min-h-11 text-sm" onClick={() => setEdit(true)}>تغيير الرمز</button>
            <button className="btn min-h-11 text-sm" onClick={off}>إيقاف</button>
          </div>
        ) : (
          <>
            <ol className="list-decimal space-y-1 ps-5 text-sm leading-relaxed">
              <li><a href={NEW_TOKEN} target="_blank" rel="noreferrer" className="font-bold text-ahd underline">صفحة إنشاء رمز في GitHub ↗</a> (بحساب aryiaali).</li>
              <li>الاسم: <b>ahdna</b>، والمدة: سنة.</li>
              <li>Repository access ← <b>Only select repositories</b> ← <b>ahdna</b>.</li>
              <li>Permissions ← Repository ← <b>Actions</b> ← <b>Read and write</b> (ولا شيء غيرها).</li>
              <li>Generate token، ثم {G("انسخه والصقه", "انسخيه والصقيه")} هنا:</li>
            </ol>
            <div className="flex gap-2">
              <input type="password" dir="ltr" autoComplete="off" value={v} onChange={(e) => setV(e.target.value)} placeholder="github_pat_…"
                aria-label="رمز GitHub" className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-card px-3 text-sm" />
              <button className="btn-solid min-h-11 shrink-0 text-sm" onClick={save} disabled={busy || !v.trim()}>{busy ? "جارٍ التحقّق…" : "تفعيل"}</button>
            </div>
            <small className="text-xs text-mute">يُحفَظ الرمز لأفراد هذه المجموعة فقط، وصلاحيته تشغيل مهمة الإشعارات لا غير.</small>
            {has && <button className="btn min-h-11 w-fit text-sm" onClick={() => { setEdit(false); setV(""); setMsg(""); }}>إلغاء</button>}
          </>
        )}
      {msg && <p className="text-sm" role="status">{msg}</p>}
    </section>
  );
}
