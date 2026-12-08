import type { CapacitorConfig } from "@capacitor/cli";

// التطبيق على الجوال: نفس ملفات الموقع (out/) داخل غلاف أندرويد وآيفون
const config: CapacitorConfig = {
  appId: "com.aryiaali.ahdna",
  appName: "عهدنا",
  webDir: "out",
  android: { backgroundColor: "#0f3a2c" },
  ios: { backgroundColor: "#0f3a2c", contentInset: "never" },
  plugins: {
    SocialLogin: { providers: { google: true, apple: true, facebook: false, twitter: false } },
  },
};

export default config;
