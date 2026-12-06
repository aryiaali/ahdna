"use client";

import { useCircle } from "./CircleProvider";
import type { Profile } from "@/lib/types";

export default function Avatar({ p, size = 48, ring }: { p: Profile; size?: number; ring?: string }) {
  const { avatarUrl } = useCircle();
  const url = avatarUrl(p);
  const initial = (p.display_name || "؟").trim().slice(0, 1);
  return (
    <span
      className="grid shrink-0 place-items-center overflow-hidden rounded-full bg-empty font-semibold text-ink"
      style={{ width: size, height: size, fontSize: size * 0.4, boxShadow: ring ? `0 0 0 3px ${ring}` : undefined }}
      aria-hidden
    >
      {url ? <img src={url} alt="" className="h-full w-full object-cover" /> : initial}
    </span>
  );
}

export const displayName = (p: Profile | undefined, meId: string) =>
  p?.display_name?.trim() || (p?.id === meId ? "أنا" : "الشريك");
