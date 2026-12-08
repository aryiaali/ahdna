// مجسّمات الحرمين: قبة ذهبية (بصلية)، طبلة كاشي أزرق مكتوب عليها، إيوان ذهبي، منائر،
// صحن بأروقة وأقواس، باب الصحن (وبرج الساعة بالنجف)، حمام طاير، وبيوت المدينة القديمة

import * as THREE from "three";
import { brick, goldRelief, hammeredGold, kashi, marble, pbrMaterial, wood } from "./pbr";

/* ───── خامات ───── */

let goldMat: THREE.MeshStandardMaterial | null = null;
export const shinyGold = () => {
  if (!goldMat) {
    const g = hammeredGold();
    for (const t of [g.normalMap, g.roughnessMap]) t.repeat.set(4, 4);
    goldMat = new THREE.MeshStandardMaterial({
      color: 0xdea236,
      metalness: 1,
      roughness: 0.85,
      roughnessMap: g.roughnessMap,
      normalMap: g.normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      emissive: 0x2a1800,
      emissiveIntensity: 0.12,
    });
  }
  return goldMat;
};

// ذهب منقوش للسطوح المستوية (الإيوان، الأبواب، حواف الأقواس): الذهب الأملس يطلع باهت على السطح المستوي
let reliefMat: THREE.MeshStandardMaterial | null = null;
export const reliefGold = () =>
  (reliefMat ??= pbrMaterial(goldRelief(), [0.3, 0.3], { color: 0xd9992a, metalness: 1, roughness: 1.6, envMap: shinyGold().envMap, envMapIntensity: 0.32 }));

/* ───── جدار أروقة حقيقي: أقواس بارزة من كاشي، حافة ذهب، وأبواب خشب غاطسة ───── */

const kashiMat = (deep: boolean, rep = 0.5) => pbrMaterial(kashi(deep), [rep, rep], { roughness: 1 });

// الجدار ممدود على محور x، وجهه الأمامي +z. faces: أي وجه عليه أقواس
export function arcadeWall(len: number, H: number, T: number, o: { storeys?: number; faces?: (1 | -1)[]; core?: boolean; parapet?: boolean } = {}) {
  const storeys = o.storeys ?? 2;
  const faces = o.faces ?? [1, -1];
  const g = new THREE.Group();
  const sH = H / storeys;
  const count = Math.max(1, Math.round(len / 3.2));
  const bw = len / count;
  const holeW = bw * 0.6;
  const holeH = sH * 0.78;
  const fd = 0.28;

  if (o.core !== false) {
    const deep = kashiMat(true, 0.5);
    (deep.map as THREE.Texture).repeat.set(len / 2, H / 2);
    (deep.normalMap as THREE.Texture).repeat.set(len / 2, H / 2);
    (deep.roughnessMap as THREE.Texture).repeat.set(len / 2, H / 2);
    const br = pbrMaterial(brick(), [len / 4, H / 4]);
    const core = new THREE.Mesh(new THREE.BoxGeometry(len, H, T), [br, br, br, br, deep, deep]);
    core.position.y = H / 2;
    core.castShadow = core.receiveShadow = true;
    g.add(core);
  }

  const frameGeo = archFrame(bw, sH, holeW, holeH, fd, new THREE.MeshBasicMaterial()).geometry;
  const trimGeo = archFrame(holeW + 0.22, holeH + 0.14, holeW, holeH, fd + 0.06, new THREE.MeshBasicMaterial()).geometry;
  const doorGeo = new THREE.BoxGeometry(holeW * 0.62, holeH * 0.62, 0.12);
  doorGeo.translate(0, holeH * 0.31, 0);
  const n = count * storeys * faces.length;
  const frames = new THREE.InstancedMesh(frameGeo, kashiMat(false, 0.5), n);
  const trims = new THREE.InstancedMesh(trimGeo, reliefGold(), n);
  const doors = new THREE.InstancedMesh(doorGeo, pbrMaterial(wood(), [1, 1], { roughness: 1 }), count * faces.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  let k = 0;
  let d = 0;
  for (const f of faces) {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), f === 1 ? 0 : Math.PI);
    for (let st = 0; st < storeys; st++)
      for (let i = 0; i < count; i++) {
        const x = -len / 2 + bw * (i + 0.5);
        const z = f * (T / 2 + fd / 2);
        m.compose(new THREE.Vector3(x, st * sH, z), q, one);
        frames.setMatrixAt(k, m);
        trims.setMatrixAt(k, m);
        k++;
        if (st === 0) {
          m.compose(new THREE.Vector3(x, 0, f * (T / 2 + 0.06)), q, one);
          doors.setMatrixAt(d++, m);
        }
      }
    // حزام ذهبي بين الطوابق وتحت السطح
    for (let st = 1; st <= storeys; st++) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(len, 0.16, 0.12), shinyGold());
      band.position.set(0, st * sH - 0.08, f * (T / 2 + fd + 0.06));
      g.add(band);
    }
  }
  for (const im of [frames, trims, doors]) {
    im.castShadow = im.receiveShadow = true;
    g.add(im);
  }
  if (o.parapet !== false) {
    const capMat = pbrMaterial(brick("#efe3c8"), [len / 4, 0.2]);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.3, 0.4, T + fd * 2 + 0.2), capMat);
    cap.position.y = H + 0.2;
    cap.castShadow = true;
    g.add(cap);
    // شرفات صغيرة فوق
    const mGeo = new THREE.BoxGeometry(0.45, 0.5, T * 0.6);
    const mc = Math.floor(len / 1.1);
    const merl = new THREE.InstancedMesh(mGeo, capMat, mc);
    for (let i = 0; i < mc; i++) {
      m.makeTranslation(-len / 2 + (len / mc) * (i + 0.5), H + 0.65, 0);
      merl.setMatrixAt(i, m);
    }
    merl.castShadow = true;
    g.add(merl);
  }
  return g;
}

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  // الخط العربي (أميري) يمكن يتأخر تحميله: نعيد الرسم بعد ما يجهز
  document.fonts?.ready.then(() => {
    draw(g);
    t.needsUpdate = true;
  });
  return t;
}

function amiri() {
  const v = getComputedStyle(document.documentElement).getPropertyValue("--font-amiri").trim();
  return v || "serif";
}

export function pointedArch(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const s = y + h - w * 0.75; // مستوى بداية القوس
  g.beginPath();
  g.moveTo(x, y + h);
  g.lineTo(x, s);
  g.quadraticCurveTo(x, y + w * 0.05, x + w / 2, y);
  g.quadraticCurveTo(x + w, y + w * 0.05, x + w, s);
  g.lineTo(x + w, y + h);
  g.closePath();
}

function tilePattern(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  g.save();
  g.fillStyle = "#1f5fae";
  g.fillRect(x, y, w, h);
  for (let i = x + 8; i < x + w; i += 22)
    for (let j = y + 8; j < y + h; j += 22) {
      g.fillStyle = (i + j) % 44 < 22 ? "#f4f1e6" : "#4fc3d9";
      g.beginPath();
      g.arc(i, j, 3, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#e6b93a";
      g.fillRect(i + 9, j + 9, 3, 3);
    }
  g.restore();
}

// كاشي أزرق بحزام ذهبي ومكتوب عليه (للطبلة تحت القبة)
export function inscriptionTexture(text: string) {
  return canvasTex(1024, 256, (g) => {
    tilePattern(g, 0, 0, 1024, 256);
    g.fillStyle = "#e9b832";
    g.fillRect(0, 0, 1024, 18);
    g.fillRect(0, 238, 1024, 18);
    g.fillStyle = "#0f3d78";
    g.fillRect(0, 62, 1024, 132);
    g.strokeStyle = "#e9b832";
    g.lineWidth = 5;
    g.strokeRect(-5, 62, 1034, 132);
    g.fillStyle = "#ffffff";
    g.font = `bold 92px ${amiri()}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.direction = "rtl";
    g.fillText(text, 256, 132);
    g.fillText(text, 768, 132);
  });
}

// جدار الأروقة: طابقين أقواس كاشي بإطار حجري
export function arcadeTexture() {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = "#ecd8ad";
    g.fillRect(0, 0, 256, 256);
    for (const [y, h] of [[18, 104], [138, 112]] as const) {
      pointedArch(g, 28, y, 200, h);
      g.save();
      g.clip();
      tilePattern(g, 28, y, 200, h);
      g.fillStyle = "#123a6b";
      pointedArch(g, 62, y + 26, 132, h - 26);
      g.fill();
      g.restore();
      g.strokeStyle = "#d8a734";
      g.lineWidth = 5;
      pointedArch(g, 28, y, 200, h);
      g.stroke();
    }
    g.fillStyle = "#d8a734";
    g.fillRect(0, 0, 256, 8);
  });
}

// رخام الأرضية: بلاطات بدرجات قريبة، فواصل رفيعة، ونجمة ثمانية صغيرة كل كم بلاطة
export function marbleTexture(tint = "#ece0c8") {
  return canvasTex(512, 512, (g) => {
    const base = new THREE.Color(tint);
    const n = 4;
    const t = 512 / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const c = base.clone().offsetHSL(0, 0, (((i * 7 + j * 13) % 5) - 2) * 0.012);
        g.fillStyle = `#${c.getHexString()}`;
        g.fillRect(i * t, j * t, t, t);
        // عروق خفيفة
        g.strokeStyle = "rgba(150,120,80,.08)";
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(i * t + ((i * 31) % t), j * t);
        g.bezierCurveTo(i * t + t * 0.3, j * t + t * 0.4, i * t + t * 0.7, j * t + t * 0.5, i * t + t, j * t + ((j * 17) % t));
        g.stroke();
      }
    g.strokeStyle = "rgba(120,95,60,.32)";
    g.lineWidth = 2;
    for (let k = 0; k <= n; k++) {
      g.beginPath();
      g.moveTo(k * t, 0);
      g.lineTo(k * t, 512);
      g.moveTo(0, k * t);
      g.lineTo(512, k * t);
      g.stroke();
    }
    // نجمة ثمانية بالتقاطع
    const star8 = (cx: number, cy: number, r: number) => {
      g.beginPath();
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        const rr = k % 2 ? r * 0.55 : r;
        g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      }
      g.closePath();
    };
    g.fillStyle = "rgba(176,132,60,.55)";
    star8(256, 256, 26);
    g.fill();
    g.fillStyle = "rgba(40,90,150,.45)";
    star8(256, 256, 12);
    g.fill();
    g.fillStyle = "rgba(176,132,60,.35)";
    for (const [x, y] of [[0, 0], [512, 0], [0, 512], [512, 512]]) {
      star8(x, y, 18);
      g.fill();
    }
  });
}

// طبلة القبة: حزام كتابة فوق، وتحته شبابيك مقوّسة على كاشي
export function drumTexture(text: string) {
  return canvasTex(1024, 512, (g) => {
    tilePattern(g, 0, 0, 1024, 512);
    g.fillStyle = "#0f3d78";
    g.fillRect(0, 22, 1024, 150);
    g.fillStyle = "#e9b832";
    g.fillRect(0, 0, 1024, 22);
    g.fillRect(0, 172, 1024, 10);
    g.fillRect(0, 494, 1024, 18);
    g.fillStyle = "#ffffff";
    g.font = `bold 104px ${amiri()}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.direction = "rtl";
    g.fillText(text, 256, 100);
    g.fillText(text, 768, 100);
    for (let i = 0; i < 6; i++) {
      const x = 22 + i * (1024 / 6);
      g.fillStyle = "#e9b832";
      pointedArch(g, x, 214, 128, 262);
      g.fill();
      g.fillStyle = "#16243a";
      pointedArch(g, x + 12, 228, 104, 246);
      g.fill();
      g.strokeStyle = "rgba(233,184,50,.6)";
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(x + 64, 270);
      g.lineTo(x + 64, 474);
      g.moveTo(x + 14, 360);
      g.lineTo(x + 114, 360);
      g.stroke();
    }
  });
}

export function clockTexture() {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = "#1f5fae";
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#e9b832";
    g.beginPath();
    g.arc(128, 128, 110, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#fffaf0";
    g.beginPath();
    g.arc(128, 128, 96, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#3b2a12";
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.beginPath();
      g.arc(128 + Math.sin(a) * 80, 128 - Math.cos(a) * 80, i % 3 ? 4 : 7, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = "#3b2a12";
    g.lineCap = "round";
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(128, 128);
    g.lineTo(128, 72);
    g.stroke();
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(128, 128);
    g.lineTo(178, 128);
    g.stroke();
  });
}

/* ───── قطع ───── */

const DOME_KARBALA = [
  [1, 0], [1.08, 0.2], [1.12, 0.45], [1.08, 0.75], [0.95, 1.0], [0.75, 1.27], [0.5, 1.52], [0.27, 1.78], [0.09, 2.02], [0, 2.15],
];
const DOME_NAJAF = [
  [1, 0], [1.16, 0.3], [1.22, 0.62], [1.16, 0.98], [0.97, 1.3], [0.68, 1.6], [0.38, 1.86], [0.12, 2.06], [0, 2.18],
];

export function onionDome(radius: number, kind: "karbala" | "najaf") {
  const pts = (kind === "najaf" ? DOME_NAJAF : DOME_KARBALA).map(([x, y]) => new THREE.Vector2(x * radius, y * radius));
  const smooth = new THREE.SplineCurve(pts).getPoints(48);
  smooth[smooth.length - 1].x = 0;
  const dome = new THREE.Mesh(new THREE.LatheGeometry(smooth, 48), shinyGold());
  dome.castShadow = true;
  return dome;
}

export function finial(h: number) {
  const g = new THREE.Group();
  const spike = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * h, 0.1 * h, h, 10), shinyGold());
  spike.position.y = h / 2;
  g.add(spike);
  for (const [y, r] of [[0.3, 0.16], [0.55, 0.12], [0.75, 0.08]] as const) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(r * h, 14, 10), shinyGold());
    b.position.y = y * h;
    g.add(b);
  }
  return g;
}

// منارة مثل منائر الحرم: قاعدة مربعة كاشي، ساق ذهب بحزام كاشي مكتوب، شرفة مقرنصة، ساق أنحف، وقبة صغيرة
export function minaret(height: number) {
  const g = new THREE.Group();
  const H = height;
  const r = H * 0.032;
  const tile = new THREE.MeshStandardMaterial({ map: inscriptionTexture("الله أكبر"), roughness: 0.35 });
  (tile.map as THREE.Texture).repeat.set(2, 1);
  const gold = shinyGold();
  const relief = reliefGold();

  // القاعدة
  const baseH = H * 0.2;
  const base = new THREE.Mesh(new THREE.BoxGeometry(r * 3.2, baseH, r * 3.2), kashiMat(true, 0.5));
  for (const t of [(base.material as THREE.MeshStandardMaterial).map, (base.material as THREE.MeshStandardMaterial).normalMap]) t!.repeat.set(1.2, 2);
  base.position.y = baseH / 2;
  g.add(base);
  const baseCap = new THREE.Mesh(new THREE.BoxGeometry(r * 3.5, H * 0.012, r * 3.5), gold);
  baseCap.position.y = baseH;
  g.add(baseCap);
  // تحوّل من مربع لمثمّن
  const oct = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.35, r * 1.55, H * 0.05, 8), relief);
  oct.position.y = baseH + H * 0.025;
  g.add(oct);

  // الساق الذهبي
  const shaft1 = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.25, H * 0.38, 24), gold);
  shaft1.position.y = baseH + H * 0.05 + H * 0.19;
  g.add(shaft1);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.1, r * 1.12, H * 0.06, 24), tile);
  band.position.y = baseH + H * 0.33;
  g.add(band);
  for (const y of [baseH + H * 0.3, baseH + H * 0.36]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.13, r * 0.06, 6, 24), gold);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    g.add(ring);
  }

  // الشرفة: حلقات تتوسع (مقرنص) وفوقها درابزين
  const bY = baseH + H * 0.43;
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r * (1.25 + i * 0.22), r * (1.05 + i * 0.22), H * 0.018, 24), relief);
    m.position.y = bY + i * H * 0.018;
    g.add(m);
  }
  const deck = bY + H * 0.075;
  const deckM = new THREE.Mesh(new THREE.CylinderGeometry(r * 2.05, r * 2.0, H * 0.012, 24), gold);
  deckM.position.y = deck;
  g.add(deckM);
  const railMat = relief.clone();
  railMat.side = THREE.DoubleSide;
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(r * 2.0, r * 2.0, H * 0.03, 24, 1, true), railMat);
  rail.position.y = deck + H * 0.02;
  g.add(rail);

  // الساق الثاني والقبة
  const shaft2 = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r * 0.9, H * 0.16, 20), gold);
  shaft2.position.y = deck + H * 0.08;
  g.add(shaft2);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 0.85, H * 0.02, 20), relief);
  top.position.y = deck + H * 0.17;
  g.add(top);
  const cap = onionDome(r * 0.95, "karbala");
  cap.position.y = deck + H * 0.18;
  g.add(cap);
  const f = finial(H * 0.07);
  f.position.y = deck + H * 0.18 + r * 2;
  g.add(f);
  g.traverse((o) => (o.castShadow = true));
  return g;
}

// إطار ذهبي بفتحة قوس مدبّب (الإيوان، والأبواب)
export function archFrame(w: number, h: number, holeW: number, holeH: number, depth: number, mat: THREE.Material) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(w / 2, h);
  shape.lineTo(-w / 2, h);
  shape.closePath();
  const hole = new THREE.Path();
  const s = holeH - holeW * 0.75;
  hole.moveTo(-holeW / 2, 0);
  hole.lineTo(-holeW / 2, s);
  hole.quadraticCurveTo(-holeW / 2, holeH - holeW * 0.05, 0, holeH);
  hole.quadraticCurveTo(holeW / 2, holeH - holeW * 0.05, holeW / 2, s);
  hole.lineTo(holeW / 2, 0);
  hole.closePath();
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 16 });
  geo.translate(0, 0, -depth / 2);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  return m;
}

export type ShrineSpec = {
  size: number; // عرض البناية
  dome: "karbala" | "najaf";
  text: string; // المكتوب على الطبلة
  flag: number;
};

// شبابيك الطبلة: قوس غامق بإطار، على ذهب
function drumWindowTexture() {
  return canvasTex(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    g.fillStyle = "#b9862a";
    pointedArch(g, 48, 20, 160, 230);
    g.fill();
    g.fillStyle = "#1b2433";
    pointedArch(g, 64, 38, 128, 212);
    g.fill();
    g.strokeStyle = "rgba(230,190,90,.8)";
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(128, 80);
    g.lineTo(128, 250);
    for (let y = 110; y < 250; y += 40) {
      g.moveTo(64, y);
      g.lineTo(192, y);
    }
    g.stroke();
  });
}

// الحرم مثل الحقيقة: بناية بأروقة كاشي، إيوان ذهبي عالي بالواجهة تطلع حوافه فوق السطح،
// منارتين ذهب على جنبي الإيوان أطول من القبة، طبلة ذهب بشبابيك وحزام كتابة، وقبة ذهبية
export function shrineBuilding(spec: ShrineSpec) {
  const g = new THREE.Group();
  const w = spec.size;
  const h = w * 0.5;

  // جسم الحرم: كاشي غامق، وعلى كل جهة أقواس بارزة
  const deep = kashiMat(true, 0.5);
  for (const t of [deep.map, deep.normalMap, deep.roughnessMap]) t!.repeat.set(w / 2, h / 2);
  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), deep);
  walls.position.y = h / 2;
  walls.castShadow = walls.receiveShadow = true;
  g.add(walls);
  for (let i = 0; i < 4; i++) {
    const face = arcadeWall(w, h, w, { storeys: 2, faces: [1], core: false, parapet: false });
    face.rotation.y = (i * Math.PI) / 2;
    g.add(face);
  }
  const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.45, w + 0.5), reliefGold());
  trim.position.y = h + 0.2;
  g.add(trim);
  // سطح مثمّن تحت الطبلة
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.42, w * 0.44, w * 0.06, 8), kashiMat(false, 0.5));
  plinth.position.y = h + 0.4 + w * 0.03;
  plinth.rotation.y = Math.PI / 8;
  g.add(plinth);

  // الطبلة: ذهب منقوش بـ 12 شباك، وفوقها حزام كاشي مكتوب
  const R = w * 0.33;
  const dB = h + 0.4 + w * 0.06;
  const drumH = w * 0.3;
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(R, R, drumH, 48), reliefGold());
  drum.position.y = dB + drumH / 2;
  drum.castShadow = true;
  g.add(drum);
  const winMat = new THREE.MeshStandardMaterial({ map: drumWindowTexture(), transparent: true, alphaTest: 0.5, roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide });
  const winGeo = new THREE.PlaneGeometry(R * 0.36, drumH * 0.62);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const m = new THREE.Mesh(winGeo, winMat);
    m.position.set(Math.sin(a) * (R + 0.03), dB + drumH * 0.38, Math.cos(a) * (R + 0.03));
    m.rotation.y = a;
    g.add(m);
  }
  const bandH = drumH * 0.24;
  const bandTex = inscriptionTexture(spec.text);
  bandTex.repeat.set(3, 1);
  const bandM = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.06, R + 0.06, bandH, 48, 1, true), new THREE.MeshStandardMaterial({ map: bandTex, roughness: 0.3 }));
  bandM.position.y = dB + drumH - bandH / 2 - 0.05;
  g.add(bandM);
  for (const y of [dB, dB + drumH]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.18, R + 0.18, 0.28, 48), shinyGold());
    ring.position.y = y;
    g.add(ring);
  }

  // القبة
  const dome = onionDome(R * 1.03, spec.dome);
  dome.position.y = dB + drumH + 0.12;
  g.add(dome);
  const domeTop = dB + drumH + 0.12 + R * 1.03 * (spec.dome === "najaf" ? 2.18 : 2.15);
  const f = finial(w * 0.2);
  f.position.y = domeTop - 0.25;
  g.add(f);

  // الراية فوق القبة
  const poleH = w * 0.22;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, poleH, 6), shinyGold());
  pole.position.y = domeTop + w * 0.2 + poleH / 2 - 0.3;
  g.add(pole);
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.15, w * 0.09, 10, 2),
    new THREE.MeshStandardMaterial({ color: spec.flag, side: THREE.DoubleSide, roughness: 0.8, emissive: spec.flag, emissiveIntensity: 0.25 }),
  );
  flag.position.set(w * 0.075, domeTop + w * 0.2 + poleH - w * 0.05 - 0.3, 0);
  flag.name = "flag";
  flag.userData.halfW = w * 0.075;
  g.add(flag);

  // الإيوان الذهبي: إطار عالي يطلع فوق السطح، بداخله قوس منقوش ونصف قبة وباب
  const iw = w * 0.56;
  const ih = h * 1.75;
  const iz = w / 2 + 0.7;
  const iwan = archFrame(iw, ih, iw * 0.58, ih * 0.7, 1.4, reliefGold());
  iwan.position.set(0, 0, iz);
  g.add(iwan);
  // حزام كتابة أزرق بأعلى الإيوان
  const it = inscriptionTexture("السلام عليك يا أبا عبد الله");
  it.repeat.set(1, 1);
  const iband = new THREE.Mesh(new THREE.BoxGeometry(iw * 0.86, ih * 0.1, 0.1), new THREE.MeshStandardMaterial({ map: it, roughness: 0.3 }));
  iband.position.set(0, ih * 0.86, iz + 0.72);
  g.add(iband);
  const icap = new THREE.Mesh(new THREE.BoxGeometry(iw + 0.3, 0.35, 1.7), shinyGold());
  icap.position.set(0, ih + 0.17, iz);
  g.add(icap);
  const relief = reliefGold().clone();
  for (const t of ["map", "normalMap", "roughnessMap"] as const) {
    relief[t] = relief[t]!.clone();
    relief[t]!.repeat.set(1.5, 2);
  }
  const recess = new THREE.Mesh(new THREE.BoxGeometry(iw * 0.58, ih * 0.7, 1.2), relief);
  recess.position.set(0, ih * 0.35, w / 2 + 0.2);
  g.add(recess);
  const conchMat = shinyGold().clone();
  conchMat.side = THREE.DoubleSide;
  const cr = iw * 0.29;
  const conch = new THREE.Mesh(new THREE.SphereGeometry(cr, 32, 12, Math.PI, Math.PI, 0, Math.PI / 2), conchMat);
  conch.scale.set(1, 1.2, 0.9);
  conch.position.set(0, ih * 0.7 - cr * 1.2, iz + 0.7);
  g.add(conch);
  const door = new THREE.Mesh(new THREE.BoxGeometry(iw * 0.3, ih * 0.32, 0.2), reliefGold());
  door.position.set(0, ih * 0.16, w / 2 + 0.85);
  g.add(door);

  // المنارتين على جنبي الإيوان (أطول من القبة)
  for (const x of [-1, 1]) {
    const m = minaret(domeTop * 1.45);
    m.position.set(x * (iw / 2 + w * 0.07), 0, iz);
    g.add(m);
  }
  return g;
}

/* ───── الصحن ───── */

export type Box = { x: number; z: number; hw: number; hd: number };

export function sahn(width: number, depth: number, gate: number, opts: { clock?: boolean } = {}) {
  const g = new THREE.Group();
  const H = 6;
  const T = 1.4;
  const boxes: Box[] = [];
  const wall = (cx: number, cz: number, lx: number, lz: number) => {
    const alongZ = lz > lx;
    const w = arcadeWall(alongZ ? lz : lx, H, T);
    w.position.set(cx, 0, cz);
    if (alongZ) w.rotation.y = Math.PI / 2;
    g.add(w);
    boxes.push({ x: cx, z: cz, hw: lx / 2, hd: lz / 2 });
  };
  const hw = width / 2;
  const hd = depth / 2;
  wall(0, -hd, width + T, T);
  wall(-hw, 0, T, depth);
  wall(hw, 0, T, depth);
  const side = (width - gate) / 2;
  wall(-(gate / 2 + side / 2), hd, side + T, T);
  wall(gate / 2 + side / 2, hd, side + T, T);

  // أرضية الصحن رخام
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), pbrMaterial(marble("#f1e9da"), [width / 5, depth / 5]));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.03;
  floor.receiveShadow = true;
  g.add(floor);

  // باب الصحن: إيوان كاشي عالي فوق الجدار، قوس ذهب، حزام كتابة، ومنارتين صغار (گلدسته) على الزوايا
  const gw = gate + 4;
  const gh = 10;
  const frameMat = kashiMat(false, 0.4);
  const frame = archFrame(gw, gh, gate, gh * 0.62, T + 1, frameMat);
  frame.position.set(0, 0, hd);
  g.add(frame);
  const goldArch = archFrame(gate + 0.7, gh * 0.62 + 0.35, gate, gh * 0.62, T + 1.2, reliefGold());
  goldArch.position.set(0, 0, hd);
  g.add(goldArch);
  const gt = inscriptionTexture(opts.clock ? "باب الساعة" : "باب القبلة");
  gt.repeat.set(1, 1);
  const gband = new THREE.Mesh(new THREE.BoxGeometry(gw * 0.82, 1.5, 0.12), new THREE.MeshStandardMaterial({ map: gt, roughness: 0.3 }));
  gband.position.set(0, gh * 0.82, hd + (T + 1) / 2 + 0.06);
  g.add(gband);
  const gateCap = new THREE.Mesh(new THREE.BoxGeometry(gw + 0.4, 0.45, T + 1.3), reliefGold());
  gateCap.position.set(0, gh + 0.22, hd);
  g.add(gateCap);
  if (!opts.clock)
    for (const x of [-1, 1]) {
      const m = minaret(7);
      m.position.set(x * (gw / 2 - 0.4), gh, hd);
      m.scale.setScalar(0.85);
      g.add(m);
    }

  if (opts.clock) {
    // برج الساعة فوق الباب
    const tower = new THREE.Group();
    const ct = clockTexture();
    const tmat = new THREE.MeshStandardMaterial({ map: ct, roughness: 0.5 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4), tmat);
    body.position.y = 2;
    body.castShadow = true;
    tower.add(body);
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.6, 4.6), new THREE.MeshStandardMaterial({ map: inscriptionTexture("يا علي"), roughness: 0.5 }));
    base.position.y = -0.4;
    tower.add(base);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.4, 4.5), shinyGold());
    roof.position.y = 4.2;
    tower.add(roof);
    const d = onionDome(1.6, "najaf");
    d.position.y = 4.4;
    tower.add(d);
    const f = finial(1.4);
    f.position.y = 7.6;
    tower.add(f);
    tower.position.set(0, gh + 1.2, hd);
    g.add(tower);
  }
  return { group: g, boxes };
}

/* ───── المدينة والحمام ───── */

export function cityBlocks(spots: { x: number; z: number; w: number; d: number }[]) {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  geo.translate(0, 0.5, 0);
  // بيوت بغدادية: طابوق فاتح، شبابيك مقوّسة، وشناشيل خشب
  const winTex = canvasTex(256, 256, (g) => {
    g.fillStyle = "#e7d3ad";
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "rgba(150,115,70,.18)";
    g.lineWidth = 2;
    for (let y = 8; y < 256; y += 16) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(256, y);
      g.stroke();
    }
    g.fillStyle = "#7a5230";
    g.fillRect(40, 30, 176, 92);
    g.fillStyle = "#a8713f";
    for (let x = 48; x < 210; x += 28) g.fillRect(x, 38, 20, 76);
    g.fillStyle = "#5c3b20";
    g.fillRect(36, 120, 184, 8);
    for (const x of [44, 148]) {
      g.fillStyle = "#c9b089";
      pointedArch(g, x, 150, 64, 92);
      g.fill();
      g.fillStyle = "#2f5f7e";
      pointedArch(g, x + 8, 158, 48, 84);
      g.fill();
    }
    g.fillStyle = "#d7c29a";
    g.fillRect(0, 0, 256, 6);
  });
  const mat = new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.85 });
  const mesh = new THREE.InstancedMesh(geo, mat, spots.length);
  const colors = [0xffffff, 0xf6ead4, 0xfff6e6, 0xf2e2c8, 0xeee6d8];
  const m = new THREE.Matrix4();
  spots.forEach((s, i) => {
    const h = 4 + ((i * 7) % 5) * 1.6;
    m.compose(new THREE.Vector3(s.x, 0, s.z), new THREE.Quaternion(), new THREE.Vector3(s.w, h, s.d));
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, new THREE.Color(colors[i % colors.length]));
  });
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export function pigeons(center: THREE.Vector3, count: number) {
  const birds: { g: THREE.Group; l: THREE.Mesh; r: THREE.Mesh; a: number; rad: number; h: number; sp: number }[] = [];
  const group = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
  const grey = new THREE.MeshStandardMaterial({ color: 0xc9ced8, roughness: 0.8 });
  for (let i = 0; i < count; i++) {
    const b = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), i % 3 ? white : grey);
    body.scale.set(1, 0.8, 1.8);
    b.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), white);
    head.position.set(0, 0.12, 0.42);
    b.add(head);
    const wingGeo = new THREE.BoxGeometry(0.7, 0.04, 0.35);
    wingGeo.translate(0.35, 0, 0);
    const l = new THREE.Mesh(wingGeo, white);
    const r = new THREE.Mesh(wingGeo, white);
    r.rotation.y = Math.PI;
    b.add(l, r);
    group.add(b);
    birds.push({ g: b, l, r, a: Math.random() * Math.PI * 2, rad: 9 + Math.random() * 8, h: 12 + Math.random() * 8, sp: 0.25 + Math.random() * 0.2 });
  }
  const update = (t: number, dt: number) => {
    for (const [i, b] of birds.entries()) {
      b.a += b.sp * dt;
      const x = center.x + Math.cos(b.a) * b.rad;
      const z = center.z + Math.sin(b.a) * b.rad;
      b.g.position.set(x, b.h + Math.sin(t * 0.8 + i) * 1.2, z);
      b.g.rotation.y = -b.a; // يطير على الدائرة
      const flap = Math.sin(t * 14 + i) * 0.7;
      b.l.rotation.z = flap;
      b.r.rotation.z = flap;
    }
  };
  return { group, update };
}
