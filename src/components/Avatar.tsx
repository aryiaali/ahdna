import type { Profile } from "@/lib/types";

export default function Avatar({ p, size = 48 }: { p: Profile; size?: number }) {
  // نتجاوز الألقاب: «سيد محمد» → م
  const initial = ((p.name || "؟").trim().replace(/^(السيد|سيد|سيدة|الشيخ|شيخ)\s+/, "") || "؟").slice(0, 1);
  return (
    <span
      className="grid shrink-0 place-items-center overflow-hidden rounded-full bg-empty font-semibold text-ink"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
      aria-hidden
    >
      {p.photo?.startsWith("data:image/jpeg;base64,") ? <img src={p.photo} alt="" className="h-full w-full object-cover" /> : initial}
    </span>
  );
}

export const displayName = (p: Profile | undefined, meId: string) =>
  p?.name?.trim() || (p?.id === meId ? "أنا" : "الشريك");
