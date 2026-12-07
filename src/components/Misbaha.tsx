"use client";

/** مسباح تسبيحة الزهراء بمئة حبة، بثلاث تصاميم. progress = عدد الحبات المسبّحة (٠–١٠٠) */
export type Theme = "nour" | "wreath" | "turquoise";
export const THEMES: { id: Theme; label: string; thumb: string }[] = [
  { id: "nour", label: "لؤلؤ", thumb: "/zahra-mix.jpg" },
  { id: "wreath", label: "ورد", thumb: "/zahra-mix.jpg" },
  { id: "turquoise", label: "فيروز", thumb: "/zahra-mix.jpg" },
];

const CX = 160, CY = 152, RAD = 134, N = 100, GAP = 24;
function pos(i: number, r = RAD) {
  const a = ((90 + GAP / 2 + (i + 0.5) * ((360 - GAP) / N)) * Math.PI) / 180;
  return { x: CX + r * Math.cos(a), y: CY + r * Math.sin(a) };
}

/** لون مختلف لكل ذكر: التكبير، التحميد، التسبيح */
export type Seg = { hi: string; mid: string; dark: string };
const TURQ: Seg = { hi: "#d6fbf6", mid: "#3fb0a6", dark: "#1d6e68" };   // فيروز
const PEARL: Seg = { hi: "#ffffff", mid: "#f3d9df", dark: "#b98a96" };  // لؤلؤ
const ROSE: Seg = { hi: "#ffd9e0", mid: "#d0607c", dark: "#8e2f47" };   // ورد
/** كل ذكر له تصميم كامل: الله أكبر فيروز، الحمد لله لؤلؤ، سبحان الله ورد */
export const STAGE_THEME: [Theme, Theme, Theme] = ["turquoise", "nour", "wreath"];
const one = (c: Seg): [Seg, Seg, Seg] => [c, c, c];
export const SEG_COLORS: Record<Theme, [Seg, Seg, Seg]> = { nour: one(PEARL), wreath: one(ROSE), turquoise: one(TURQ) };
export const segOf = (i: number) => (i < 34 ? 0 : i < 67 ? 1 : 2);

function Tassel({ fill, bead }: { fill: string; bead: string }) {
  const y = CY + RAD + 6;
  return (
    <g>
      <path d={`M${CX - 4} ${y + 6} L${CX - 9} ${y + 46} L${CX + 9} ${y + 46} L${CX + 4} ${y + 6}Z`} fill={fill} />
      {[-7, -3.5, 0, 3.5, 7].map((dx) => <line key={dx} x1={CX + dx} y1={y + 44} x2={CX + dx * 1.3} y2={y + 62} stroke={fill} strokeWidth="1.3" strokeLinecap="round" />)}
      <ellipse cx={CX} cy={y} rx="7.5" ry="9" fill={bead} />
    </g>
  );
}

function Glow({ i }: { i: number }) {
  if (i >= N) return null;
  const p = pos(i);
  return <circle cx={p.x} cy={p.y} r="8.5" fill="#fff" opacity=".8" filter="url(#glow)" />;
}

function Svg({ theme, progress }: { theme: Theme; progress: number }) {
  const idx = Array.from({ length: N }, (_, i) => i);
  return (
    <svg viewBox="0 0 320 360" className="h-full w-full" aria-hidden>
      <defs>
        <filter id="glow" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="2.5" /></filter>
        <radialGradient id="pd" cx="35%" cy="30%"><stop offset="0" stopColor="#fff" /><stop offset=".6" stopColor="#f5d9de" /><stop offset="1" stopColor="#d9a6b0" /></radialGradient>
        <radialGradient id="pt" cx="35%" cy="30%"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#ddd3d0" stopOpacity=".75" /></radialGradient>
        <radialGradient id="tq" cx="35%" cy="30%"><stop offset="0" stopColor="#d6fbf6" /><stop offset=".6" stopColor="#3fb0a6" /><stop offset="1" stopColor="#1d6e68" /></radialGradient>
        <radialGradient id="tq0" cx="35%" cy="30%"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#cfe7e4" /></radialGradient>
        <radialGradient id="rs" cx="35%" cy="30%"><stop offset="0" stopColor="#ffd9e0" /><stop offset=".6" stopColor="#d0607c" /><stop offset="1" stopColor="#8e2f47" /></radialGradient>
        <radialGradient id="rs0" cx="35%" cy="30%"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#f3d3d9" /></radialGradient>
        {SEG_COLORS[theme].map((c, g) => (
          <g key={g}>
            <radialGradient id={`d-${theme}-${g}`} cx="35%" cy="30%"><stop offset="0" stopColor={c.hi} /><stop offset=".6" stopColor={c.mid} /><stop offset="1" stopColor={c.dark} /></radialGradient>
            <radialGradient id={`t-${theme}-${g}`} cx="35%" cy="30%"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor={theme === "nour" ? "#efe6e8" : c.hi} stopOpacity=".85" /></radialGradient>
          </g>
        ))}
        <radialGradient id="lg"><stop offset="0" stopColor="#fff" stopOpacity=".9" /><stop offset=".5" stopColor="#fff" stopOpacity=".3" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
      </defs>

      {theme === "nour" && <circle cx={CX} cy={CY} r="96" fill="url(#lg)" />}
      <Glow i={progress} />
      {idx.map((i) => {
        const p = pos(i), d = i < progress, g = segOf(i);
        return <circle key={i} cx={p.x} cy={p.y} r={d ? 5.4 : 4.8} fill={d ? `url(#d-${theme}-${g})` : `url(#t-${theme}-${g})`} />;
      })}
      <Tassel fill={theme === "nour" ? "#e8c3cc" : SEG_COLORS[theme][0].mid} bead={`url(#d-${theme}-0)`} />
    </svg>
  );
}

const MIX_BG: React.CSSProperties = { backgroundColor: "#fbeef0", backgroundImage: "url(/zahra-mix.jpg)", backgroundSize: "cover", backgroundPosition: "center top" };
const soft = (tint: string): React.CSSProperties => ({ backgroundColor: tint, mixBlendMode: "color", opacity: 0.3 });

export const THEME_STYLE: Record<Theme, { bg: React.CSSProperties; overlay?: React.CSSProperties; glow?: string; text: string; sub: string; pill: boolean }> = {
  nour: { bg: MIX_BG, overlay: soft("#f3c1cc"), glow: "rgba(255,245,247,.4)", text: "#4a2a33", sub: "#6e3f4d", pill: true },
  wreath: { bg: MIX_BG, overlay: soft("#c2405e"), glow: "rgba(255,225,232,.25)", text: "#4f2230", sub: "#7a4556", pill: true },
  turquoise: { bg: MIX_BG, overlay: soft("#2f9c93"), glow: "rgba(225,250,247,.25)", text: "#1d4a46", sub: "#2a5a56", pill: true },
};

export default function Misbaha({ progress, theme }: { progress: number; theme: Theme }) {
  return <Svg theme={theme} progress={progress} />;
}
