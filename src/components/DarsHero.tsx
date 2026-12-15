"use client";

import { useEffect, useState } from "react";

/**
 * رأس صفحة الدرس: تصميم آريا نفسه (public/class/hero.webp) وفوقه حركات خفيفة:
 * السبحة المتدلية تتمايل، ورقة من المصحف تنقلب كل شوي، ونور الفوانيس والنجوم يلمع.
 * الإحداثيات بنفس مقاس الصورة (756×840).
 */
const RIGHT = "M380 572 Q415 548 455 543 L487 608 Q440 616 382 642 Z";
const MID = "M380 572 Q392 528 404 500 L412 566 Q398 604 382 642 Z";
// [x, y, مدة اللمعة, تأخيرها]
const STARS: [number, number, number, number][] = [
  [300, 300, 2.6, 0], [560, 330, 3.4, 1.1], [250, 520, 4.1, 2], [540, 600, 2.9, .6], [470, 420, 3.8, 1.7], [330, 440, 3.2, 2.6],
  [70, 470, 3.6, .3], [690, 520, 3, 1.4], [200, 250, 4.4, 2.2], [600, 230, 3.1, .9], [150, 700, 3.7, 1.9], [640, 700, 2.8, .4],
  [430, 330, 3.5, 2.9], [120, 560, 4, 1.2],
];
const LEFT = "M380 572 Q345 548 308 543 L275 608 Q322 616 378 642 Z";

export default function DarsHero({ title, left, right, cover }: { title: string; left: string; right: string; cover?: boolean }) {
  const [still, setStill] = useState(false);
  useEffect(() => { setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  return (
    <svg viewBox="0 0 756 840" preserveAspectRatio={cover ? "xMidYMid slice" : undefined} className={cover ? "block h-full w-full" : "block h-auto w-full"} role="img" aria-label={`درس اليوم: ${title}`}>
      <defs>
        <radialGradient id="dh-glow"><stop offset="0" stopColor="#ffe9a6" stopOpacity=".9" /><stop offset="1" stopColor="#ffe9a6" stopOpacity="0" /></radialGradient>
        <linearGradient id="dh-fade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#123c2f" stopOpacity="0" /><stop offset="1" stopColor="#123c2f" /></linearGradient>
        <linearGradient id="dh-ray" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#fff2bf" stopOpacity=".9" /><stop offset="1" stopColor="#fff2bf" stopOpacity="0" /></linearGradient>
        <linearGradient id="dh-page" x1="0" x2="1"><stop offset="0" stopColor="#d9cfae" /><stop offset=".5" stopColor="#f7f0dc" /><stop offset="1" stopColor="#efe5c8" /></linearGradient>
      </defs>
      <image href="/class/hero.webp" width="756" height="840" />

      {/* نور الشبّاك: أشعة تشع من فوق المصحف */}
      <g style={{ mixBlendMode: "screen" }}>
        <ellipse cx="380" cy="390" rx="130" ry="100" fill="url(#dh-glow)" opacity=".3">
          {!still && <animate attributeName="opacity" values=".2;.55;.2" dur="4.5s" repeatCount="indefinite" />}
        </ellipse>
        <g opacity=".35">
          {!still && <animate attributeName="opacity" values=".18;.5;.18" dur="6s" repeatCount="indefinite" />}
          {!still && <animateTransform attributeName="transform" type="rotate" values="-3 380 350;3 380 350;-3 380 350" dur="14s" repeatCount="indefinite" />}
          {[-34, -20, -8, 4, 16, 28, 40].map((a, k) => (
            <path key={k} d="M380 350 L372 560 L388 560 Z" fill="url(#dh-ray)" transform={`rotate(${a} 380 350)`} />
          ))}
        </g>
      </g>

      {/* الفوانيس: هالة تشع وتنبض مثل الشمعة */}
      {[[102, 318, "2.7s"], [480, 470, "3.3s"]].map(([x, y, d]) => (
        <g key={x} style={{ mixBlendMode: "screen" }}>
          <circle cx={x} cy={y} r="58" fill="url(#dh-glow)" opacity=".25">
            {!still && <animate attributeName="r" values="46;64;50;60;46" dur={d as string} repeatCount="indefinite" />}
            {!still && <animate attributeName="opacity" values=".2;.45;.25;.4;.2" dur={d as string} repeatCount="indefinite" />}
          </circle>
          <circle cx={x} cy={y} r="18" fill="#fff3c2" opacity=".5">
            {!still && <animate attributeName="opacity" values=".35;.8;.45;.75;.35" dur={d as string} repeatCount="indefinite" />}
          </circle>
        </g>
      ))}

      {/* النجوم تتلألأ: نجمة بأربع رؤوس تكبر وتلمع */}
      {STARS.map(([x, y, d, b], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <g opacity="0">
            {!still && <animate attributeName="opacity" values="0;1;0" dur={`${d}s`} begin={`${b}s`} repeatCount="indefinite" />}
            {!still && <animateTransform attributeName="transform" type="scale" values=".3;1.2;.3" dur={`${d}s`} begin={`${b}s`} repeatCount="indefinite" />}
            <path d="M0 -9 Q1.2 -1.2 9 0 Q1.2 1.2 0 9 Q-1.2 1.2 -9 0 Q-1.2 -1.2 0 -9 Z" fill="#fff6d0" />
            <circle r="3.5" fill="url(#dh-glow)" />
          </g>
        </g>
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
