import { Capacitor } from "@capacitor/core";
import { GoogleAuthProvider, OAuthProvider, signInWithCredential } from "firebase/auth";
import { auth } from "./firebase";

/** تطبيق الجوال (أندرويد/آيفون)، مو المتصفح */
export const isNative = () => Capacitor.isNativePlatform();
export const isIOS = () => Capacitor.getPlatform() === "ios";

// معرّفات عامة لعميل Google (مو أسرار)
const WEB_CLIENT = "567830416759-k3al5dih912e8vq95n0a9bovj5lh7rco.apps.googleusercontent.com";
const IOS_CLIENT = "567830416759-77hccaf6q2rd46qt5f9sug2sqcgi8k40.apps.googleusercontent.com";

let ready: Promise<typeof import("@capgo/capacitor-social-login").SocialLogin> | null = null;
function plugin() {
  ready ??= import("@capgo/capacitor-social-login").then(async ({ SocialLogin }) => {
    await SocialLogin.initialize({
      google: { webClientId: WEB_CLIENT, iOSClientId: IOS_CLIENT, iOSServerClientId: WEB_CLIENT, mode: "online" },
      ...(isIOS() ? { apple: {} } : {}),
    });
    return SocialLogin;
  });
  return ready;
}

/** دخول Google من نافذة الجوال نفسها، وبعدين Firebase بنفس التوكن */
export async function nativeGoogle() {
  const s = await plugin();
  const r = await s.login({ provider: "google", options: {} });
  const idToken = "idToken" in r.result ? r.result.idToken : null;
  if (!idToken) throw Object.assign(new Error("no token"), { code: "auth/popup-closed-by-user" });
  await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
}

const sha256 = async (s: string) =>
  Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))), (b) => b.toString(16).padStart(2, "0")).join("");

/** «الدخول مع Apple»: أبل تطلبه في أي تطبيق آيفون فيه دخول Google */
export async function nativeApple() {
  const s = await plugin();
  const raw = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, "0")).join("");
  const r = await s.login({ provider: "apple", options: { scopes: ["name", "email"], nonce: await sha256(raw) } });
  const idToken = "idToken" in r.result ? r.result.idToken : null;
  if (!idToken) throw Object.assign(new Error("no token"), { code: "auth/popup-closed-by-user" });
  await signInWithCredential(auth, new OAuthProvider("apple.com").credential({ idToken, rawNonce: raw }));
}
