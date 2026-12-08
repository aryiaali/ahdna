// مجسّمات الحرمين: قبة ذهبية (بصلية)، طبلة كاشي أزرق مكتوب عليها، إيوان ذهبي، منائر،
// صحن بأروقة وأقواس، باب الصحن (وبرج الساعة بالنجف)، حمام طاير، وبيوت المدينة القديمة

import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/* ───── خامات ───── */

let goldMat: THREE.MeshStandardMaterial | null = null;
export const shinyGold = () =>
  (goldMat ??= new THREE.MeshStandardMaterial({ color: 0xffc23a, metalness: 1, roughness: 0.22, emissive: 0x3a2400, emissiveIntensity: 0.25 }));

// ضوء محيط ناعم يخلي الذهب يلمع
export function addEnvironment(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.6;
  pmrem.dispose();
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

function pointedArch(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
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

export function marbleTexture(tint = "#efe3cc") {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = tint;
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "rgba(160,130,90,.35)";
    g.lineWidth = 3;
    g.strokeRect(0, 0, 256, 256);
    g.strokeStyle = "rgba(180,150,100,.25)";
    g.beginPath();
    g.moveTo(128, 20);
    g.lineTo(236, 128);
    g.lineTo(128, 236);
    g.lineTo(20, 128);
    g.closePath();
    g.stroke();
    g.fillStyle = "rgba(201,160,60,.35)";
    g.beginPath();
    g.arc(128, 128, 14, 0, Math.PI * 2);
    g.fill();
  });
}

function clockTexture() {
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

function finial(h: number) {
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

export function minaret(height: number) {
  const g = new THREE.Group();
  const tile = new THREE.MeshStandardMaterial({ map: inscriptionTexture("الله أكبر"), roughness: 0.5 });
  (tile.map as THREE.Texture).repeat.set(1, 3);
  const stone = new THREE.MeshStandardMaterial({ color: 0xecd8ad, roughness: 0.8 });
  const r = height * 0.045;

  const base = new THREE.Mesh(new THREE.BoxGeometry(r * 2.8, height * 0.14, r * 2.8), stone);
  base.position.y = height * 0.07;
  g.add(base);
  const lower = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.15, height * 0.4, 20), tile);
  lower.position.y = height * 0.14 + height * 0.2;
  g.add(lower);
  const upper = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r, height * 0.26, 20), shinyGold());
  upper.position.y = height * 0.54 + height * 0.13;
  g.add(upper);
  for (const y of [0.54, 0.8]) {
    const balcony = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.6, r * 1.1, height * 0.03, 20), shinyGold());
    balcony.position.y = height * y;
    g.add(balcony);
    const rail = new THREE.Mesh(new THREE.TorusGeometry(r * 1.55, r * 0.07, 6, 24), shinyGold());
    rail.rotation.x = Math.PI / 2;
    rail.position.y = height * y + height * 0.03;
    g.add(rail);
  }
  const top = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r * 0.75, height * 0.08, 16), shinyGold());
  top.position.y = height * 0.84;
  g.add(top);
  const cap = onionDome(r * 0.75, "karbala");
  cap.position.y = height * 0.88;
  g.add(cap);
  const f = finial(height * 0.08);
  f.position.y = height * 0.88 + r * 1.55;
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

// الحرم: بناية مربعة، إيوان ذهبي قدّام (+z)، طبلة كاشي، قبة ذهبية، ومنارتين
export function shrineBuilding(spec: ShrineSpec) {
  const g = new THREE.Group();
  const w = spec.size;
  const h = w * 0.55;
  const wallTex = arcadeTexture();
  wallTex.repeat.set(Math.round(w / 3), 1.4);
  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, w),
    new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.7 }),
  );
  walls.position.y = h / 2;
  walls.castShadow = walls.receiveShadow = true;
  g.add(walls);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.35, w + 0.3), shinyGold());
  trim.position.y = h;
  g.add(trim);

  const drumR = w * 0.34;
  const drumH = w * 0.26;
  const drumTex = inscriptionTexture(spec.text);
  drumTex.repeat.set(2, 1);
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(drumR, drumR, drumH, 48, 1),
    new THREE.MeshStandardMaterial({ map: drumTex, roughness: 0.45 }),
  );
  drum.position.y = h + drumH / 2;
  drum.castShadow = true;
  g.add(drum);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(drumR + 0.15, drumR + 0.15, 0.25, 48), shinyGold());
  ring.position.y = h + drumH;
  g.add(ring);

  const dome = onionDome(drumR * 1.02, spec.dome);
  dome.position.y = h + drumH + 0.1;
  g.add(dome);
  const domeTop = h + drumH + drumR * 2.15;
  const f = finial(w * 0.16);
  f.position.y = domeTop - 0.2;
  g.add(f);

  // راية فوق القبة
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, w * 0.2, 6), shinyGold());
  pole.position.y = domeTop + w * 0.16 + w * 0.1 - 0.2;
  g.add(pole);
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.13, w * 0.08, 10, 2),
    new THREE.MeshStandardMaterial({ color: spec.flag, side: THREE.DoubleSide, roughness: 0.8, emissive: spec.flag, emissiveIntensity: 0.25 }),
  );
  flag.position.set(w * 0.065, domeTop + w * 0.16 + w * 0.15, 0);
  flag.name = "flag";
  flag.userData.halfW = w * 0.065;
  g.add(flag);

  // الإيوان الذهبي
  const iw = w * 0.55;
  const ih = h * 1.3;
  const iwan = archFrame(iw, ih, iw * 0.62, ih * 0.78, 1, shinyGold());
  iwan.position.set(0, 0, w / 2 + 0.5);
  g.add(iwan);
  const recess = new THREE.Mesh(
    new THREE.PlaneGeometry(iw * 0.62, ih * 0.78),
    new THREE.MeshStandardMaterial({ map: (() => { const t = arcadeTexture(); t.repeat.set(1, 1); return t; })(), roughness: 0.6 }),
  );
  recess.position.set(0, ih * 0.39, w / 2 + 0.02);
  g.add(recess);
  const door = new THREE.Mesh(new THREE.BoxGeometry(iw * 0.3, ih * 0.38, 0.2), shinyGold());
  door.position.set(0, ih * 0.19, w / 2 + 0.1);
  g.add(door);

  for (const x of [-1, 1]) {
    const m = minaret(h * 2.6);
    m.position.set(x * (iw / 2 + w * 0.08), 0, w / 2 + 0.4);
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
  const tex = arcadeTexture();
  const boxes: Box[] = [];
  const wall = (cx: number, cz: number, lx: number, lz: number) => {
    const len = Math.max(lx, lz);
    const t = tex.clone();
    t.repeat.set(Math.max(1, Math.round(len / 3.2)), 1);
    t.needsUpdate = true;
    const mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(lx, H, lz), mat);
    m.position.set(cx, H / 2, cz);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(lx + 0.2, 0.3, lz + 0.2), shinyGold());
    cap.position.set(cx, H + 0.15, cz);
    g.add(cap);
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
  const mt = marbleTexture();
  mt.repeat.set(width / 3, depth / 3);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), new THREE.MeshStandardMaterial({ map: mt, roughness: 0.3 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.03;
  floor.receiveShadow = true;
  g.add(floor);

  // باب الصحن
  const gw = gate + 3;
  const gh = 10;
  const frameMat = new THREE.MeshStandardMaterial({ map: (() => { const t = arcadeTexture(); t.repeat.set(2, 2); return t; })(), roughness: 0.6 });
  const frame = archFrame(gw, gh, gate, gh * 0.8, T + 0.6, frameMat);
  frame.position.set(0, 0, hd);
  g.add(frame);
  const goldArch = archFrame(gate + 0.6, gh * 0.8 + 0.3, gate, gh * 0.8, T + 0.8, shinyGold());
  goldArch.position.set(0, 0, hd);
  g.add(goldArch);
  const gateCap = new THREE.Mesh(new THREE.BoxGeometry(gw + 0.3, 0.4, T + 0.9), shinyGold());
  gateCap.position.set(0, gh + 0.2, hd);
  g.add(gateCap);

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
  const winTex = canvasTex(128, 128, (g) => {
    g.fillStyle = "#e9d6b0";
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = "#6b4f2a";
    for (const [x, y] of [[20, 24], [76, 24], [20, 78], [76, 78]]) g.fillRect(x, y, 30, 34);
    g.fillStyle = "#3e8fb0";
    for (const [x, y] of [[24, 28], [80, 28], [24, 82], [80, 82]]) g.fillRect(x, y, 22, 26);
  });
  const mat = new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.85 });
  const mesh = new THREE.InstancedMesh(geo, mat, spots.length);
  const colors = [0xffffff, 0xf3e4c8, 0xfff4e0, 0xf0dcc0, 0xe8e0d0];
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
