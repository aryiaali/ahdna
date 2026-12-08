"use client";

// خريطة المدينة مرسومة من فوق: الصحون والأبواب والقباب والممشى والمحطات، ونقطة الطفل تتحرك معاه
// نوعين: «صغيرة» بالزاوية تلحق الطفل، و«كاملة» يختار منها الطفل وين يروح

import { useEffect, useMemo, useRef, useState } from "react";
import type { PlaceId, Station } from "./data";
import {
  LAYOUTS,
  citySpots,
  gateOf,
  shrineCenter,
  type Layout,
} from "./layout";

export type Pose = { x: number; z: number; heading: number; cam: number };

const hex = (n: number) => `#${n.toString(16).padStart(6, "0")}`;

const KIND_GLYPH: Record<Station["kind"], string> = {
  story:
    "M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v13",
  quiz: "M9.5 9.5a2.5 2.5 0 015 .3c0 1.7-2.5 2-2.5 3.7M12 16.5v.2",
  salam:
    "M12 20s-7-4.2-7-9.4A3.9 3.9 0 0112 8.4a3.9 3.9 0 017 2.2C19 15.8 12 20 12 20z",
  tasbih: "M12 3a6 6 0 100 12 6 6 0 000-12zM12 15v3M10.5 21h3l-1.5-3z",
};

/* ───── رسم المدينة (SVG بإحداثيات العالم نفسها: x يمين، z تحت) ───── */

function CityArt({ L, detail }: { L: Layout; detail: boolean }) {
  const v = L.view;
  const houses = useMemo(
    () =>
      citySpots(L.bounds, 5).filter(
        (h) =>
          h.x > v.minX - 6 &&
          h.x < v.maxX + 6 &&
          h.z > v.minZ - 6 &&
          h.z < v.maxZ + 6,
      ),
    [L, v],
  );
  return (
    <svg
      viewBox={`${v.minX} ${v.minZ} ${v.maxX - v.minX} ${v.maxZ - v.minZ}`}
      className="absolute inset-0 h-full w-full"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
    >
      <defs>
        <pattern id="tiles" width="2" height="2" patternUnits="userSpaceOnUse">
          <rect width="2" height="2" fill="#fbf6ec" />
          <path
            d="M0 0h2v2H0z"
            fill="none"
            stroke="#eadcc0"
            strokeWidth=".06"
          />
          <circle cx="1" cy="1" r=".12" fill="#e4cf9f" />
        </pattern>
        <pattern
          id="sahnTiles"
          width="3"
          height="3"
          patternUnits="userSpaceOnUse"
        >
          <rect width="3" height="3" fill="#fffaf0" />
          <path
            d="M1.5 .6l.9.9-.9.9-.9-.9z"
            fill="none"
            stroke="#e6d3a8"
            strokeWidth=".07"
          />
        </pattern>
        <radialGradient id="gold" cx=".38" cy=".35" r=".7">
          <stop offset="0" stopColor="#fff3c4" />
          <stop offset=".45" stopColor="#f3c14a" />
          <stop offset="1" stopColor="#b9820f" />
        </radialGradient>
        <linearGradient id="tileBlue" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#3a6fc4" />
          <stop offset="1" stopColor="#1f4690" />
        </linearGradient>
        <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow
            dx=".25"
            dy=".45"
            stdDeviation=".45"
            floodColor="#5a3d12"
            floodOpacity=".28"
          />
        </filter>
      </defs>

      {/* الأرض والبيوت */}
      <rect
        x={v.minX - 10}
        y={v.minZ - 10}
        width={v.maxX - v.minX + 20}
        height={v.maxZ - v.minZ + 20}
        fill={L.buildings ? "#8fca5e" : "#e9d9b6"}
      />
      {L.buildings && <HubArt L={L} detail={detail} />}
      {!L.buildings && houses.map((h, i) => (
        <g key={i} filter="url(#soft)">
          <rect
            x={h.x - h.w / 2}
            y={h.z - h.d / 2}
            width={h.w}
            height={h.d}
            rx=".5"
            fill={i % 3 ? "#dcc49a" : "#d3b88b"}
          />
          <rect
            x={h.x - h.w / 2 + 0.7}
            y={h.z - h.d / 2 + 0.7}
            width={h.w - 1.4}
            height={h.d - 1.4}
            rx=".3"
            fill="none"
            stroke="#c4a777"
            strokeWidth=".12"
          />
        </g>
      ))}

      {/* الساحة */}
      {!L.buildings && <rect
        x={L.plaza.minX}
        y={L.plaza.minZ}
        width={L.plaza.maxX - L.plaza.minX}
        height={L.plaza.maxZ - L.plaza.minZ}
        fill="url(#tiles)"
      />}

      {/* الممشى الأخضر */}
      {L.runner.w > 0 && <><rect
        x={L.runner.x - L.runner.w / 2}
        y={L.runner.z - L.runner.d / 2}
        width={L.runner.w}
        height={L.runner.d}
        fill="#127042"
      />
      <rect
        x={L.runner.x - L.runner.w / 2 + 0.3}
        y={L.runner.z - L.runner.d / 2}
        width={L.runner.w - 0.6}
        height={L.runner.d}
        fill="none"
        stroke="#e1b04a"
        strokeWidth=".2"
      /></>}

      {/* الصحون والحرم */}
      {L.holy.map((h) => {
        const hw = h.sahnW / 2;
        const hd = h.sahnD / 2;
        const g = gateOf(h);
        const sc = shrineCenter(h);
        const s = h.size;
        const wall = 1.4;
        const gz = g.z; // خط الباب
        const backZ = h.cz - h.facing * hd;
        return (
          <g key={h.id}>
            <rect
              x={h.cx - hw}
              y={h.cz - hd}
              width={h.sahnW}
              height={h.sahnD}
              fill="url(#sahnTiles)"
            />
            {/* الجدران مع فتحة الباب */}
            <g
              stroke="#c79a4e"
              strokeWidth={wall}
              strokeLinecap="square"
              fill="none"
              filter="url(#soft)"
            >
              <path
                d={`M${h.cx - h.gate / 2} ${gz} H${h.cx - hw} V${backZ} H${h.cx + hw} V${gz} H${h.cx + h.gate / 2}`}
              />
            </g>
            <g stroke="#f3cf6a" strokeWidth=".25" fill="none">
              <path
                d={`M${h.cx - h.gate / 2} ${gz} H${h.cx - hw} V${backZ} H${h.cx + hw} V${gz} H${h.cx + h.gate / 2}`}
              />
            </g>
            {/* الباب */}
            <rect
              x={h.cx - h.gate / 2 - 1.6}
              y={gz - 1.1}
              width="1.6"
              height="2.2"
              rx=".3"
              fill="url(#tileBlue)"
            />
            <rect
              x={h.cx + h.gate / 2}
              y={gz - 1.1}
              width="1.6"
              height="2.2"
              rx=".3"
              fill="url(#tileBlue)"
            />
            {h.clock && (
              <g>
                <circle
                  cx={h.cx}
                  cy={gz}
                  r="1.9"
                  fill="#fffaf0"
                  stroke="#1f4690"
                  strokeWidth=".45"
                />
                <path
                  d={`M${h.cx} ${gz}v-1.1M${h.cx} ${gz}h.8`}
                  stroke="#2b2114"
                  strokeWidth=".22"
                  strokeLinecap="round"
                />
              </g>
            )}
            {/* الحرم: كاشي أزرق، قبة ذهب، منارتين */}
            <g filter="url(#soft)">
              <rect
                x={h.cx - s / 2}
                y={sc.z - s / 2}
                width={s}
                height={s}
                rx=".6"
                fill="url(#tileBlue)"
              />
              <rect
                x={h.cx - s / 2 + 0.6}
                y={sc.z - s / 2 + 0.6}
                width={s - 1.2}
                height={s - 1.2}
                rx=".4"
                fill="none"
                stroke="#f3cf6a"
                strokeWidth=".22"
              />
              <circle cx={h.cx} cy={sc.z} r={s * 0.3} fill="url(#gold)" />
              <circle
                cx={h.cx}
                cy={sc.z}
                r={s * 0.3}
                fill="none"
                stroke="#9b6c0c"
                strokeWidth=".15"
              />
              {[-1, 1].map((k) => (
                <circle
                  key={k}
                  cx={h.cx + k * (s / 2 + 0.2)}
                  cy={sc.z + h.facing * (s / 2 + 0.2)}
                  r=".95"
                  fill="url(#gold)"
                  stroke="#9b6c0c"
                  strokeWidth=".12"
                />
              ))}
            </g>
            {detail && (
              <text
                x={h.cx}
                y={(backZ + sc.z - (h.facing * s) / 2) / 2}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize="2"
                fontWeight="700"
                fill="#5a3d12"
                style={{ fontFamily: "var(--font-plex)" }}
              >
                {h.name}
              </text>
            )}
          </g>
        );
      })}

      {L.fountain && (
        <g filter="url(#soft)">
          <polygon
            points={Array.from({ length: 8 }, (_, i) => {
              const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
              return `${L.fountain!.x + Math.cos(a) * L.fountain!.r},${L.fountain!.z + Math.sin(a) * L.fountain!.r}`;
            }).join(" ")}
            fill="#5fb3dc"
            stroke="#e3d3b4"
            strokeWidth=".5"
          />
          <circle
            cx={L.fountain.x}
            cy={L.fountain.z}
            r=".6"
            fill="url(#gold)"
          />
        </g>
      )}

      {/* نخيل وفوانيس */}
      {L.palms.map(([x, z], i) => (
        <g key={i} transform={`translate(${x} ${z})`}>
          <circle r="1.7" fill="#2e8b4f" opacity=".25" />
          {Array.from({ length: 6 }, (_, k) => (
            <ellipse
              key={k}
              rx="1.3"
              ry=".38"
              fill="#3fae5a"
              transform={`rotate(${k * 30}) translate(.6 0)`}
            />
          ))}
          <circle r=".35" fill="#8a5a2b" />
        </g>
      ))}
      {L.lamps.map(([x, z], i) => (
        <circle
          key={i}
          cx={x}
          cy={z}
          r=".45"
          fill="#ffd36b"
          stroke="#24211c"
          strokeWidth=".2"
        />
      ))}

      {detail &&
        L.notes.map((n) => (
          <text
            key={n.text}
            x={n.x}
            y={n.z}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="1.7"
            fontWeight="700"
            fill="#fff6d6"
            transform={
              n.text === "بين الحرمين" ? `rotate(-90 ${n.x} ${n.z})` : undefined
            }
            style={{ fontFamily: "var(--font-plex)", letterSpacing: ".1px" }}
          >
            {n.text}
          </text>
        ))}
    </svg>
  );
}

/* ───── مدينة الأحباب: عشب، ساحة حجر، مباني ملوّنة وأشجار ───── */

const HUB_STONES: [number, number, number, number][] = [
  [0, 17, 7, 14], [0, -16, 30, 8], [-14, -4, 6, 7], [13, -8, 6, 7], [14, 3, 5, 5], [12.5, 12, 4, 5],
];
const HUB_ROOF: Record<string, string> = { shrine: "#2f6fc0", library: "#3b82d6", school: "#c96a3b", house: "#d64a2f", garden: "#6dbb48" };

function HubArt({ L, detail }: { L: Layout; detail: boolean }) {
  return (
    <g>
      {HUB_STONES.map(([x, z, w, d], i) => (
        <rect key={i} x={x - w / 2} y={z - d / 2} width={w} height={d} rx=".6" fill="#e8dcc4" />
      ))}
      <circle cx="0" cy="0" r="13" fill="#eee3cc" stroke="#cdbb98" strokeWidth=".35" />
      {L.beds?.map((b, i) => (
        <rect key={i} x={b.x - b.w / 2} y={b.z - b.d / 2} width={b.w} height={b.d} rx="1" fill="#4f9a3a" stroke="#e86a8a" strokeWidth=".35" strokeDasharray=".4 .6" />
      ))}
      {L.buildings!.map((b) => {
        const rot = b.face === "+x" ? 90 : b.face === "-x" ? -90 : 0;
        return (
          <g key={b.id} filter="url(#soft)">
            <rect x={b.x - b.w / 2} y={b.z - b.d / 2} width={b.w} height={b.d} rx=".8" fill={b.kind === "garden" ? "#5fae45" : "#f1e2c2"} stroke={HUB_ROOF[b.kind]} strokeWidth=".6" />
            {b.kind === "shrine" && <circle cx={b.x} cy={b.z} r={b.w * 0.28} fill="url(#gold)" stroke="#9b6c0c" strokeWidth=".15" />}
            {b.kind === "library" && <circle cx={b.x} cy={b.z} r={b.d * 0.32} fill="url(#tileBlue)" />}
            {b.kind === "school" && <circle cx={b.x} cy={b.z} r="1.4" fill="#fffaf0" stroke="#7b4bd6" strokeWidth=".4" />}
            {b.kind === "house" && <path d={`M${b.x - b.w / 2} ${b.z}h${b.w}`} stroke="#b23a22" strokeWidth={b.d * 0.9} opacity=".8" transform={`rotate(${rot} ${b.x} ${b.z})`} />}
            {b.kind === "garden" && <path d={`M${b.x} ${b.z - 1.4}l.6 1.6h-1.2z M${b.x - 0.9} ${b.z + 0.4}h1.8v.6h-1.8z`} fill="url(#gold)" />}
            {detail && (
              <text x={b.x} y={b.z + (b.kind === "shrine" ? b.d * 0.42 : 0)} textAnchor="middle" dominantBaseline="middle" fontSize={b.kind === "shrine" ? 1.9 : 1.35} fontWeight="700" fill="#3a2a10" stroke="#fffaf0" strokeWidth=".35" paintOrder="stroke" style={{ fontFamily: "var(--font-plex)" }}>
                {b.name}
              </text>
            )}
          </g>
        );
      })}
      {L.trees?.map(([x, z, k], i) => (
        <g key={i} transform={`translate(${x} ${z})`}>
          <circle r={1.9 * k} fill="#2f7d32" opacity=".35" transform="translate(.4 .5)" />
          <circle r={1.8 * k} fill="#46a043" />
          <circle r={1 * k} cx={-0.5 * k} cy={-0.5 * k} fill="#69c255" />
        </g>
      ))}
    </g>
  );
}

/* ───── سهم الطفل ───── */

function KidArrow({ color, size }: { color: string; size: number }) {
  return (
    <span className="relative block" style={{ width: size, height: size }}>
      <span
        className="absolute inset-0 animate-ping rounded-full opacity-40"
        style={{ background: color }}
      />
      <svg
        viewBox="0 0 24 24"
        className="relative h-full w-full drop-shadow-[0_2px_3px_rgba(0,0,0,.35)]"
      >
        <circle cx="12" cy="12" r="10.5" fill="#fff" />
        <circle cx="12" cy="12" r="8.2" fill={color} />
        <path d="M12 5.2l4.3 10-4.3-2.4-4.3 2.4z" fill="#fff" />
      </svg>
    </span>
  );
}

function StationPin({
  s,
  done,
  size,
  onPick,
  showLabel,
}: {
  s: Station;
  done: boolean;
  size: number;
  onPick?: () => void;
  showLabel: boolean;
}) {
  const c = hex(s.color);
  const body = (
    <>
      <span
        className="relative grid place-items-center rounded-full ring-2 ring-white shadow-[0_3px_8px_rgba(60,35,5,.35)]"
        style={{ width: size, height: size, background: c }}
      >
        <svg
          viewBox="0 0 24 24"
          style={{ width: size * 0.58, height: size * 0.58 }}
          fill={s.kind === "salam" ? "#fff" : "none"}
          stroke="#fff"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={KIND_GLYPH[s.kind]} />
        </svg>
        {done && (
          <span className="absolute -end-1 -top-1 grid h-[18px] w-[18px] place-items-center rounded-full bg-emerald-600 ring-2 ring-white">
            <svg
              viewBox="0 0 24 24"
              className="h-3 w-3"
              fill="none"
              stroke="#fff"
              strokeWidth={4}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </span>
        )}
      </span>
      {showLabel && (
        <span className="mt-1 whitespace-nowrap rounded-full bg-white/95 px-2.5 py-0.5 text-[12.5px] font-bold text-[#2b2114] shadow-[0_2px_6px_rgba(60,35,5,.2)] ring-1 ring-black/5">
          {s.title}
        </span>
      )}
    </>
  );
  return onPick ? (
    <button
      onClick={onPick}
      className="flex flex-col items-center transition hover:scale-110 active:scale-95"
      aria-label={s.title}
    >
      {body}
    </button>
  ) : (
    <span className="flex flex-col items-center">{body}</span>
  );
}

// يحدّث مكان الطفل كل فريم بدون ما يعيد رسم الخريطة
function usePose(getPose: () => Pose | null, apply: (p: Pose) => void) {
  const applyRef = useRef(apply);
  applyRef.current = apply;
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const p = getPose();
      if (p) applyRef.current(p);
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [getPose]);
}

/* ───── الخريطة الصغيرة (تلحق الطفل) ───── */

export function MiniMap({
  place,
  stations,
  done,
  color,
  getPose,
  onOpen,
}: {
  place: PlaceId;
  stations: Station[];
  done: string[];
  color: string;
  getPose: () => Pose | null;
  onOpen: () => void;
}) {
  const L = LAYOUTS[place];
  const v = L.view;
  const S = 3.4; // بكسل لكل متر
  const W = (v.maxX - v.minX) * S;
  const H = (v.maxZ - v.minZ) * S;
  const inner = useRef<HTMLDivElement>(null);
  const arrow = useRef<HTMLDivElement>(null);
  usePose(getPose, (p) => {
    if (inner.current)
      inner.current.style.transform = `translate(${-(p.x - v.minX) * S}px, ${-(p.z - v.minZ) * S}px)`;
    if (arrow.current)
      arrow.current.style.transform = `translate(-50%,-50%) rotate(${Math.PI - p.heading}rad)`;
  });
  return (
    <button
      onClick={onOpen}
      className="group relative block h-[112px] w-[112px] overflow-hidden rounded-full bg-[#e9d9b6] shadow-[0_10px_28px_-10px_rgba(60,35,5,.6)] ring-[5px] ring-[#8a5a2b] outline outline-2 outline-[#f3cf6a] sm:h-[140px] sm:w-[140px]"
      aria-label="افتح الخريطة"
    >
      <div className="absolute left-1/2 top-1/2">
        <div
          ref={inner}
          className="absolute left-0 top-0"
          style={{ width: W, height: H }}
        >
          <CityArt L={L} detail={false} />
          {stations.map((s) => (
            <span
              key={s.id}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: (s.x - v.minX) * S, top: (s.z - v.minZ) * S }}
            >
              <StationPin
                s={s}
                done={done.includes(s.id)}
                size={20}
                showLabel={false}
              />
            </span>
          ))}
        </div>
      </div>
      <div ref={arrow} className="absolute left-1/2 top-1/2">
        <KidArrow color={color} size={24} />
      </div>
      {/* علامة الشمال */}
      <span className="absolute left-1/2 top-1 grid h-5 w-5 -translate-x-1/2 place-items-center rounded-full bg-[#8a5a2b] text-[10px] font-black text-[#ffe08a] ring-1 ring-[#f3cf6a]">
        N
      </span>
    </button>
  );
}

/* ───── الخريطة الكاملة ───── */

export function FullMap({
  place,
  stations,
  done,
  color,
  getPose,
  onPick,
}: {
  place: PlaceId;
  stations: Station[];
  done: string[];
  color: string;
  getPose: () => Pose | null;
  onPick: (s: Station) => void;
}) {
  const L = LAYOUTS[place];
  const v = L.view;
  const w = v.maxX - v.minX;
  const h = v.maxZ - v.minZ;
  const pct = (x: number, z: number) => ({
    left: `${((x - v.minX) / w) * 100}%`,
    top: `${((z - v.minZ) / h) * 100}%`,
  });
  const arrow = useRef<HTMLDivElement>(null);
  usePose(getPose, (p) => {
    const el = arrow.current;
    if (!el) return;
    const q = pct(p.x, p.z);
    el.style.left = q.left;
    el.style.top = q.top;
    el.style.transform = `translate(-50%,-50%) rotate(${Math.PI - p.heading}rad)`;
  });
  // الخريطة تاخذ أكبر مساحة تقدر عليها بدون ما تتمطط
  const box = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const k = Math.min(el.clientWidth / w, el.clientHeight / h);
      setFit({ w: w * k, h: h * k });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [w, h]);
  return (
    <div ref={box} className="flex h-full w-full items-center justify-center">
      {fit && (
        <div
          className="relative shrink-0 overflow-hidden rounded-[24px] bg-[#e9d9b6] shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)]"
          style={{ width: fit.w, height: fit.h }}
        >
          <CityArt L={L} detail />
          {stations.map((s) => (
            <span
              key={s.id}
              className="absolute z-[1] -translate-x-1/2 -translate-y-[18px]"
              style={pct(s.x, s.z)}
            >
              <StationPin
                s={s}
                done={done.includes(s.id)}
                size={36}
                showLabel
                onPick={() => onPick(s)}
              />
            </span>
          ))}
          <div ref={arrow} className="pointer-events-none absolute z-[2]">
            <KidArrow color={color} size={30} />
          </div>
        </div>
      )}
    </div>
  );
}
