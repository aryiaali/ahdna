import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "أحباب الحسين",
  description: "عالم ثلاثي الأبعاد للأطفال: حكايات أهل البيت وأسئلة وتسبيح، مع علي وفاطمة",
  appleWebApp: { capable: true, title: "أحباب الحسين", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#6ec6ff",
};

export default function KidsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
