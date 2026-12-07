"use client";

/** مسباح تسبيحة الزهراء بمئة حبة، بثلاث تصاميم. progress = عدد الحبات المسبّحة (٠–١٠٠) */
export type Theme = "nour" | "wreath" | "turquoise";
export const THEMES: { id: Theme; label: string; thumb: string }[] = [
  { id: "nour", label: "نور ولؤلؤ", thumb: "/zahra-1.jpg" },
  { id: "wreath", label: "إكليل ورد", thumb: "" },
  { id: "turquoise", label: "فيروز", thumb: "/zahra-2.jpg" },
];

const CX = 160, CY = 150, N = 100, GAP = 22;
function pos(i: number, r = 118) {
  const a = ((90 + GAP / 2 + (i + 0.5) * ((360 - GAP) / N)) * Math.PI) / 180;
  return { x: CX + r * Math.cos(a), y: CY + r * Math.sin(a) };
}

function Rose({ x, y, s, c }: { x: number; y: number; s: number; c: [string, string, string] }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="-12" cy="9" rx="10" ry="4" fill="#6c9a62" transform="rotate(-25 -12 9)" />
      <ellipse cx="12" cy="10" rx="10" ry="4" fill="#5c8a52" transform="rotate(25 12 10)" />
      <circle r="13" fill={c[0]} /><circle r="9" fill={c[1]} /><circle r="5" fill={c[2]} />
      <path d="M-3 0 a3 3 0 1 1 6 0" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="1.2" />
    </g>
  );
}
const ROSE_COLORS: [string, string, string][] = [["#e88aa0", "#d0607c", "#f6c2cd"], ["#f4b6c2", "#e7899f", "#fbe0e6"], ["#ffffff", "#f1e4e7", "#e2cdd3"]];
// إكليل ثابت (نفس الشكل كل مرة)
const WREATH = Array.from({ length: 26 }, (_, k) => k).filter((k) => { const d = (k * 360) / 26; return !(d > 70 && d < 110); })
  .map((k) => { const a = (k * 2 * Math.PI) / 26; return { x: +(CX + 132 * Math.cos(a)).toFixed(1), y: +(CY + 132 * Math.sin(a)).toFixed(1), s: 0.55 + ((k * 37) % 25) / 100, c: ROSE_COLORS[(k * 7) % 3] }; });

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
        {WREATH.map((r, k) => <Rose key={k} {...r} />)}
        {progress < N && (() => { const p = pos(progress, 104); return <circle cx={p.x} cy={p.y} r="5" fill="#e88aa0" opacity=".7" filter="url(#glow)" />; })()}
        {idx.map((i) => { const p = pos(i, 104), d = i < progress; return <circle key={i} cx={p.x} cy={p.y} r={d ? 2.7 : 2.2} fill={d ? "#c9963a" : "#ead7c0"} />; })}
        <Rose x={CX} y={282} s={1.15} c={ROSE_COLORS[0]} />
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
    bg: { background: "radial-gradient(circle at 50% 42%,#fffdfb,#fdf0f2 70%,#f7dde3)" },
    text: "#6a2c3c", sub: "#9a6a78", pill: false,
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
