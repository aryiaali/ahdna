// مخطط كربلاء والنجف: نفس الأرقام يبني منها العالم الثلاثي الأبعاد وترسم منها الخريطة (بدون three حتى تنحمّل الخريطة بسرعة)

import type { PlaceId } from "./data";

export type Rect = { minX: number; maxX: number; minZ: number; maxZ: number };

export type HolyPlace = {
  id: string;
  name: string;
  cx: number;
  cz: number;
  facing: 1 | -1; // 1 = الباب جهة +z
  sahnW: number;
  sahnD: number;
  gate: number;
  size: number;
  shrineZ: number;
  dome: "karbala" | "najaf";
  text: string;
  flag: number;
  clock?: boolean;
};

// مباني مدينة الأحباب (المدخل/الباب المضيء جهة face)
export type Building = {
  id: string;
  kind: "shrine" | "library" | "school" | "house" | "garden";
  name: string;
  sub: string;
  x: number;
  z: number;
  w: number; // العرض (على امتداد الواجهة)
  d: number; // العمق
  face: "+z" | "+x" | "-x";
  color: string;
};

export type Layout = {
  bounds: Rect; // وين يقدر يمشي الطفل
  starArea: Rect;
  plaza: Rect;
  runner: { x: number; z: number; w: number; d: number };
  holy: HolyPlace[];
  palms: [number, number][];
  lamps: [number, number][];
  fountain?: { x: number; z: number; r: number };
  view: Rect; // حدود الخريطة
  notes: { text: string; x: number; z: number }[]; // أسماء الأماكن على الخريطة
  buildings?: Building[];
  trees?: [number, number, number][]; // x, z, حجم
  beds?: { x: number; z: number; w: number; d: number }[]; // أحواض ورد
  benches?: [number, number, number][]; // x, z, اتجاه
};

export const shrineCenter = (h: HolyPlace) => ({ x: h.cx, z: h.cz + h.shrineZ * h.facing });
export const gateOf = (h: HolyPlace) => ({ x: h.cx, z: h.cz + (h.facing * h.sahnD) / 2 });

const karbalaPalms: [number, number][] = [];
for (let z = -15; z <= 19; z += 8.5) karbalaPalms.push([-14, z], [14, z]);

export const LAYOUTS: Record<PlaceId, Layout> = {
  hub: {
    bounds: { minX: -15, maxX: 15, minZ: -17, maxZ: 22 },
    starArea: { minX: -10, maxX: 10, minZ: -11, maxZ: 18 },
    plaza: { minX: -15, maxX: 15, minZ: -17, maxZ: 22 },
    runner: { x: 0, z: 0, w: 0, d: 0 },
    holy: [],
    palms: [],
    lamps: [[-4.6, 4], [4.6, 4], [-4.6, 13], [4.6, 13], [-8, -10], [8, -10]],
    fountain: { x: 0, z: 0, r: 2.6 },
    view: { minX: -27, maxX: 27, minZ: -34, maxZ: 26 },
    notes: [],
    buildings: [
      { id: "hub-salam", kind: "shrine", name: "ساحة أهل البيت", sub: "تعرّف على أهل البيت عليهم السلام", x: 0, z: -25, w: 13, d: 13, face: "+z", color: "#1f8a4c" },
      { id: "hub-library", kind: "library", name: "مكتبة المعرفة", sub: "اكتشف العلوم الدينية", x: -18, z: -4, w: 11, d: 7, face: "+x", color: "#2f6fc0" },
      { id: "hub-school", kind: "school", name: "مدرسة الأخلاق", sub: "تعلّم السلوك الحسن", x: 17, z: -8, w: 11, d: 7, face: "-x", color: "#7b4bd6" },
      { id: "hub-house", kind: "house", name: "بيت العائلة", sub: "تعرّف على آداب الأسرة", x: 18.5, z: 3, w: 8, d: 6, face: "-x", color: "#d9643a" },
      { id: "hub-garden", kind: "garden", name: "حديقة التحديات", sub: "حلّ الألغاز والاختبارات", x: 17.5, z: 12, w: 9, d: 9, face: "-x", color: "#f2a516" },
    ],
    trees: [
      [-9, 17, 1.3], [-13, 12, 1.1], [-21, 9, 1.3], [-23, -14, 1.2], [-12, -15, 1], [12, -16, 1], [23, -18, 1.2],
      [9, 20, 1.1], [-4, 24, 1], [16, 21, 1.2], [24, 7, 1], [-25, 2, 1.1], [-19, 18, 1.2], [26, -6, 1],
    ],
    beds: [
      { x: -6.5, z: 8.5, w: 3, d: 6 }, { x: 6.5, z: 8.5, w: 3, d: 6 },
      { x: -9.5, z: -8, w: 3.2, d: 3.2 }, { x: 9.5, z: -12.5, w: 3, d: 3 },
      { x: -11, z: 4.5, w: 2.4, d: 3 }, { x: 11, z: 7, w: 2.2, d: 2.6 },
    ],
    benches: [[-7, 2, Math.PI / 2], [7, 2.5, -Math.PI / 2], [-6.8, 14.5, Math.PI / 2], [7.5, -3.5, -Math.PI / 2]],
  },
  karbala: {
    bounds: { minX: -15.5, maxX: 15.5, minZ: -46, maxZ: 44.5 },
    starArea: { minX: -13, maxX: 13, minZ: -19, maxZ: 21 },
    plaza: { minX: -16, maxX: 16, minZ: -21, maxZ: 23 },
    runner: { x: 0, z: 1, w: 3.4, d: 44 },
    holy: [
      { id: "hussain", name: "حرم الإمام الحسين", cx: 0, cz: -34, facing: 1, sahnW: 30, sahnD: 26, gate: 7, size: 14, shrineZ: -2.5, dome: "karbala", text: "يا حسين", flag: 0xc0122c },
      { id: "abbas", name: "حرم أبي الفضل العباس", cx: 0, cz: 34, facing: -1, sahnW: 26, sahnD: 22, gate: 7, size: 12, shrineZ: -2.5, dome: "karbala", text: "يا أبا الفضل العباس", flag: 0x1f8a4c },
    ],
    palms: karbalaPalms,
    // الفوانيس على الأطراف، مو بنص الممشى، حتى ما تسد المنظر
    lamps: [
      [-11, -17], [11, -17], [-11, 3], [11, 3], [-11, 19], [11, 19],
    ],
    view: { minX: -26, maxX: 26, minZ: -50, maxZ: 48 },
    notes: [{ text: "بين الحرمين", x: 0, z: -11 }],
  },
  najaf: {
    bounds: { minX: -17.5, maxX: 17.5, minZ: -34, maxZ: 27 },
    starArea: { minX: -15, maxX: 15, minZ: -3, maxZ: 25 },
    plaza: { minX: -18, maxX: 18, minZ: -5, maxZ: 28 },
    runner: { x: 0, z: 1.5, w: 3.4, d: 13 },
    holy: [
      { id: "ali", name: "حرم أمير المؤمنين", cx: 0, cz: -20, facing: 1, sahnW: 36, sahnD: 30, gate: 8, size: 15, shrineZ: -3, dome: "najaf", text: "يا علي", flag: 0x1f8a4c, clock: true },
    ],
    palms: [[-15.5, 2], [15.5, 2], [-15.5, 13], [15.5, 13], [-15.5, 24], [15.5, 24]],
    lamps: [[-4.2, -1], [4.2, -1], [-4.6, 21], [4.6, 21]],
    fountain: { x: 0, z: 11, r: 2.5 },
    view: { minX: -27, maxX: 27, minZ: -39, maxZ: 33 },
    notes: [],
  },
};

// بيوت المدينة حوالين الساحة (ثابتة دايماً بنفس المكان)
export function citySpots(bounds: Rect, pad: number) {
  const spots: { x: number; z: number; w: number; d: number }[] = [];
  let k = 0;
  const rnd = () => ((Math.sin(++k * 12.9898) * 43758.5453) % 1 + 1) % 1;
  for (let z = bounds.minZ - 14; z <= bounds.maxZ + 30; z += 6.5)
    for (const side of [-1, 1])
      for (let row = 0; row < 3; row++)
        spots.push({ x: side * (bounds.maxX + pad + row * 7 + rnd() * 1.5), z: z + rnd() * 2, w: 4.5 + rnd() * 2, d: 4.5 + rnd() * 1.5 });
  for (let x = bounds.minX - 6; x <= bounds.maxX + 6; x += 7)
    for (const zEdge of [bounds.minZ - pad, bounds.maxZ + pad + 22])
      for (let row = 0; row < 2; row++) spots.push({ x: x + rnd() * 2, z: zEdge + Math.sign(zEdge) * row * 7, w: 5 + rnd() * 1.5, d: 5 });
  return spots;
}
