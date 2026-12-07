"use client";

/** مسباح طيني (تربة) بمئة حبة، مع ورد. progress = عدد الحبات المسبّحة (٠–١٠٠) */
const CX = 160, CY = 150, R = 118, N = 100;
const GAP = 22; // درجات الفراغ تحت عند «الإمام»
const SEP = [34, 67]; // فواصل بين التكبير والتحميد والتسبيح

function beadPos(i: number) {
  const a = ((90 + GAP / 2 + (i + 0.5) * ((360 - GAP) / N)) * Math.PI) / 180;
  return { x: CX + R * Math.cos(a), y: CY + R * Math.sin(a) };
}

function Rose({ x, y, s = 1, rot = 0 }: { x: number; y: number; s?: number; rot?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} aria-hidden>
      <path d="M-4 6 C-26 4 -30 22 -18 26 C-10 22 -6 14 -4 6Z" fill="#5f8a55" />
      <path d="M4 6 C24 10 26 28 12 28 C6 22 4 14 4 6Z" fill="#4e7a47" />
      <circle r="15" fill="#c9566b" />
      <path d="M-14 -2 C-12 -16 12 -16 14 -2 C8 -8 -8 -8 -14 -2Z" fill="#d97a8b" />
      <circle r="10" fill="#b8435a" />
      <path d="M-9 1 C-8 -9 8 -9 9 1 C4 -4 -4 -4 -9 1Z" fill="#e295a3" />
      <circle r="5.5" fill="#9e3349" />
      <path d="M-4 1 C-3 -4 3 -4 4 1" fill="none" stroke="#e8a6b2" strokeWidth="1.4" strokeLinecap="round" />
    </g>
  );
}

export default function Misbaha({ progress, roses = true }: { progress: number; roses?: boolean }) {
  const beads = Array.from({ length: N }, (_, i) => i);
  const imam = { x: CX, y: CY + R + 6 };
  return (
    <svg viewBox="0 0 320 360" className="h-full w-full" aria-hidden>
      <defs>
        <radialGradient id="clayDone" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#c9a27e" /><stop offset=".55" stopColor="#8a5f3f" /><stop offset="1" stopColor="#5a3b26" />
        </radialGradient>
        <radialGradient id="clayTodo" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#efe2cf" /><stop offset=".6" stopColor="#cdb393" /><stop offset="1" stopColor="#a98b6a" />
        </radialGradient>
        <radialGradient id="claySep" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#7b5a45" /><stop offset="1" stopColor="#3a2418" />
        </radialGradient>
        <filter id="glow" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="2.5" /></filter>
      </defs>

      {/* الخيط */}
      <circle cx={CX} cy={CY} r={R} fill="none" stroke="#8c6f55" strokeWidth=".8" opacity=".5" />

      {/* الورد */}
      {roses && <>
      <Rose x={38} y={36} s={1.05} rot={-20} />
      <Rose x={284} y={44} s={0.85} rot={25} />
      <Rose x={52} y={300} s={0.75} rot={10} />
      <Rose x={272} y={296} s={0.95} rot={-15} />
      </>}

      {beads.map((i) => {
        const p = beadPos(i), done = i < progress, cur = i === progress;
        const sep = SEP.includes(i);
        return (
          <g key={i}>
            {cur && <circle cx={p.x} cy={p.y} r="7" fill="var(--zahra)" opacity=".55" filter="url(#glow)" />}
            <circle cx={p.x} cy={p.y} r={sep ? 5.6 : cur ? 4.9 : 4.2}
              fill={sep ? "url(#claySep)" : done ? "url(#clayDone)" : "url(#clayTodo)"} />
          </g>
        );
      })}

      {/* الإمام والشرّابة */}
      <path d={`M${imam.x - 4} ${imam.y + 6} L${imam.x - 9} ${imam.y + 46} L${imam.x + 9} ${imam.y + 46} L${imam.x + 4} ${imam.y + 6}Z`} fill="#6e4a33" />
      {[-7, -3.5, 0, 3.5, 7].map((dx) => <line key={dx} x1={imam.x + dx} y1={imam.y + 44} x2={imam.x + dx * 1.3} y2={imam.y + 62} stroke="#6e4a33" strokeWidth="1.3" strokeLinecap="round" />)}
      <ellipse cx={imam.x} cy={imam.y} rx="8" ry="9.5" fill="url(#claySep)" />
      <circle cx={imam.x} cy={imam.y + 15} r="4.5" fill="url(#clayDone)" />
    </svg>
  );
}
