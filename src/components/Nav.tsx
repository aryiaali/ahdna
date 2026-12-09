"use client";

import Link from "./Link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useUnread } from "./MessageAlert";

const ITEMS = [
  { href: "/", label: "الرئيسية", d: "M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z" },
  { href: "/occasions", label: "المناسبات", d: "M7 3v3m10-3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm7 7.5 1 2 2 .3-1.5 1.4.4 2-1.9-1-1.9 1 .4-2L9 14.8l2-.3z" },
  { href: "/log/", label: "الجدول", d: "M4 6h16M4 12h16M4 18h16M8 3v6m8 6v6" },
  { href: "/counter", label: "العدّاد", d: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4v5l3 2" },
  { href: "/support", label: "أمان القائم", d: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" },
  { href: "/profile", label: "حسابي", d: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 9a7 7 0 0 1 14 0" },
];

export default function Nav() {
  const path = usePathname();
  const unread = useUnread();
  // الآيباد (تقسيم الشاشة، تكبير النافذة، الكيبورد) أحياناً يخلي الشريط الثابت فوق نص الشاشة.
  // نرجّعه لتحت: نقارن طول الشاشة الظاهر بطول الصفحة، ونعيد رسمه كل ما تغيّر الحجم
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const vv = window.visualViewport;
    const fix = () => {
      const el = ref.current;
      if (!el) return;
      const gap = vv ? Math.round(vv.height + vv.offsetTop - window.innerHeight) : 0;
      el.style.transform = gap > 0 ? `translateY(${gap}px)` : "";
      el.style.display = "none"; void el.offsetHeight; el.style.display = "";
    };
    const later = () => { fix(); setTimeout(fix, 300); };
    window.addEventListener("resize", later);
    window.addEventListener("orientationchange", later);
    window.addEventListener("pageshow", later);
    document.addEventListener("visibilitychange", later);
    vv?.addEventListener("resize", later);
    vv?.addEventListener("scroll", fix);
    return () => {
      window.removeEventListener("resize", later);
      window.removeEventListener("orientationchange", later);
      window.removeEventListener("pageshow", later);
      document.removeEventListener("visibilitychange", later);
      vv?.removeEventListener("resize", later);
      vv?.removeEventListener("scroll", fix);
    };
  }, []);
  return (
    <nav
      ref={ref}
      aria-label="التنقل"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto grid max-w-md grid-cols-6">
        {ITEMS.map((it) => {
          const on = path === it.href || path === it.href.replace(/\/$/, "") || path + "/" === it.href;
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={on ? "page" : undefined}
                className={`relative flex min-h-16 flex-col items-center justify-center gap-1 text-xs ${on ? "text-ink" : "text-mute"}`}
              >
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={on ? 2.2 : 1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d={it.d} />
                </svg>
                {it.label}
                {it.href === "/support" && unread && <span className="absolute top-1.5 h-3.5 w-3.5 translate-x-3 rounded-full border-2 border-card bg-ashura" aria-label="رسالة جديدة" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
