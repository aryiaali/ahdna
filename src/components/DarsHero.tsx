"use client";

import { useEffect, useState } from "react";

/**
 * رأس صفحة الدرس: تصميم آريا نفسه (public/class/hero.webp) وفوقه حركات خفيفة:
 * السبحة المتدلية تتمايل، ورقة من المصحف تنقلب كل شوي، ونور الفوانيس والنجوم يلمع.
 * الإحداثيات بنفس مقاس الصورة (756×840).
 */
const RIGHT = "M380 572 Q415 548 455 543 L487 608 Q440 616 382 642 Z";
const MID = "M380 572 Q392 528 404 500 L412 566 Q398 604 382 642 Z";
const LEFT = "M380 572 Q345 548 308 543 L275 608 Q322 616 378 642 Z";

export default function DarsHero({ title, left, right }: { title: string; left: string; right: string }) {
  const [still, setStill] = useState(false);
  useEffect(() => { setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  return (
    <svg viewBox="0 0 756 840" className="block h-auto w-full" role="img" aria-label={`درس اليوم: ${title}`}>
      <defs>
        <radialGradient id="dh-glow"><stop offset="0" stopColor="#ffe9a6" stopOpacity=".9" /><stop offset="1" stopColor="#ffe9a6" stopOpacity="0" /></radialGradient>
        <linearGradient id="dh-fade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#123c2f" stopOpacity="0" /><stop offset="1" stopColor="#123c2f" /></linearGradient>
        <linearGradient id="dh-page" x1="0" x2="1"><stop offset="0" stopColor="#d9cfae" /><stop offset=".5" stopColor="#f7f0dc" /><stop offset="1" stopColor="#efe5c8" /></linearGradient>
      </defs>
      <image href="/class/hero.webp" width="756" height="840" />

      {/* نور الشبّاك والفوانيس */}
      <ellipse cx="380" cy="380" rx="120" ry="90" fill="url(#dh-glow)" opacity=".25">
        {!still && <animate attributeName="opacity" values=".15;.4;.15" dur="5s" repeatCount="indefinite" />}
      </ellipse>
      {[[102, 318, 34, "3.1s"], [480, 470, 30, "3.7s"]].map(([x, y, r, d]) => (
        <circle key={x} cx={x} cy={y} r={r} fill="url(#dh-glow)" opacity=".45">
          {!still && <animate attributeName="opacity" values=".3;.7;.4;.65;.3" dur={d as string} repeatCount="indefinite" />}
        </circle>
      ))}
      {[[300, 300, "2.6s"], [560, 330, "3.4s"], [250, 520, "4.1s"], [540, 600, "2.9s"], [470, 420, "3.8s"]].map(([x, y, d]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="2.2" fill="#fff7d6" opacity="0">
          {!still && <animate attributeName="opacity" values="0;1;0" dur={d as string} repeatCount="indefinite" />}
        </circle>
      ))}

      {/* ورقة المصحف تنقلب من اليمين لليسار */}
      {!still && (
        <path d={RIGHT} fill="url(#dh-page)" stroke="#bfae84" strokeWidth=".8" opacity="0">
          <animate attributeName="d" values={`${RIGHT};${RIGHT};${MID};${LEFT};${LEFT}`} keyTimes="0;.62;.71;.8;1" dur="9s" repeatCount="indefinite"
            calcMode="spline" keySplines=".4 0 .6 1;.4 0 .6 1;.4 0 .6 1;.4 0 .6 1" />
          <animate attributeName="opacity" values="0;0;.95;.95;0;0" keyTimes="0;.6;.64;.78;.86;1" dur="9s" repeatCount="indefinite" />
        </path>
      )}

      {/* السبحة المتدلية: تتمايل من فوق */}
      <g>
        {!still && <animateTransform attributeName="transform" type="rotate" values="-2.4 212 396;2.4 212 396;-2.4 212 396" dur="5.5s" repeatCount="indefinite"
          calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1" />}
        <image href="/class/beads.png" x="130" y="390" width="155" height="255" />
      </g>

      <rect y="790" width="756" height="50" fill="url(#dh-fade)" />

      {/* الكلام: اسم الدرس والشارتين */}
      <text x="378" y="212" textAnchor="middle" direction="rtl" fontFamily="var(--font-serif, serif)" fontWeight="700" fontSize={title.length > 18 ? 28 : 34} fill="#f1dfa6">{title}</text>
      <text x="94" y="142" textAnchor="middle" direction="rtl" fontSize={left.length > 12 ? 13 : 15} fill="#f1dfa6">{left}</text>
      <text x="661" y="142" textAnchor="middle" direction="rtl" fontSize={right.length > 12 ? 13 : 15} fill="#f1dfa6">{right}</text>
    </svg>
  );
}
