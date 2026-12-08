import { getApp, getApps, initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth, GoogleAuthProvider, signInWithCredential } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore, initializeFirestore, memoryLocalCache, persistentLocalCache, persistentMultipleTabManager } from "firebase/firestore";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
};

const isNew = getApps().length === 0;
export const app = isNew ? initializeApp(config) : getApp();

/**
 * أحيانًا كاش الجهاز (IndexedDB) يعلق في Safari، خصوصًا بالآيباد لما التطبيق مفتوح بأكثر من نافذة،
 * فالبيانات ما توصل والتطبيق يوقف على «لحظة…». وقتها نحط هالعلامة ونفتح بدون كاش أسبوع.
 */
export const NO_CACHE_KEY = "ahdna:noCache";
const WEEK = 7 * 86_400_000;
const cacheOff = (() => {
  if (typeof window === "undefined") return false;
  try { const t = Number(localStorage.getItem(NO_CACHE_KEY)); return t > 0 && Date.now() - t < WEEK; } catch { return false; }
})();

// كاش محلي: التطبيق يفتح على طول ويشتغل حتى لو النت ضعيف، ويتزامن لما يرجع
export const db = isNew && typeof window !== "undefined"
  ? initializeFirestore(app, { localCache: cacheOff ? memoryLocalCache() : persistentLocalCache({ tabManager: persistentMultipleTabManager() }) })
  : getFirestore(app);
export const usingCache = !cacheOff;

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

// للتطوير والاختبار فقط: NEXT_PUBLIC_USE_EMULATORS=1 مع `npm run emulators`
if (isNew && typeof window !== "undefined" && process.env.NEXT_PUBLIC_USE_EMULATORS === "1") {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  // دخول وهمي بدون نافذة Google (المحاكي يقبل توكن غير موقّع)
  (window as unknown as { __emulatorSignIn: (uid: string, email: string, name: string) => Promise<unknown> }).__emulatorSignIn = (uid, email, name) =>
    signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: uid, email, email_verified: true, name })));
}
