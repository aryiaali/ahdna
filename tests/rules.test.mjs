// اختبار قواعد الحماية على المحاكي (39 حالة).
// يشتغل من مجلد منفصل، لأن مكتبة الاختبار تتعارض مع firebase 13 اللي يستخدمه التطبيق:
//   mkdir /tmp/rt && cp tests/rules.test.mjs firestore.rules /tmp/rt/ && cd /tmp/rt
//   npm i @firebase/rules-unit-testing firebase@12 firebase-tools
//   npx firebase emulators:exec --only firestore --project demo-ahdna "node rules.test.mjs"

import { initializeTestEnvironment, assertSucceeds, assertFails } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc, deleteDoc, serverTimestamp, getDocs, collection } from "firebase/firestore";
import fs from "fs";

const env = await initializeTestEnvironment({
  projectId: "demo-ahdna",
  firestore: { rules: fs.readFileSync(new URL("./firestore.rules", import.meta.url), "utf8"), host: "127.0.0.1", port: 8080 },
});
const ctx = (uid, email, verified = true) => env.authenticatedContext(uid, { email, email_verified: verified }).firestore();
const A = ctx("a", "First.Person@gmail.com"), B = ctx("b", "second.person@gmail.com");
const X = ctx("x", "stranger@gmail.com"), U = ctx("u", "second.person@gmail.com", false);
const anon = env.unauthenticatedContext().firestore();
let pass = 0, fail = 0;
const t = async (name, p) => { try { await p; pass++; console.log("✓", name); } catch (e) { fail++; console.log("✗", name, e.message?.slice(0, 120)); } };
const ok = (n, p) => t(n, assertSucceeds(p)), no = (n, p) => t(n, assertFails(p));
const jpeg = "data:image/jpeg;base64," + "A".repeat(30000);

await ok("A creates own profile with photo", setDoc(doc(A, "users/a"), { name: "آريا", photo: jpeg, updatedAt: serverTimestamp() }));
await no("A writes B's profile", setDoc(doc(A, "users/b"), { name: "x", updatedAt: serverTimestamp() }));
await no("A profile with extra field", setDoc(doc(A, "users/a"), { name: "x", admin: true, updatedAt: serverTimestamp() }));
await no("A photo not jpeg data URL", setDoc(doc(A, "users/a"), { name: "x", photo: "https://evil/x.png", updatedAt: serverTimestamp() }));
await no("A name too long", setDoc(doc(A, "users/a"), { name: "x".repeat(31), updatedAt: serverTimestamp() }));
await ok("B creates profile without photo", setDoc(doc(B, "users/b"), { name: "سيد محمد", updatedAt: serverTimestamp() }));
await ok("B sets photo null", setDoc(doc(B, "users/b"), { name: "سيد محمد", photo: null, updatedAt: serverTimestamp() }));
await ok("B reads A's profile", getDoc(doc(B, "users/a")));
const ts = { firstAt: serverTimestamp(), lastAt: serverTimestamp() };
await ok("A records reading with server times", setDoc(doc(A, "readings/a_ashura_2026-12-07"), { uid: "a", kind: "ashura", day: "2026-12-07", count: 1, ...ts }));
await no("A records reading with fake time", setDoc(doc(A, "readings/a_ahd_2026-12-07"), { uid: "a", kind: "ahd", day: "2026-12-07", count: 1, firstAt: new Date(2020, 0, 1), lastAt: serverTimestamp() }));
await no("A records reading without times", setDoc(doc(A, "readings/a_ahd_2026-12-07"), { uid: "a", kind: "ahd", day: "2026-12-07", count: 1 }));
await ok("A updates count keeping firstAt", updateDoc(doc(A, "readings/a_ashura_2026-12-07"), { count: 3, lastAt: serverTimestamp() }));
await no("A rewrites firstAt", updateDoc(doc(A, "readings/a_ashura_2026-12-07"), { count: 4, firstAt: serverTimestamp(), lastAt: serverTimestamp() }));
await no("A writes reading as B", setDoc(doc(A, "readings/b_ahd_2026-12-07"), { uid: "b", kind: "ahd", day: "2026-12-07", count: 1, ...ts }));
await no("A mismatched doc id", setDoc(doc(A, "readings/a_ahd_2026-01-01"), { uid: "a", kind: "ahd", day: "2026-12-07", count: 1, ...ts }));
await no("A count 101", setDoc(doc(A, "readings/a_ahd_2026-12-07"), { uid: "a", kind: "ahd", day: "2026-12-07", count: 101, ...ts }));
await no("A bad kind", setDoc(doc(A, "readings/a_x_2026-12-07"), { uid: "a", kind: "x", day: "2026-12-07", count: 1, ...ts }));
await ok("B lists readings", getDocs(collection(B, "readings")));
await no("B deletes A's reading", deleteDoc(doc(B, "readings/a_ashura_2026-12-07")));
await ok("A deletes own reading", deleteDoc(doc(A, "readings/a_ashura_2026-12-07")));
await ok("A creates settings", setDoc(doc(A, "settings/shared"), { cycleStart: "2026-12-07", hijriOffset: 0 }));
await ok("B sets hijri offset -1", setDoc(doc(B, "settings/shared"), { cycleStart: "2026-12-07", hijriOffset: -1 }));
await no("B offset 5", setDoc(doc(B, "settings/shared"), { cycleStart: "2026-12-07", hijriOffset: 5 }));
await no("stranger reads readings", getDocs(collection(X, "readings")));
await no("stranger reads profile", getDoc(doc(X, "users/a")));
await no("stranger writes own profile", setDoc(doc(X, "users/x"), { name: "x", updatedAt: serverTimestamp() }));
await no("unverified email of partner", getDoc(doc(U, "settings/shared")));
await no("signed out reads", getDoc(doc(anon, "settings/shared")));
const rem = { enabled: true, start: 3, end: 11, tz: "Asia/Riyadh", tokens: ["tok1"] };
await ok("A saves own reminder", setDoc(doc(A, "reminders/a"), rem));
await ok("A reads own reminder", getDoc(doc(A, "reminders/a")));
await no("B reads A's reminder", getDoc(doc(B, "reminders/a")));
await no("B writes A's reminder", setDoc(doc(B, "reminders/a"), rem));
await no("A bad end hour 24", setDoc(doc(A, "reminders/a"), { ...rem, end: 24 }));
await no("A start after end", setDoc(doc(A, "reminders/a"), { ...rem, start: 12, end: 11 }));
await no("A too many tokens", setDoc(doc(A, "reminders/a"), { ...rem, tokens: ["1", "2", "3", "4", "5", "6"] }));
await no("A sets lastSent", setDoc(doc(A, "reminders/a"), { ...rem, lastSent: "2026-12-07" }));
await no("A reads reminderState", getDoc(doc(A, "reminderState/a")));
await no("stranger saves reminder", setDoc(doc(X, "reminders/x"), rem));
await no("A writes other collection", setDoc(doc(A, "other/x"), { a: 1 }));
console.log(`\n${pass} passed, ${fail} failed`);
await env.cleanup();
process.exit(fail ? 1 : 0);
