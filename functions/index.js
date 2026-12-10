// إشعارات فورية: رسالة جديدة في «أمان القائم» أو صورة جديدة في المعرض توصل للباقين على أجهزتهم.
// أجهزة كل شخص محفوظة في reminders/{uid}.tokens (نفس أجهزة تذكير دعاء العهد).
import { initializeApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { setGlobalOptions } from "firebase-functions/v2";

initializeApp();
setGlobalOptions({ region: "me-central2", maxInstances: 3 });
const db = getFirestore();

async function notifyOthers(cid, from, data) {
  const members = await db.collection(`circles/${cid}/members`).get();
  const name = members.docs.find((d) => d.id === from)?.get("name") || "شخص";
  for (const m of members.docs) {
    if (m.id === from) continue;
    const ref = db.doc(`reminders/${m.id}`);
    const tokens = (await ref.get()).get("tokens") || [];
    if (!tokens.length) continue;
    const res = await getMessaging().sendEachForMulticast({
      tokens,
      data: { ...data(name), cid },
      webpush: { headers: { Urgency: "high", TTL: "86400" } },
    });
    // نشيل الأجهزة اللي ما عاد تستقبل
    const dead = tokens.filter((_, i) => {
      const code = res.responses[i].error?.code || "";
      return code.includes("registration-token-not-registered") || code.includes("invalid-registration-token") || code.includes("invalid-argument");
    });
    if (dead.length) await ref.update({ tokens: FieldValue.arrayRemove(...dead) }).catch(() => {});
  }
}

export const onNote = onDocumentCreated("circles/{cid}/notes/{id}", async (e) => {
  const n = e.data?.data();
  if (!n?.uid) return;
  const text = String(n.text || "");
  await notifyOthers(e.params.cid, n.uid, (name) => ({
    type: "note", title: `💌 رسالة من ${name}`, body: text.length > 140 ? text.slice(0, 139) + "…" : text, url: "/support/",
  }));
});

export const onPhoto = onDocumentCreated("circles/{cid}/gallery/{id}", async (e) => {
  const p = e.data?.data();
  if (!p?.uid) return;
  await notifyOthers(e.params.cid, p.uid, (name) => ({
    type: "photo", title: "📷 معرضنا", body: `${name} أضاف صورة جديدة`, url: "/gallery/",
  }));
});
