"use client";

import { royalSrc, useRoyal } from "@/lib/royal";
import Link from "./Link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useUnread } from "./MessageAlert";
import { useBlack } from "@/lib/black";

const ITEMS = [
  { href: "/", icon: "mosque", label: "الرئيسية", d: "M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z" },
  { href: "/occasions", icon: "calendar", label: "المناسبات", d: "M7 3v3m10-3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm7 7.5 1 2 2 .3-1.5 1.4.4 2-1.9-1-1.9 1 .4-2L9 14.8l2-.3z" },
  { href: "/log/", icon: "beads", label: "الجدول", d: "M4 6h16M4 12h16M4 18h16M8 3v6m8 6v6" },
  { href: "/counter", icon: "clock", label: "العدّاد", d: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4v5l3 2" },
  { href: "/support", icon: "hands-heart", label: "أمان القائم", d: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" },
  { href: "/profile", icon: "lantern", label: "حسابي", d: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 9a7 7 0 0 1 14 0" },
];

export default function Nav() {
  const royal = useRoyal();
  const path = usePathname();
  const unread = useUnread();
  const dir = useBlack() ? "set-black" : royal ? "set-royal" : "set";
  // الآيباد (تقسيم الشاشة، تكبير النافذة، الكيبورد) أحياناً يخلي الشريط الثابت فوق نص الشاشة
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const vv = window.visualViewport;
    let shift = 0, raf = 0;
    // نقيس مكان الشريط الفعلي ونقارنه بأسفل الشاشة الظاهرة، ونحرّكه بالفرق (يصلح لو الآيباد علّق على حجم قديم)
    const fix = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const bottom = el.getBoundingClientRect().bottom - shift;
      // الآيباد أحيانًا يعطي طولًا قديمًا لواحد من المقاييس بعد الكيبورد أو تغيير حجم النافذة، فناخذ الأكبر
      const screen = Math.max(vv ? vv.height + vv.offsetTop : 0, window.innerHeight, document.documentElement.clientHeight);
      // ننزّله فقط (ما نرفعه فوق الكيبورد)، ونتجاهل التكبير بالأصابع
      const next = vv && vv.scale > 1.01 ? shift : Math.max(0, Math.round(screen - bottom));
      if (Math.abs(next - shift) < 1) return;
      shift = next;
      el.style.transform = shift ? `translateY(${shift}px)` : "";
    };
    const soon = () => { if (!raf) raf = requestAnimationFrame(fix); };
    const later = () => { soon(); setTimeout(fix, 300); setTimeout(fix, 1000); };
    const ro = new ResizeObserver(later);
    ro.observe(document.documentElement);
    const tick = setInterval(fix, 1500);
    window.addEventListener("resize", later);
    window.addEventListener("orientationchange", later);
    window.addEventListener("pageshow", later);
    window.addEventListener("scroll", soon, { passive: true });
    document.addEventListener("visibilitychange", later);
    vv?.addEventListener("resize", later);
    vv?.addEventListener("scroll", soon);
    // وقت الكتابة نخفي الشريط (لا يطلع فوق الكيبورد ولا يعلق بنص الشاشة)، وبعدها نرجّعه ونهزّ التمرير عشان iOS يعيد حساب الشاشة
    const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || t.tagName === "TEXTAREA" || t.tagName === "SELECT"
      || (t.tagName === "INPUT" && !["checkbox", "radio", "button", "submit", "range", "color", "file"].includes((t as HTMLInputElement).type)));
    const fin = (e: FocusEvent) => { if (typing(e.target) && ref.current) ref.current.style.visibility = "hidden"; };
    const fout = (e: FocusEvent) => {
      if (!typing(e.target)) return;
      setTimeout(() => {
        if (typing(document.activeElement)) return;
        if (ref.current) ref.current.style.visibility = "";
        const y = window.scrollY; window.scrollTo(window.scrollX, y + 1); window.scrollTo(window.scrollX, y);
        later();
      }, 120);
    };
    document.addEventListener("focusin", fin);
    document.addEventListener("focusout", fout);
    later();
    return () => {
      document.removeEventListener("focusin", fin);
      document.removeEventListener("focusout", fout);
      ro.disconnect(); clearInterval(tick); if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("resize", later);
      window.removeEventListener("orientationchange", later);
      window.removeEventListener("pageshow", later);
      window.removeEventListener("scroll", soon);
      document.removeEventListener("visibilitychange", later);
      vv?.removeEventListener("resize", later);
      vv?.removeEventListener("scroll", soon);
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
          const strip = (x: string) => x.replace(/\/+$/, "") || "/";
          const on = strip(path) === strip(it.href);
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={on ? "page" : undefined}
                className={`relative flex min-h-16 flex-col items-center justify-center gap-0.5 pt-1 text-[11px] ${on ? "text-ink" : "text-mute"}`}
              >
<img src={`/lux/${dir}/${it.icon}.webp`} alt="" aria-hidden className={`nav-tile h-9 w-9 transition ${on ? "on" : ""}`} />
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
