import { ageLabel, sealColor } from "@/lib/gender";
import type { Profile } from "@/lib/types";

/** علامة التوثيق جنب الاسم: لونها حسب الفئة العمرية والجنس */
export default function Seal({ p, size = 16 }: { p: Profile | undefined; size?: number }) {
  const c = sealColor(p);
  if (!c || !p) return null;
  const who = p.age === "c" ? (p.gender === "f" ? "طفلة" : "طفل") : p.gender === "f" ? "امرأة" : "رجل";
  const label = `موثَّق · ${who} · ${ageLabel(p.age)}`;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className="ms-1 inline-block shrink-0 align-[-0.15em]" role="img" aria-label={label}>
      <title>{label}</title>
      <path fill={c} d="M12 1.5l2.6 1.9 3.2-.1 1 3.1 2.6 1.9-1 3.1 1 3.1-2.6 1.9-1 3.1-3.2-.1L12 22.5l-2.6-1.9-3.2.1-1-3.1-2.6-1.9 1-3.1-1-3.1 2.6-1.9 1-3.1 3.2.1z" stroke="rgb(0 0 0 / .15)" strokeWidth=".6" />
      <path d="M7.6 12.3l3 3 5.8-6.2" fill="none" stroke={p.age === "c" ? "#4a3500" : "#fff"} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
