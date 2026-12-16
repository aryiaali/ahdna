import type { Metadata, Viewport } from "next";
import { Amiri, IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";
import AutoUpdate from "@/components/AutoUpdate";

const amiri = Amiri({ subsets: ["arabic"], weight: ["400", "700"], variable: "--font-amiri" });
const plex = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "500", "600"], variable: "--font-plex" });

export const metadata: Metadata = {
  title: "عهدنا",
  description: "نسخة تجريبية خاصة",
  // نسخة تجريبية: ما تطلع في محركات البحث
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  icons: { icon: "/icon.png", apple: "/apple-icon.png?v=2" },
  appleWebApp: { capable: true, title: "عهدنا", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#2b0b0e",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={`${amiri.variable} ${plex.variable}`} suppressHydrationWarning>
      {/* الألوان الملكية هي الأساسية: تلبس من أول لحظة عشان ما يومض الأخضر (إلا لو اختار «الأخضر الأصلي») */}
      <head><script dangerouslySetInnerHTML={{ __html: "try{if(localStorage.getItem('ahdna:palette')!=='green')document.documentElement.dataset.royal='1'}catch(e){}" }} /></head>
      <body className="min-h-dvh font-sans text-base leading-relaxed antialiased"><AutoUpdate />{children}</body>
    </html>
  );
}
