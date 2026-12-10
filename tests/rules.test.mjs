// اختبار قواعد الحماية على المحاكي.
// يشتغل من مجلد منفصل، لأن مكتبة الاختبار تتعارض مع firebase 13 اللي يستخدمه التطبيق:
//   mkdir /tmp/rt && cp tests/rules.test.mjs firestore.rules /tmp/rt/ && cd /tmp/rt
//   npm i @firebase/rules-unit-testing firebase@12 firebase-tools
//   npx firebase emulators:exec --only firestore --project demo-ahdna "node rules.test.mjs"

import { initializeTestEnvironment, assertSucceeds, assertFails } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc, deleteDoc, serverTimestamp, getDocs, collection, writeBatch, increment, deleteField } from "firebase/firestore";
import fs from "fs";

const env = await initializeTestEnvironment({
  projectId: "demo-ahdna",
  firestore: { rules: fs.readFileSync(new URL("./firestore.rules", import.meta.url), "utf8"), host: "127.0.0.1", port: 8080 },
});
const ctx = (uid) => env.authenticatedContext(uid).firestore();
const A = ctx("a"), B = ctx("b"), X = ctx("x");
const anon = env.unauthenticatedContext().firestore();
let pass = 0, fail = 0;
// نسخة تجريبية بالدعوة: «a» و«b» أصلاً في مجموعة قديمة، و«x» غريب
const seed = (uid, data) => env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), "users", uid), data));
const t = async (name, p) => { try { await p; pass++; console.log("✓", name); } catch (e) { fail++; console.log("✗", name, e.message?.slice(0, 120)); } };
const ok = (n, p) => t(n, assertSucceeds(p)), no = (n, p) => t(n, assertFails(p));
const jpeg = "data:image/jpeg;base64," + "A".repeat(30000);
const now = serverTimestamp;

// نفس اللي يسويه التطبيق (src/lib/circle.ts)
function create(db, uid, cid, code, over = {}) {
  const b = writeBatch(db);
  b.set(doc(db, "codes", code), { circle: cid });
  b.set(doc(db, "circles", cid), { name: "بيتنا", code, owner: uid, createdAt: now(), cycleStart: "2026-12-07", hijriOffset: 0, memberCount: 1, ...over });
  b.set(doc(db, "circles", cid, "members", uid), { name: "آريا", photo: null, updatedAt: now(), code });
  b.set(doc(db, "users", uid), { circle: cid, updatedAt: now() });
  return b.commit();
}
function join(db, uid, cid, code, inc = 1) {
  const b = writeBatch(db);
  b.set(doc(db, "circles", cid, "members", uid), { name: "عضو", photo: null, updatedAt: now(), code });
  if (inc) b.update(doc(db, "circles", cid), { memberCount: increment(inc) });
  b.set(doc(db, "users", uid), { circle: cid, updatedAt: now() });
  return b.commit();
}
function leave(db, uid, cid) {
  const b = writeBatch(db);
  b.delete(doc(db, "circles", cid, "members", uid));
  b.update(doc(db, "circles", cid), { memberCount: increment(-1) });
  b.set(doc(db, "users", uid), { circle: null, updatedAt: now() });
  return b.commit();
}

// --- إنشاء مجموعة ---
await no("stranger X creates a circle (invite only)", create(X, "x", "cx", "XXXX23"));
await seed("a", { circle: "old" });
await no("bad code format", create(A, "a", "c1", "ABC1O0"));
await no("owner is someone else", create(A, "a", "c1", "BAYT23", { owner: "b" }));
await no("memberCount 5 at creation", create(A, "a", "c1", "BAYT23", { memberCount: 5 }));
await ok("A creates circle c1", create(A, "a", "c1", "BAYT23"));
await no("X reuses taken code for own circle", create(X, "x", "c2", "BAYT23"));
await no("X overwrites code doc", setDoc(doc(X, "codes/BAYT23"), { circle: "cx" }));
await no("X lists codes", getDocs(collection(X, "codes")));
await ok("X gets a code by value", getDoc(doc(X, "codes/BAYT23")));
await no("signed out reads code", getDoc(doc(anon, "codes/BAYT23")));
await no("X points own user doc at c1", setDoc(doc(X, "users/x"), { circle: "c1", updatedAt: now() }));
await no("X reads A's pointer", getDoc(doc(X, "users/a")));

// --- غريب ما يشوف شي ---
await no("X reads circle", getDoc(doc(X, "circles/c1")));
await no("X lists members", getDocs(collection(X, "circles/c1/members")));
await no("X lists readings", getDocs(collection(X, "circles/c1/readings")));
await no("X writes reading in c1", setDoc(doc(X, "circles/c1/readings/x_ahd_2026-12-07"), { uid: "x", kind: "ahd", day: "2026-12-07", count: 1, firstAt: now(), lastAt: now() }));

// --- الانضمام ---
await no("X joins with wrong code", join(X, "x", "c1", "ZZZZ22"));
await no("X joins without bumping count", join(X, "x", "c1", "BAYT23", 0));
await no("X joins bumping count by 2", join(X, "x", "c1", "BAYT23", 2));
await no("X bumps count without member doc", updateDoc(doc(X, "circles/c1"), { memberCount: increment(1) }));
await ok("B joins with code", join(B, "b", "c1", "BAYT23"));
await ok("B reads circle", getDoc(doc(B, "circles/c1")));
await ok("B lists members", getDocs(collection(B, "circles/c1/members")));
await no("B changes code", updateDoc(doc(B, "circles/c1"), { code: "ZZZZ22" }));
await no("B changes owner", updateDoc(doc(B, "circles/c1"), { owner: "b" }));
await no("B sets memberCount", updateDoc(doc(B, "circles/c1"), { memberCount: 1 }));
await ok("B renames circle", updateDoc(doc(B, "circles/c1"), { name: "أهلنا" }));
await ok("B sets hijri offset -1", updateDoc(doc(B, "circles/c1"), { hijriOffset: -1 }));
await no("B offset 5", updateDoc(doc(B, "circles/c1"), { hijriOffset: 5 }));

// --- الملف الشخصي داخل المجموعة ---
await ok("A sets photo", updateDoc(doc(A, "circles/c1/members/a"), { photo: jpeg, updatedAt: now() }));
await no("A photo not jpeg", updateDoc(doc(A, "circles/c1/members/a"), { photo: "https://evil/x.png", updatedAt: now() }));
await no("A name too long", updateDoc(doc(A, "circles/c1/members/a"), { name: "x".repeat(31), updatedAt: now() }));
await no("A extra field", updateDoc(doc(A, "circles/c1/members/a"), { admin: true, updatedAt: now() }));
await no("A edits B's profile", updateDoc(doc(A, "circles/c1/members/b"), { name: "x", updatedAt: now() }));
await no("A changes own code", updateDoc(doc(A, "circles/c1/members/a"), { code: "ZZZZ22", updatedAt: now() }));
await no("A deletes B (kick) ", deleteDoc(doc(A, "circles/c1/members/b")));

// --- القراءات والورد والرسائل ---
const R = (db, id) => doc(db, "circles/c1/readings", id);
const ts = { firstAt: now(), lastAt: now() };
await ok("A records reading", setDoc(R(A, "a_ashura_2026-12-07"), { uid: "a", kind: "ashura", day: "2026-12-07", count: 1, ...ts }));
await ok("A records riwaya", setDoc(R(A, "a_riwaya_2026-12-07"), { uid: "a", kind: "riwaya", day: "2026-12-07", count: 3, ...ts }));
await ok("A records amal", setDoc(R(A, "a_amal_2026-12-07"), { uid: "a", kind: "amal", day: "2026-12-07", count: 2, ...ts }));
await no("A unknown kind", setDoc(R(A, "a_other_2026-12-07"), { uid: "a", kind: "other", day: "2026-12-07", count: 1, ...ts }));
await ok("A records layl", setDoc(R(A, "a_layl_2026-12-07"), { uid: "a", kind: "layl", day: "2026-12-07", count: 1, ...ts }));
await no("A fake time", setDoc(R(A, "a_ahd_2026-12-07"), { uid: "a", kind: "ahd", day: "2026-12-07", count: 1, firstAt: new Date(2020, 0, 1), lastAt: now() }));
await ok("A updates count keeping firstAt", updateDoc(R(A, "a_ashura_2026-12-07"), { count: 3, lastAt: now() }));
await no("A rewrites firstAt", updateDoc(R(A, "a_ashura_2026-12-07"), { count: 4, firstAt: now(), lastAt: now() }));
await no("A writes reading as B", setDoc(R(A, "b_ahd_2026-12-07"), { uid: "b", kind: "ahd", day: "2026-12-07", count: 1, ...ts }));
await no("A count 101", setDoc(R(A, "a_ahd_2026-12-07"), { uid: "a", kind: "ahd", day: "2026-12-07", count: 101, ...ts }));
await ok("B lists readings", getDocs(collection(B, "circles/c1/readings")));
await no("B deletes A's reading", deleteDoc(R(B, "a_ashura_2026-12-07")));
await ok("A saves wird", setDoc(doc(A, "circles/c1/wird/a_2026-12-07"), { uid: "a", day: "2026-12-07", counts: { salawat: 100 }, labels: {}, at: now() }));
await no("A saves wird as B", setDoc(doc(A, "circles/c1/wird/b_2026-12-07"), { uid: "b", day: "2026-12-07", counts: {}, labels: {}, at: now() }));
await ok("B writes note", setDoc(doc(B, "circles/c1/notes/n1"), { uid: "b", text: "🤍", at: now() }));
await no("A edits B's note", updateDoc(doc(A, "circles/c1/notes/n1"), { text: "x" }));
await no("X reads notes", getDocs(collection(X, "circles/c1/notes")));
await ok("A gifts extra act", setDoc(doc(A, "circles/c1/gifts/g1"), { uid: "a", kind: "ashura", day: "2026-12-10", mahdi: true, text: "لروح الوالدين", at: now() }));
await no("A gifts as B", setDoc(doc(A, "circles/c1/gifts/g2"), { uid: "b", kind: "ashura", day: "2026-12-10", mahdi: true, text: "", at: now() }));
await no("gift text too long", setDoc(doc(A, "circles/c1/gifts/g3"), { uid: "a", kind: "ashura", day: "2026-12-10", mahdi: false, text: "x".repeat(301), at: now() }));
await no("X reads gifts", getDocs(collection(X, "circles/c1/gifts")));
await ok("B reads gifts", getDocs(collection(B, "circles/c1/gifts")));
await no("A writes private", setDoc(doc(A, "circles/c1/private/surprise"), { photo: jpeg }));
await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), "circles/c1/private/surprise"), { photo: jpeg }));
await ok("B reads private", getDoc(doc(B, "circles/c1/private/surprise")));
await no("X reads private", getDoc(doc(X, "circles/c1/private/surprise")));

// --- الحد ١٠ ---
await env.withSecurityRulesDisabled((c) => updateDoc(doc(c.firestore(), "circles/c1"), { memberCount: 10 }));
await no("X joins full circle", join(X, "x", "c1", "BAYT23"));
await env.withSecurityRulesDisabled((c) => updateDoc(doc(c.firestore(), "circles/c1"), { memberCount: 2 }));

// --- المغادرة ---
await no("B leaves without lowering count", deleteDoc(doc(B, "circles/c1/members/b")));
await ok("B leaves", leave(B, "b", "c1"));
await no("B reads circle after leaving", getDoc(doc(B, "circles/c1")));
await no("B with no group left can't create (invite only)", create(B, "b", "c3", "NEW234"));
await seed("b", { circle: null, circles: ["c1old"] });
await ok("B creates own circle", create(B, "b", "c3", "NEW234"));
await ok("A still reads B's old note", getDoc(doc(A, "circles/c1/notes/n1")));

// --- التذكيرات ---
const rem = { enabled: true, start: 3, end: 11, tz: "Asia/Riyadh", tokens: ["tok1"] };
await ok("A saves own reminder", setDoc(doc(A, "reminders/a"), rem));
await no("B reads A's reminder", getDoc(doc(B, "reminders/a")));
await no("A bad end hour 24", setDoc(doc(A, "reminders/a"), { ...rem, end: 24 }));
await no("A too many tokens", setDoc(doc(A, "reminders/a"), { ...rem, tokens: ["1", "2", "3", "4", "5", "6"] }));

// --- تقدّم العدّاد ---
const tas = { lan: 40, salam: 0, phase: "lan", hist: ["lan"], day: "2026-12-07" };
await ok("A saves own progress", setDoc(doc(A, "progress/a"), { tasbih: tas, at: now() }, { merge: true }));
await ok("A adds zahra progress", setDoc(doc(A, "progress/a"), { zahra: { i: 1, c: 5, day: "2026-12-07" }, at: now() }, { merge: true }));
await no("B reads A's progress", getDoc(doc(B, "progress/a")));
await no("B writes A's progress", setDoc(doc(B, "progress/a"), { tasbih: tas, at: now() }));
await no("A progress extra field", setDoc(doc(A, "progress/a"), { tasbih: tas, x: 1, at: now() }, { merge: true }));

// --- أكثر من مجموعة ---
{
  const b = writeBatch(B);
  b.set(doc(B, "codes", "THNY23"), { circle: "c9" });
  b.set(doc(B, "circles", "c9"), { name: "الثانية", code: "THNY23", owner: "b", createdAt: now(), cycleStart: "2026-12-07", hijriOffset: 0, memberCount: 1 });
  b.set(doc(B, "circles", "c9", "members", "b"), { name: "ب", photo: null, updatedAt: now(), code: "THNY23" });
  b.set(doc(B, "users", "b"), { circle: "c9", circles: ["c3", "c9"], updatedAt: now() });
  await ok("B creates a second circle keeping the list", b.commit());
}
await ok("B records in second circle", setDoc(doc(B, "circles/c9/readings", "b_ahd_2026-12-08"), { uid: "b", kind: "ahd", day: "2026-12-08", count: 1, ...ts }));
await ok("B switches back to first circle", setDoc(doc(B, "users/b"), { circle: "c3", circles: ["c3", "c9"], updatedAt: now() }));
await no("B opens a circle he's not in", setDoc(doc(B, "users/b"), { circle: "c2", circles: ["c1", "c2"], updatedAt: now() }));
await no("circles list too long", setDoc(doc(B, "users/b"), { circle: "c1", circles: Array.from({ length: 11 }, (_, i) => "c" + i), updatedAt: now() }));
await no("circles not a list", setDoc(doc(B, "users/b"), { circle: "c1", circles: "c1", updatedAt: now() }));

// --- معرض الصور (لآريا وسيد محمد بس) ---
await env.withSecurityRulesDisabled(async (c) => {
  const f = c.firestore();
  await setDoc(doc(f, "circles/g1"), { name: "g", code: "GGGG22", owner: "a", memberCount: 3 });
  for (const u of ["a", "b", "x"]) await setDoc(doc(f, "circles/g1/members", u), { name: u });
  await setDoc(doc(f, "circles/g1/private/gallery"), { uids: ["a", "b"] });
  await setDoc(doc(f, "circles/c9/private/gallery"), { uids: ["a"] });
});
// --- تعديل الرسائل ---
await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), "circles/g1/notes/n1"), { uid: "a", text: "هلا", at: new Date() }));
await ok("A edits own message", updateDoc(doc(A, "circles/g1/notes/n1"), { text: "هلا والله", editedAt: now() }));
await no("B edits A's message", updateDoc(doc(B, "circles/g1/notes/n1"), { text: "x", editedAt: now() }));
await no("A changes sender", updateDoc(doc(A, "circles/g1/notes/n1"), { uid: "b", editedAt: now() }));
await no("A edits without editedAt", updateDoc(doc(A, "circles/g1/notes/n1"), { text: "y" }));
await no("A empties message", updateDoc(doc(A, "circles/g1/notes/n1"), { text: "", editedAt: now() }));

// --- الأذكار المشتركة ---
await ok("A adds shared dhikr", setDoc(doc(A, "circles/g1/shared/wird"), { items: { c1: { text: "يا زهراء", target: 100, o: 1 } }, at: now() }, { merge: true }));
await ok("B removes it", updateDoc(doc(B, "circles/g1/shared/wird"), { "items.c1": deleteField(), at: now() }));
await no("X outside circle reads", getDoc(doc(X, "circles/c1/shared/wird")));
await no("other shared doc name", setDoc(doc(A, "circles/g1/shared/other"), { items: {}, at: now() }));
await no("too many items", setDoc(doc(A, "circles/g1/shared/wird"), { items: Object.fromEntries(Array.from({ length: 41 }, (_, i) => ["c" + i, { text: "x", target: 1, o: i }])), at: now() }));
await ok("A saves audio link", setDoc(doc(A, "circles/g1/shared/audio"), { links: { ashura: "abcdefghijk" }, at: now() }));
await ok("B reads audio", getDoc(doc(B, "circles/g1/shared/audio")));
await no("audio with extra field", setDoc(doc(A, "circles/g1/shared/audio"), { links: {}, at: now(), x: 1 }));
await no("X outside reads audio", getDoc(doc(X, "circles/c1/shared/audio")));

// --- الحضور ---
await ok("A sets own presence", setDoc(doc(A, "circles/g1/presence/a"), { at: now(), active: true }, { merge: true }));
await ok("A marks seen", setDoc(doc(A, "circles/g1/presence/a"), { at: now(), active: true, seen: now() }, { merge: true }));
await ok("B reads A's presence", getDoc(doc(B, "circles/g1/presence/a")));
await no("B writes A's presence", setDoc(doc(B, "circles/g1/presence/a"), { at: now(), active: true }));
await no("A fakes a future seen", setDoc(doc(A, "circles/g1/presence/a"), { at: now(), active: true, seen: new Date(Date.now() + 864e5) }));
await no("A extra field", setDoc(doc(A, "circles/g1/presence/a"), { at: now(), active: true, x: 1 }));

const pic = (db, uid, id, over = {}) => {
  const b = writeBatch(db);
  b.set(doc(db, "circles/g1/gallery", id), { uid, thumb: jpeg, at: now(), ...over });
  b.set(doc(db, "circles/g1/photos", id), { uid, photo: jpeg + "B".repeat(400000) });
  return b.commit();
};
await ok("A adds a photo", pic(A, "a", "p1"));
await ok("B lists gallery", getDocs(collection(B, "circles/g1/gallery")));
await ok("B opens full photo", getDoc(doc(B, "circles/g1/photos/p1")));
await no("X (member, not allowed) lists gallery", getDocs(collection(X, "circles/g1/gallery")));
await no("X opens photo", getDoc(doc(X, "circles/g1/photos/p1")));
await no("X adds a photo", pic(X, "x", "p2"));
await no("B adds photo as A", pic(B, "a", "p3"));
await no("thumb only, no full photo", setDoc(doc(B, "circles/g1/gallery/p4"), { uid: "b", thumb: jpeg, at: now() }));
await no("not a jpeg", pic(B, "b", "p5", { thumb: "data:image/png;base64,AAAA" }));
await no("B deletes A's photo", deleteDoc(doc(B, "circles/g1/gallery/p1")));
await ok("A deletes own photo", deleteDoc(doc(A, "circles/g1/gallery/p1")));
await ok("A deletes own full photo", deleteDoc(doc(A, "circles/g1/photos/p1")));
await no("A not a member of c9 even if listed", getDocs(collection(A, "circles/c9/gallery")));

// --- البيانات القديمة (قبل المجموعات) ما تنقرأ ---
await no("A reads old top-level readings", getDocs(collection(A, "readings")));

console.log(`\n${pass} passed, ${fail} failed`);
await env.cleanup();
process.exit(fail ? 1 : 0);
