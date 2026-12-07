"use client";

/** مسباح تسبيحة الزهراء بمئة حبة، بثلاث تصاميم. progress = عدد الحبات المسبّحة (٠–١٠٠) */
export type Theme = "nour" | "wreath" | "turquoise";
export const THEMES: { id: Theme; label: string; thumb: string }[] = [
  { id: "nour", label: "نور ولؤلؤ", thumb: "/zahra-1.jpg" },
  { id: "wreath", label: "ورد", thumb: "/zahra-1.jpg" },
  { id: "turquoise", label: "فيروز", thumb: "/zahra-2.jpg" },
];

const CX = 160, CY = 150, N = 100, GAP = 22;
function pos(i: number, r = 118) {
  const a = ((90 + GAP / 2 + (i + 0.5) * ((360 - GAP) / N)) * Math.PI) / 180;
  return { x: CX + r * Math.cos(a), y: CY + r * Math.sin(a) };
}

function Tassel({ fill, bead }: { fill: string; bead: string }) {
  const y = CY + 118 + 6;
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
  return <circle cx={p.x} cy={p.y} r="7.5" fill="#fff" opacity=".8" filter="url(#glow)" />;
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
        <radialGradient id="lg"><stop offset="0" stopColor="#fff" stopOpacity=".9" /><stop offset=".5" stopColor="#fff" stopOpacity=".3" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
      </defs>

      {theme === "nour" && <>
        <circle cx={CX} cy={CY} r="84" fill="url(#lg)" />
        <Glow i={progress} />
        {idx.map((i) => { const p = pos(i), d = i < progress; return <circle key={i} cx={p.x} cy={p.y} r={d ? 4.7 : 4.1} fill={d ? "url(#pd)" : "url(#pt)"} />; })}
        <Tassel fill="#f0c9d0" bead="url(#pd)" />
      </>}

      {theme === "turquoise" && <>
        <Glow i={progress} />
        {idx.map((i) => { const p = pos(i), d = i < progress; return <circle key={i} cx={p.x} cy={p.y} r={d ? 4.7 : 4.1} fill={d ? "url(#tq)" : "url(#tq0)"} />; })}
        <Tassel fill="#2d8f87" bead="url(#tq)" />
      </>}

      {theme === "wreath" && <>
        <Glow i={progress} />
        {idx.map((i) => { const p = pos(i), d = i < progress; return <circle key={i} cx={p.x} cy={p.y} r={d ? 4.7 : 4.1} fill={d ? "url(#rs)" : "url(#rs0)"} />; })}
        <Tassel fill="#b8435a" bead="url(#rs)" />
      </>}
    </svg>
  );
}

export const THEME_STYLE: Record<Theme, { bg: React.CSSProperties; overlay?: React.CSSProperties; text: string; sub: string; pill: boolean }> = {
  nour: {
    bg: { backgroundImage: "url(/zahra-1.jpg)", backgroundSize: "cover", backgroundPosition: "center" },
    overlay: { background: "linear-gradient(rgba(255,245,245,.15),rgba(255,235,238,.55))" },
    text: "#5a2f3a", sub: "#7a4a58", pill: true,
  },
  wreath: {
    bg: { background: "#fdf3f2" },
    overlay: { backgroundImage: "url(/zahra-1.jpg)", backgroundSize: "cover", backgroundPosition: "center 25%", WebkitMaskImage: "linear-gradient(#000 0,#000 35%,transparent 80%)", maskImage: "linear-gradient(#000 0,#000 35%,transparent 80%)", opacity: 0.9 },
    text: "#6a2c3c", sub: "#8e5566", pill: true,
  },
  turquoise: {
    bg: { background: "#fbf8f2" },
    overlay: { backgroundImage: "url(/zahra-2.jpg)", backgroundSize: "cover", backgroundPosition: "center 30%", WebkitMaskImage: "linear-gradient(#000 0,#000 30%,transparent 75%)", maskImage: "linear-gradient(#000 0,#000 30%,transparent 75%)", opacity: 0.85 },
    text: "#20504c", sub: "#4f7f7b", pill: true,
  },
};

export default function Misbaha({ progress, theme }: { progress: number; theme: Theme }) {
  return <Svg theme={theme} progress={progress} />;
}
