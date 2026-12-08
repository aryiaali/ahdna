"use client";

import Link from "./Link";
import { usePathname } from "next/navigation";
import { useUnread } from "./MessageAlert";

const ITEMS = [
  { href: "/", label: "الرئيسية", icon: "home" },
  { href: "/occasions", label: "المناسبات", icon: "occasions" },
  { href: "/log/", label: "الجدول", icon: "log" },
  { href: "/counter", label: "العدّاد", icon: "counter" },
  { href: "/support", label: "أمان القائم", icon: "support" },
  { href: "/profile", label: "حسابي", icon: "profile" },
];

export default function Nav() {
  const path = usePathname();
  const unread = useUnread();
  return (
    <nav
      aria-label="التنقل"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-[#2c5a44] bg-gradient-to-b from-[#16352a] to-[#0d2119] pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_20px_rgba(0,0,0,.25)]"
    >
      <ul className="mx-auto grid max-w-md grid-cols-6">
        {ITEMS.map((it) => {
          const on = path === it.href || path === it.href.replace(/\/$/, "") || path + "/" === it.href;
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={on ? "page" : undefined}
                className={`relative flex min-h-16 flex-col items-center justify-center gap-1 text-xs ${on ? "font-semibold text-[#f3d77a]" : "text-[#c9a646]/85"}`}
              >
                <img src={`/nav/${it.icon}.png`} alt="" aria-hidden className={`h-8 w-8 transition ${on ? "scale-110 drop-shadow-[0_0_6px_rgba(243,215,122,.55)]" : "opacity-80"}`} />
                {it.label}
                {it.href === "/support" && unread && <span className="absolute top-1.5 h-3.5 w-3.5 translate-x-3 rounded-full border-2 border-[#16352a] bg-[#e0303a]" aria-label="رسالة جديدة" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
