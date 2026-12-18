"use client";

import LuxIcon from "./LuxIcon";
import { useEffect, useRef, useState } from "react";
import Link from "./Link";
import { fmtNum } from "@/lib/dates";

const KAABA = { lat: 21.422487, lon: 39.826206 };
const rad = (d: number) => (d * Math.PI) / 180, deg = (r: number) => (r * 180) / Math.PI;

/** اتجاه القبلة من الشمال (بالدرجات) والمسافة لمكة بالكيلومتر */
export function qiblaFrom(lat: number, lon: number) {
  const φ1 = rad(lat), φ2 = rad(KAABA.lat), Δλ = rad(KAABA.lon - lon);
  const b = (deg(Math.atan2(Math.sin(Δλ) * Math.cos(φ2), Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ))) + 360) % 360;
  const d = 2 * 6371 * Math.asin(Math.sqrt(Math.sin((φ2 - φ1) / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2));
  return { bearing: b, km: d };
}

type OrientationEv = DeviceOrientationEvent & { webkitCompassHeading?: number };

/** بوصلة القبلة: تاخذ موقعك من الجوال (ما ينحفظ ولا يطلع من جهازك) وتدوّر القرص حسب اتجاه الجوال */
export default function Qibla() {
  const [pos, setPos] = useState<{ bearing: number; km: number } | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  const [err, setErr] = useState("");
  const [started, setStarted] = useState(false);
  const smooth = useRef<number | null>(null);
  const buzzed = useRef(false);

  function locate() {
    if (!navigator.geolocation) { setErr("جهازك لا يدعم تحديد الموقع."); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => setPos(qiblaFrom(p.coords.latitude, p.coords.longitude)),
      () => setErr("تعذّر تحديد موقعك. اسمح للتطبيق باستخدام الموقع من إعدادات الهاتف، ثم حاوِل مرةً أخرى."),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 600000 },
    );
  }

  async function start() {
    setErr(""); setStarted(true); locate();
    const D = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
    if (typeof D?.requestPermission === "function") {
      try { if ((await D.requestPermission()) !== "granted") { setErr("يجب السماح باستخدام حسّاسات الحركة لتعمل البوصلة."); } } catch { setErr("تعذّر تشغيل البوصلة. حاوِل مرةً أخرى."); }
    }
  }

  useEffect(() => {
    if (!started) return;
    const on = (e: OrientationEv) => {
      let h: number | null = null;
      if (typeof e.webkitCompassHeading === "number") h = e.webkitCompassHeading;
      else if (e.absolute && typeof e.alpha === "number") h = (360 - e.alpha) % 360;
      if (h == null) return;
      // تنعيم الحركة عشان الإبرة ما ترجف
      const p = smooth.current;
      if (p == null) smooth.current = h; else { let d = h - p; if (d > 180) d -= 360; if (d < -180) d += 360; smooth.current = (p + d * 0.25 + 360) % 360; }
      setHeading(smooth.current);
    };
    const ev = "ondeviceorientationabsolute" in window ? "deviceorientationabsolute" : "deviceorientation";
    window.addEventListener(ev, on as EventListener, true);
    return () => window.removeEventListener(ev, on as EventListener, true);
  }, [started]);

  const diff = pos && heading != null ? ((pos.bearing - heading + 540) % 360) - 180 : null;
  const aligned = diff != null && Math.abs(diff) < 4;
  useEffect(() => {
    if (aligned && !buzzed.current) { buzzed.current = true; try { navigator.vibrate?.(60); } catch {} }
    if (!aligned) buzzed.current = false;
  }, [aligned]);

  const dial = heading != null ? -heading : 0;
  const ticks = Array.from({ length: 72 }, (_, i) => i * 5);

  return (
    <main className="overflow-x-clip pb-28">
      <header className="bg-band px-4 pb-6 pt-[calc(24px+env(safe-area-inset-top))] text-band-ink">
        <div className="mx-auto max-w-5xl">
          <Link href="/" className="inline-flex min-h-11 items-center text-sm text-band-mute">→ الرئيسية</Link>
          <h1 className="mt-1 font-serif text-4xl font-bold">القبلة</h1>
          <p className="mt-1 text-sm text-band-mute">وجِّه الهاتف حتى تصير الكعبة في الأعلى عند السهم</p>
        </div>
      </header>

      <section className="mx-auto max-w-md px-4 pt-6">
        <div className={`card relative mx-auto p-5 transition ${aligned ? "ring-4 ring-[#e9bd52]/70" : ""}`}>
          <div className="relative mx-auto aspect-square w-full max-w-[340px] overflow-hidden rounded-full">
            {/* السهم الثابت: اتجاه الجوال */}
            <svg viewBox="0 0 20 16" className={`absolute left-1/2 top-0 z-10 h-5 w-6 -translate-x-1/2 ${aligned ? "text-[#d9a63a]" : "text-ink"}`} aria-hidden><path d="M10 16 L0 0 L20 0Z" fill="currentColor" /></svg>
            <svg viewBox="0 0 300 300" className="h-full w-full" style={{ transform: `rotate(${dial}deg)`, transition: "transform .15s linear" }} aria-hidden>
              <defs>
                <radialGradient id="qface" cx="50%" cy="45%" r="60%"><stop offset="0" stopColor="#14563f" className="qf0" /><stop offset="1" stopColor="#0b3527" className="qf1" /></radialGradient>
                <linearGradient id="qgold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff1b0" /><stop offset=".5" stopColor="#e3b44a" /><stop offset="1" stopColor="#9c6b16" /></linearGradient>
              </defs>
              <circle cx="150" cy="150" r="146" fill="url(#qgold)" />
              <circle cx="150" cy="150" r="139" fill="url(#qface)" />
              <circle cx="150" cy="150" r="104" fill="none" stroke="#e3b44a" strokeOpacity=".35" />
              {ticks.map((t) => (
                <line key={t} x1="150" y1={t % 90 === 0 ? 14 : t % 30 === 0 ? 16 : 18} x2="150" y2={t % 30 === 0 ? 30 : 24} stroke="#f1d79a" strokeOpacity={t % 30 === 0 ? 0.9 : 0.45} strokeWidth={t % 30 === 0 ? 2 : 1} transform={`rotate(${t} 150 150)`} />
              ))}
              {[["ش", 0], ["ق", 90], ["ج", 180], ["غ", 270]].map(([l, a]) => (
                <text key={l} x="150" y="52" textAnchor="middle" fontSize="20" fontWeight="700" fill={a === 0 ? "#ff8f8f" : "#f1d79a"} transform={`rotate(${a} 150 150)`}>{l}</text>
              ))}
              {/* إبرة القبلة */}
              {pos && (
                <g transform={`rotate(${pos.bearing} 150 150)`}>
                  <path d="M150 150 L143 92 L150 70 L157 92Z" fill="url(#qgold)" />
                  <circle cx="150" cy="150" r="9" fill="url(#qgold)" />
                  <g transform="translate(150 44)">
                    <rect x="-13" y="-13" width="26" height="26" rx="2" fill="#111" stroke="#e3b44a" strokeWidth="1.2" />
                    <rect x="-13" y="-6" width="26" height="4" fill="url(#qgold)" />
                  </g>
                </g>
              )}
            </svg>
          </div>

          <div className="mt-4 text-center">
            {!started ? (
              <>
                <button onClick={start} className="btn w-full justify-center bg-band text-band-ink">🧭 تشغيل البوصلة</button>
                <p className="mt-2 text-xs text-mute">نستخدم موقعك فقط لحساب اتجاه القبلة، ولا يُحفَظ ولا يخرج من جهازك.</p>
              </>
            ) : !pos ? (
              !err && <p className="text-mute">نحدِّد موقعك…</p>
            ) : (
              <>
                <p className={`font-serif text-2xl font-bold ${aligned ? "text-ahd" : ""}`}>
                  {heading == null ? "حرِّك الهاتف قليلًا…" : aligned ? "الهاتف باتجاه القبلة ✓" : diff! > 0 ? `القبلة على يمينك ${fmtNum(Math.round(diff!))}°` : `القبلة على يسارك ${fmtNum(Math.round(-diff!))}°`}
                </p>
                <p className="mt-1 text-sm text-mute">القبلة على {fmtNum(Math.round(pos.bearing))}° من الشمال · تبعد مكة {fmtNum(Math.round(pos.km))} كم</p>
                {heading == null && <p className="mt-2 text-xs text-mute">إذا لم يتحرّك القرص، فجهازك لا يحتوي على بوصلة. اتّجه {fmtNum(Math.round(pos.bearing))}° من الشمال.</p>}
              </>
            )}
            {started && err && <p className="mt-2 text-sm text-ashura">{err}</p>}
          </div>
        </div>
        <p className="mt-4 px-2 text-center text-xs text-mute">للدقّة: أمسِك الهاتف مستويًا، وأبعِده عن الحديد والمغناطيس. وإذا كانت القراءة خاطئة، فحرِّك الهاتف على شكل الرقم ٨ لتُعايَر البوصلة.</p>
      </section>
    </main>
  );
}

/** زر القبلة في الرئيسية */
export function QiblaTile() {
  return (
    <section className="mx-auto max-w-5xl px-4 pt-4" aria-label="القبلة">
      <Link href="/qibla/" className="flex items-center gap-4 card p-4">
        <LuxIcon glyph="compass" />
        <span className="flex-1 leading-tight">
          <b className="block font-serif text-2xl">القبلة</b>
          <small className="text-mute">بوصلة تدلُّك على اتجاه الكعبة 🕋</small>
        </span>
        <span className="lux-chev text-2xl leading-none text-mute" aria-hidden>‹</span>
      </Link>
    </section>
  );
}
