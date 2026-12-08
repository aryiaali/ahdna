// العالم ثلاثي الأبعاد: كربلاء (حرم الحسين، بين الحرمين، حرم العباس) والنجف (حرم أمير المؤمنين وبرج الساعة)
// سما حقيقية بضوء العصر، ذهب يلمع، الطفل يمشي باللمس أو الأسهم أو من الخريطة،
// والمساعد (علي أو فاطمة) واقف بالعالم يمشي جنبه

import * as THREE from "three";
import { cutoutSprite, label, lantern, palm, star } from "./bits";
import { PLACES, STATIONS, type Gender, type PlaceId, type Station } from "./data";
import { LAYOUTS, citySpots, type HolyPlace, type Rect } from "./layout";
import { createStage } from "./look";
import { marble, pbrMaterial } from "./pbr";
import { cityBlocks, marbleTexture, pigeons, sahn, shinyGold, shrineBuilding, type Box } from "./shrines";

type Opts = {
  place: PlaceId;
  gender: Gender;
  helperCut: string;
  helperColor: string;
  name: string;
  onStation: (id: string) => void;
  onStar: () => void;
  onReady: () => void;
  done: string[];
};

type Circle = { x: number; z: number; r: number };
type Gate = { x: number; z: number; facing: 1 | -1; rect: Rect };

type Built = {
  boxes: Box[];
  circles: Circle[];
  bounds: Rect;
  starArea: Rect;
  domes: THREE.Vector3[];
  flags: THREE.Mesh[];
  gates: Gate[];
  lanterns: THREE.Object3D[];
  water: THREE.Mesh[];
};

const hex = (n: number) => `#${n.toString(16).padStart(6, "0")}`;

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/* ───── الطفل: شخصية واقعية بحجم طفل (نفس أسلوب الزوار)، ولد بدشداشة سودا وعصابة «يا حسين»، وبنت بعباية وحجاب ───── */

function headbandTexture() {
  return canvasTexture(512, 64, (c) => {
    c.fillStyle = "#0f6b3a";
    c.fillRect(0, 0, 512, 64);
    c.fillStyle = "#d9b44a";
    c.fillRect(0, 4, 512, 3);
    c.fillRect(0, 57, 512, 3);
    const amiri = getComputedStyle(document.documentElement).getPropertyValue("--font-amiri").trim() || "serif";
    c.font = `bold 40px ${amiri}`;
    c.fillStyle = "#fff6d8";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.direction = "rtl";
    c.fillText("يا حسين", 128, 34);
    c.fillText("يا حسين", 384, 34);
  });
}

function kidModel(gender: Gender) {
  const g = new THREE.Group();
  const girl = gender === "girl";
  const skin = new THREE.MeshStandardMaterial({ color: 0xd8a47f, roughness: 0.62 });
  const robe = new THREE.MeshStandardMaterial({ color: 0x141416, roughness: girl ? 0.72 : 0.88 });
  const shoe = new THREE.MeshStandardMaterial({ color: girl ? 0x1a1a1a : 0x3a2a1e, roughness: 0.5 });
  const trousers = new THREE.MeshStandardMaterial({ color: 0x1e1e22, roughness: 0.9 });

  // الرجلين (تبين من تحت الدشداشة وهي تمشي)
  const legs: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.075, 0.58, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.44, 4, 10), trousers);
    leg.position.y = -0.27;
    hip.add(leg);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.19), shoe);
    foot.position.set(0, -0.55, 0.04);
    hip.add(foot);
    g.add(hip);
    legs.push(hip);
  }

  // الجسم: دشداشة (أو عباية) بشكل طبيعي، أنحف من الجنب
  const prof = (girl
    ? [[0, 0.1], [0.24, 0.1], [0.22, 0.4], [0.18, 0.72], [0.165, 0.86], [0.18, 0.96], [0.155, 1.02], [0.06, 1.07]]
    : [[0, 0.16], [0.2, 0.16], [0.18, 0.45], [0.155, 0.7], [0.16, 0.86], [0.175, 0.96], [0.15, 1.02], [0.055, 1.07]]
  ).map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(20), 28), robe);
  body.scale.z = 0.74;
  g.add(body);
  if (!girl) {
    // ياقة وأزرار
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 20), robe);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.065;
    g.add(collar);
    for (let i = 0; i < 3; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 4), new THREE.MeshStandardMaterial({ color: 0x444444 }));
      b.position.set(0, 1.03 - i * 0.05, 0.115);
      g.add(b);
    }
  } else {
    // شريط تطريز أخضر على طرف العباية
    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.008, 4, 40), new THREE.MeshStandardMaterial({ color: 0x1f8a4c, roughness: 0.6 }));
    trim.rotation.x = Math.PI / 2;
    trim.scale.y = 0.74;
    trim.position.y = 0.14;
    g.add(trim);
  }

  // اليدين: كتف ← كوع ← كف
  const arms: { sh: THREE.Group; el: THREE.Group }[] = [];
  for (const side of [-1, 1]) {
    const sh = new THREE.Group();
    sh.position.set(side * 0.17, 0.99, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.2, 4, 10), robe);
    upper.position.y = -0.13;
    sh.add(upper);
    const el = new THREE.Group();
    el.position.y = -0.26;
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.18, 4, 10), robe);
    fore.position.y = -0.11;
    el.add(fore);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 8), skin);
    hand.scale.set(0.85, 1.2, 0.6);
    hand.position.y = -0.25;
    el.add(hand);
    sh.add(el);
    sh.rotation.z = side * 0.08;
    g.add(sh);
    arms.push({ sh, el });
  }

  // الرقبة والراس
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.08, 10), skin);
  neck.position.y = 1.09;
  g.add(neck);
  const headY = 1.23;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 28, 20), skin);
  head.scale.set(0.92, 1.08, 1);
  head.position.y = headY;
  g.add(head);
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), skin);
  jaw.scale.set(1, 0.9, 0.95);
  jaw.position.set(0, headY - 0.05, 0.02);
  g.add(jaw);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.03, 8), skin);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, headY - 0.01, 0.105);
  g.add(nose);
  const eyeW = new THREE.MeshStandardMaterial({ color: 0xf6f3ee, roughness: 0.3 });
  const eyeD = new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.15 });
  const browM = new THREE.MeshStandardMaterial({ color: 0x241710, roughness: 0.9 });
  for (const sd of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), eyeW);
    e.scale.set(1.2, 0.85, 0.6);
    e.position.set(sd * 0.036, headY + 0.018, 0.092);
    g.add(e);
    const ir = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 10, 8), eyeD);
    ir.position.set(sd * 0.036, headY + 0.018, 0.1);
    g.add(ir);
    const br = new THREE.Mesh(new THREE.CapsuleGeometry(0.004, 0.026, 3, 6), browM);
    br.rotation.z = Math.PI / 2 + sd * 0.12;
    br.position.set(sd * 0.037, headY + 0.045, 0.095);
    g.add(br);
    if (!girl) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), skin);
      ear.scale.set(0.5, 1, 0.8);
      ear.position.set(sd * 0.098, headY, 0);
      g.add(ear);
    }
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.004, 4, 12, Math.PI), new THREE.MeshStandardMaterial({ color: 0x9a4a42 }));
  mouth.rotation.z = Math.PI;
  mouth.position.set(0, headY - 0.05, 0.088);
  g.add(mouth);

  if (!girl) {
    // شعر قصير وعصابة خضرا مكتوب عليها «يا حسين»
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), new THREE.MeshStandardMaterial({ color: 0x1c130d, roughness: 0.95 }));
    hair.scale.set(0.95, 1.05, 1.04);
    hair.position.set(0, headY + 0.012, -0.006);
    hair.rotation.x = -0.18;
    g.add(hair);
    const bandT = headbandTexture();
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.104, 0.104, 0.034, 32, 1, true), new THREE.MeshStandardMaterial({ map: bandT, roughness: 0.75, side: THREE.DoubleSide }));
    band.scale.set(0.95, 1, 1.03);
    band.position.y = headY + 0.06;
    band.rotation.y = Math.PI;
    g.add(band);
    const knot = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 0.008), band.material);
    knot.position.set(0.02, headY + 0.0, -0.11);
    knot.rotation.z = 0.25;
    g.add(knot);
  } else {
    // حجاب أسود يغطي الراس والرقبة، والوجه مفتوح
    const hijabM = new THREE.MeshStandardMaterial({ color: 0x101012, roughness: 0.78, side: THREE.DoubleSide });
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.122, 28, 20, Math.PI / 2 + 0.9, Math.PI * 2 - 1.8, 0, Math.PI * 0.8), hijabM);
    hood.scale.set(0.95, 1.08, 1);
    hood.position.set(0, headY + 0.005, -0.008);
    g.add(hood);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.083, 0.016, 8, 28), hijabM);
    rim.scale.set(0.92, 1.22, 1);
    rim.position.set(0, headY - 0.008, 0.07);
    g.add(rim);
    const cape = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.3, 28, 1, true), hijabM);
    cape.scale.z = 0.8;
    cape.position.y = headY - 0.2;
    g.add(cape);
  }

  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });

  const animate = (walk: number, t: number) => {
    const s = Math.sin(t * 9) * walk;
    legs[0].rotation.x = s * 0.55;
    legs[1].rotation.x = -s * 0.55;
    arms[0].sh.rotation.x = -s * 0.45;
    arms[1].sh.rotation.x = s * 0.45;
    arms[0].el.rotation.x = -0.15 - Math.max(0, s) * 0.35;
    arms[1].el.rotation.x = -0.15 - Math.max(0, -s) * 0.35;
    body.rotation.y = s * 0.05;
    // نفَس خفيف وهو واقف
    head.position.y = headY + Math.sin(t * 2) * 0.003 * (1 - walk);
  };
  return { group: g, animate };
}

/* ───── موكب حسيني للمحطة: أعمدة خشب، سقف قماش أسود، لافتة باسم المحطة، وراية ───── */

function pavilion(s: Station) {
  const g = new THREE.Group();
  const col = hex(s.color);
  const woodM = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.8 });
  const cloth = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.95, side: THREE.DoubleSide });
  const W = 4.8;
  const D = 3.8;
  const H = 2.9;
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, H, 0.14), woodM);
    post.position.set((x * W) / 2, H / 2, (z * D) / 2);
    post.castShadow = true;
    g.add(post);
  }
  for (const z of [-1, 1]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(W + 0.2, 0.12, 0.12), woodM);
    beam.position.set(0, H, (z * D) / 2);
    g.add(beam);
  }
  // سقف قماش مرتخي بالنص
  const roofGeo = new THREE.PlaneGeometry(W + 0.3, D + 0.3, 12, 10);
  const rp = roofGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < rp.count; i++) {
    const x = rp.getX(i) / ((W + 0.3) / 2);
    const y = rp.getY(i) / ((D + 0.3) / 2);
    rp.setZ(i, -(1 - x * x) * (1 - y * y) * 0.3);
  }
  roofGeo.computeVertexNormals();
  const roof = new THREE.Mesh(roofGeo, cloth);
  roof.rotation.x = -Math.PI / 2;
  roof.position.y = H + 0.08;
  roof.castShadow = true;
  g.add(roof);
  // ستارة ورا ومن الجنبين
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H - 0.2), cloth);
  back.position.set(0, (H - 0.2) / 2 + 0.2, -D / 2);
  g.add(back);
  for (const x of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.PlaneGeometry(D, 1.1), cloth);
    side.rotation.y = Math.PI / 2;
    side.position.set((x * W) / 2, H - 0.55, 0);
    g.add(side);
  }
  // لافتة قدّام باسم المحطة
  const banner = canvasTexture(1024, 140, (c) => {
    c.fillStyle = "#101010";
    c.fillRect(0, 0, 1024, 140);
    c.fillStyle = col;
    c.fillRect(0, 0, 1024, 12);
    c.fillRect(0, 128, 1024, 12);
    c.strokeStyle = "#d9a83a";
    c.lineWidth = 4;
    c.strokeRect(18, 22, 988, 96);
    const amiri = getComputedStyle(document.documentElement).getPropertyValue("--font-amiri").trim() || "serif";
    c.font = `bold 74px ${amiri}`;
    c.fillStyle = "#f3d27a";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.direction = "rtl";
    c.fillText(s.title, 512, 74);
  });
  banner.wrapS = banner.wrapT = THREE.ClampToEdgeWrapping;
  document.fonts?.ready.then(() => (banner.needsUpdate = true));
  const bannerM = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.2, 0.68), new THREE.MeshStandardMaterial({ map: banner, roughness: 0.8, side: THREE.DoubleSide }));
  bannerM.position.set(0, H - 0.3, D / 2 + 0.08);
  g.add(bannerM);
  // راية على عمود
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.2, 8), shinyGold());
  pole.position.set(W / 2, H + 1.1, D / 2);
  g.add(pole);
  const pennant = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 0.7, 8, 1),
    new THREE.MeshStandardMaterial({ color: s.kind === "salam" ? 0x1f8a4c : 0x0f6b3a, roughness: 0.85, side: THREE.DoubleSide }),
  );
  pennant.position.set(W / 2 + 0.56, H + 1.85, D / 2);
  g.add(pennant);
  // طاولة الموكب: قماش أخضر
  const table = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.8, 0.7), new THREE.MeshStandardMaterial({ color: 0x0f5a33, roughness: 0.9 }));
  table.position.set(0, 0.4, -D / 2 + 0.6);
  table.castShadow = table.receiveShadow = true;
  g.add(table);
  for (let i = 0; i < 5; i++) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.14, 10), new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.3 }));
    cup.position.set(-0.8 + i * 0.4, 0.87, -D / 2 + 0.6);
    g.add(cup);
  }

  const rugTex = canvasTexture(256, 256, (c) => {
    c.fillStyle = "#e7b53c";
    c.beginPath();
    c.arc(128, 128, 128, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = col;
    c.beginPath();
    c.arc(128, 128, 116, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(255,245,220,.75)";
    c.lineWidth = 4;
    for (const r of [96, 60]) {
      c.beginPath();
      c.arc(128, 128, r, 0, Math.PI * 2);
      c.stroke();
    }
    c.fillStyle = "rgba(255,245,220,.85)";
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      c.beginPath();
      c.arc(128 + Math.cos(a) * 78, 128 + Math.sin(a) * 78, 7, 0, Math.PI * 2);
      c.fill();
    }
  });
  const rug = new THREE.Mesh(new THREE.CircleGeometry(2.5, 48), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.95 }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.y = 0.05;
  rug.receiveShadow = true;
  g.add(rug);

  // رمز المحطة بالنص يطفو ويلف
  const icon = new THREE.Group();
  if (s.kind === "story") {
    const page = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.6 });
    const cover = new THREE.MeshStandardMaterial({ color: s.color, roughness: 0.5 });
    for (const side of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.66), page);
      p.position.x = side * 0.26;
      p.rotation.z = -side * 0.22;
      icon.add(p);
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.03, 0.7), cover);
      c.position.set(side * 0.27, -0.035, 0);
      c.rotation.z = -side * 0.22;
      icon.add(c);
    }
    icon.rotation.x = 0.5;
  } else if (s.kind === "tasbih") {
    const bead = new THREE.MeshStandardMaterial({ color: 0x8a5a3a, roughness: 0.35 });
    for (let i = 0; i < 33; i++) {
      const a = (i / 33) * Math.PI * 2;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), bead);
      b.position.set(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0);
      icon.add(b);
    }
    const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.3, 10), shinyGold());
    tassel.position.y = -0.72;
    icon.add(tassel);
  } else {
    const q = label("؟", col);
    q.scale.multiplyScalar(1.4);
    q.position.y = -0.4;
    icon.add(q);
  }
  icon.position.y = 1.45;
  icon.name = "icon";
  g.add(icon);
  return g;
}

function glowRing(color: number, r = 2.5) {
  const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.18, 64), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, toneMapped: false }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.07;
  return ring;
}

function lampPost(scene: THREE.Scene, out: Built, x: number, z: number) {
  const g = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: 0x24211c, roughness: 0.45, metalness: 0.6 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.5, 12), iron);
  base.position.y = 0.25;
  g.add(base);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 3.2, 10), iron);
  post.position.y = 1.9;
  g.add(post);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 6, 16), shinyGold());
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 3.4;
  g.add(ring);
  const l = lantern(0xffc46b);
  l.position.y = 3.85;
  l.scale.setScalar(0.85);
  g.add(l);
  g.position.set(x, 0, z);
  g.traverse((o) => (o.castShadow = true));
  scene.add(g);
  out.lanterns.push(l);
  out.circles.push({ x, z, r: 0.3 });
}

function planter(scene: THREE.Scene, out: Built, x: number, z: number) {
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 1.4), new THREE.MeshStandardMaterial({ map: marbleTexture("#d9c7a5"), roughness: 0.6 }));
  box.position.set(x, 0.3, z);
  box.castShadow = box.receiveShadow = true;
  scene.add(box);
  const p = palm();
  p.position.set(x, 0.55, z);
  p.scale.setScalar(1.35);
  p.traverse((o) => (o.castShadow = true));
  scene.add(p);
  out.circles.push({ x, z, r: 0.9 });
}

/* ───── الزوار ───── */

let robeGeo: THREE.LatheGeometry | null = null;
function pilgrim(kind: number) {
  robeGeo ??= new THREE.LatheGeometry(
    new THREE.SplineCurve([
      new THREE.Vector2(0.0, 0),
      new THREE.Vector2(0.3, 0.02),
      new THREE.Vector2(0.27, 0.4),
      new THREE.Vector2(0.22, 0.85),
      new THREE.Vector2(0.21, 1.1),
      new THREE.Vector2(0.24, 1.28),
      new THREE.Vector2(0.2, 1.37),
      new THREE.Vector2(0.08, 1.43),
    ]).getPoints(16),
    20,
  );
  const g = new THREE.Group();
  // 0 عباية سودا، 1 دشداشة بيضا، 2 دشداشة رصاصي، 3 ملابس سود
  const robeColor = [0x141414, 0xf2f0ea, 0x8d8f93, 0x222222][kind];
  const robe = new THREE.Mesh(robeGeo, new THREE.MeshStandardMaterial({ color: robeColor, roughness: kind === 0 ? 0.75 : 0.9 }));
  robe.castShadow = true;
  robe.scale.z = 0.72; // الجسم أنحف من الجنب
  g.add(robe);
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.5, 4, 8), robe.material);
    arm.position.set(side * 0.25, 1.02, 0.02);
    arm.rotation.z = side * 0.12;
    arm.castShadow = true;
    g.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshStandardMaterial({ color: 0xc89a74, roughness: 0.7 }));
    hand.position.set(side * 0.28, 0.7, 0.03);
    g.add(hand);
  }
  const skin = new THREE.MeshStandardMaterial({ color: [0xc89a74, 0xb5835c, 0xd2a37c][Math.floor(Math.random() * 3)], roughness: 0.7 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), kind === 0 ? robe.material : skin);
  head.position.y = 1.55;
  head.scale.set(1, 1.15, 1);
  head.castShadow = true;
  g.add(head);
  if (kind === 0) {
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 8), skin);
    face.position.set(0, 1.55, 0.07);
    face.scale.set(1, 1.2, 0.6);
    g.add(face);
  } else if (Math.random() < 0.5) {
    // شماغ أو عرقجين
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: Math.random() < 0.5 ? 0xffffff : 0x1d1d1d, roughness: 0.9 }));
    cap.position.y = 1.58;
    g.add(cap);
  }
  const s = 0.95 + Math.random() * 0.15;
  g.scale.setScalar(s);
  return g;
}

/* ───── الأماكن ───── */

function holyPlace(
  scene: THREE.Scene,
  out: Built,
  o: HolyPlace,
) {
  const rot = o.facing === 1 ? 0 : Math.PI;
  const s = sahn(o.sahnW, o.sahnD, o.gate, { clock: o.clock });
  s.group.position.set(o.cx, 0, o.cz);
  s.group.rotation.y = rot;
  scene.add(s.group);
  for (const b of s.boxes) out.boxes.push({ x: o.cx + b.x * o.facing, z: o.cz + b.z * o.facing, hw: b.hw, hd: b.hd });
  out.gates.push({
    x: o.cx,
    z: o.cz + (o.facing * o.sahnD) / 2,
    facing: o.facing,
    rect: { minX: o.cx - o.sahnW / 2, maxX: o.cx + o.sahnW / 2, minZ: o.cz - o.sahnD / 2, maxZ: o.cz + o.sahnD / 2 },
  });

  const sh = shrineBuilding({ size: o.size, dome: o.dome, text: o.text, flag: o.flag });
  const sz = o.cz + o.shrineZ * o.facing;
  sh.position.set(o.cx, 0, sz);
  sh.rotation.y = rot;
  scene.add(sh);
  out.boxes.push({ x: o.cx, z: sz + 0.5 * o.facing, hw: o.size / 2 + 0.2, hd: o.size / 2 + 1 });
  const iw = o.size * 0.56;
  for (const x of [-1, 1]) out.circles.push({ x: o.cx + x * (iw / 2 + o.size * 0.07), z: sz + (o.size / 2 + 0.7) * o.facing, r: o.size * 0.12 + 0.2 });
  out.domes.push(new THREE.Vector3(o.cx, 0, sz));
  out.flags.push(sh.getObjectByName("flag") as THREE.Mesh);
}

function floor(scene: THREE.Scene, r: Rect, tint?: string) {
  const w = r.maxX - r.minX;
  const d = r.maxZ - r.minZ;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), pbrMaterial(marble(tint), [w / 6, d / 6]));
  m.rotation.x = -Math.PI / 2;
  m.position.set((r.minX + r.maxX) / 2, 0.02, (r.minZ + r.maxZ) / 2);
  m.receiveShadow = true;
  scene.add(m);
}

function runner(scene: THREE.Scene, x: number, z: number, w: number, d: number) {
  const t = canvasTexture(128, 256, (c) => {
    c.fillStyle = "#0f6b3a";
    c.fillRect(0, 0, 128, 256);
    c.fillStyle = "#e1b04a";
    c.fillRect(6, 0, 6, 256);
    c.fillRect(116, 0, 6, 256);
    c.strokeStyle = "rgba(225,176,74,.55)";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(64, 30);
    c.lineTo(100, 128);
    c.lineTo(64, 226);
    c.lineTo(28, 128);
    c.closePath();
    c.stroke();
  });
  t.repeat.set(1, d / 4);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0.04, z);
  m.receiveShadow = true;
  scene.add(m);
}

const emptyBuilt = (bounds: Rect, starArea: Rect): Built => ({
  boxes: [],
  circles: [],
  bounds,
  starArea,
  domes: [],
  flags: [],
  gates: [],
  lanterns: [],
  water: [],
});

function buildPlace(scene: THREE.Scene, place: PlaceId): Built {
  const L = LAYOUTS[place];
  const out = emptyBuilt(L.bounds, L.starArea);
  floor(scene, L.plaza);
  for (const h of L.holy) holyPlace(scene, out, h);
  runner(scene, L.runner.x, L.runner.z, L.runner.w, L.runner.d);
  if (L.fountain) fountain(scene, out, L.fountain.x, L.fountain.z);
  for (const [x, z] of L.palms) planter(scene, out, x, z);
  for (const [x, z] of L.lamps) lampPost(scene, out, x, z);
  scene.add(cityBlocks(citySpots(out.bounds, 5)));
  return out;
}

// نافورة مثمّنة
function fountain(scene: THREE.Scene, out: Built, x: number, z: number) {
  const stone = new THREE.MeshStandardMaterial({ map: marbleTexture("#e3d3b4"), roughness: 0.4 });
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.6, 8), stone);
  basin.position.set(x, 0.3, z);
  basin.castShadow = basin.receiveShadow = true;
  scene.add(basin);
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(2.15, 8),
    new THREE.MeshStandardMaterial({ color: 0x2f8fc0, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.92 }),
  );
  water.rotation.x = -Math.PI / 2;
  water.rotation.z = Math.PI / 8;
  water.position.set(x, 0.58, z);
  scene.add(water);
  out.water.push(water);
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 1.4, 12), stone);
  column.position.set(x, 1, z);
  scene.add(column);
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.7, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), shinyGold());
  bowl.position.set(x, 1.9, z);
  scene.add(bowl);
  out.circles.push({ x, z, r: 2.6 });
}

/* ───── العالم ───── */

export function startWorld(canvas: HTMLCanvasElement, opts: Opts) {
  const stage = createStage(canvas, { elevation: 24, azimuth: 28, fov: 50 });
  const { scene, camera } = stage;

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.MeshStandardMaterial({ color: 0xd9c29a, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const built = buildPlace(scene, opts.place);
  const birds = built.domes.map((d) => {
    const p = pigeons(d, 12);
    scene.add(p.group);
    return p;
  });

  // المحطات
  const stations = STATIONS.filter((s) => s.place === opts.place);
  const rings: THREE.Mesh[] = [];
  const icons: THREE.Object3D[] = [];
  const spots: { s: Station; g: THREE.Group }[] = [];
  const beams = new Map<string, THREE.Mesh>();
  // يتلاشى لفوق
  const beamFade = canvasTexture(4, 128, (c) => {
    const gr = c.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, "#000");
    gr.addColorStop(0.75, "#555");
    gr.addColorStop(1, "#999");
    c.fillStyle = gr;
    c.fillRect(0, 0, 4, 128);
  });
  beamFade.colorSpace = THREE.NoColorSpace;
  for (const s of stations) {
    const g = new THREE.Group();
    g.position.set(s.x, 0, s.z);
    const tag = label(s.title, hex(s.color));
    const ring = glowRing(s.color, s.kind === "salam" ? 2 : 2.75);
    rings.push(ring);
    g.add(ring);
    if (s.kind === "salam") {
      const rugTex = canvasTexture(256, 160, (c) => {
        c.fillStyle = "#0f6b3a";
        c.fillRect(0, 0, 256, 160);
        c.strokeStyle = "#e1b04a";
        c.lineWidth = 8;
        c.strokeRect(10, 10, 236, 140);
        c.fillStyle = "rgba(225,176,74,.8)";
        c.beginPath();
        c.moveTo(128, 30);
        c.quadraticCurveTo(170, 60, 170, 130);
        c.lineTo(86, 130);
        c.quadraticCurveTo(86, 60, 128, 30);
        c.fill();
      });
      const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.95 }));
      rug.rotation.x = -Math.PI / 2;
      rug.position.y = 0.05;
      g.add(rug);
      tag.position.y = 3;
    } else {
      const p = pavilion(s);
      // قدّام الموكب يطالع الممشى
      p.rotation.y = s.x < 0 ? Math.PI / 2 : s.x > 0 ? -Math.PI / 2 : 0;
      g.add(p);
      icons.push(p.getObjectByName("icon")!);
      tag.position.y = 4.5;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        built.circles.push({ x: s.x + Math.cos(a) * 2.7, z: s.z + Math.sin(a) * 2.7, r: 0.12 });
      }
    }
    g.add(tag);
    // عمود ضوء فوق المحطات اللي ما خلصت: يبين من بعيد وين نروح
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 1.5, 26, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: s.color, alphaMap: beamFade, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }),
    );
    beam.position.y = 13;
    beam.visible = !opts.done.includes(s.id);
    g.add(beam);
    beams.set(s.id, beam);
    scene.add(g);
    spots.push({ s, g });
  }

  // التصادم
  const R = 0.35;
  const collide = (p: THREE.Vector3) => {
    const b = built.bounds;
    p.x = Math.min(b.maxX, Math.max(b.minX, p.x));
    p.z = Math.min(b.maxZ, Math.max(b.minZ, p.z));
    for (const bx of built.boxes) {
      const dx = p.x - bx.x;
      const dz = p.z - bx.z;
      const ox = bx.hw + R - Math.abs(dx);
      const oz = bx.hd + R - Math.abs(dz);
      if (ox > 0 && oz > 0) {
        if (ox < oz) p.x += Math.sign(dx || 1) * ox;
        else p.z += Math.sign(dz || 1) * oz;
      }
    }
    for (const c of built.circles) {
      const dx = p.x - c.x;
      const dz = p.z - c.z;
      const d = Math.hypot(dx, dz);
      if (d < c.r + R) {
        const k = (c.r + R) / (d || 1);
        p.x = c.x + (d ? dx : 1) * k;
        p.z = c.z + dz * k;
      }
    }
    return p;
  };
  const blocked = (x: number, z: number) => {
    const p = collide(new THREE.Vector3(x, 0, z));
    return Math.hypot(p.x - x, p.z - z) > 0.01;
  };

  // مناطق ما تدخلها الكاميرا: الجدران والحرم وأبواب الصحون
  const camBoxes: Box[] = [
    ...built.boxes.map((b) => ({ ...b, hw: b.hw + 0.8, hd: b.hd + 0.8 })),
    ...built.gates.map((g) => ({ x: g.x, z: g.z, hw: 7, hd: 2.2 })),
  ];
  const camBlocked = (x: number, z: number) => camBoxes.some((b) => Math.abs(x - b.x) < b.hw && Math.abs(z - b.z) < b.hd);

  // مسار ذكي: لو الهدف داخل صحن والطفل برّاه (أو العكس) يمر من الباب
  const inside = (g: Gate, x: number, z: number) => x > g.rect.minX && x < g.rect.maxX && z > g.rect.minZ && z < g.rect.maxZ;
  const plan = (fx: number, fz: number, tx: number, tz: number) => {
    const pts: THREE.Vector3[] = [];
    const gf = built.gates.find((g) => inside(g, fx, fz));
    const gt = built.gates.find((g) => inside(g, tx, tz));
    if (gf !== gt) {
      if (gf) pts.push(new THREE.Vector3(gf.x, 0, gf.z - gf.facing * 3.5), new THREE.Vector3(gf.x, 0, gf.z + gf.facing * 3));
      if (gt) pts.push(new THREE.Vector3(gt.x, 0, gt.z + gt.facing * 3), new THREE.Vector3(gt.x, 0, gt.z - gt.facing * 3.5));
    }
    pts.push(new THREE.Vector3(tx, 0, tz));
    return pts;
  };

  // نجوم ذهبية
  const pickups: THREE.Mesh[] = [];
  const placeStar = (s: THREE.Mesh) => {
    const a = built.starArea;
    for (let tries = 0; tries < 60; tries++) {
      const x = a.minX + Math.random() * (a.maxX - a.minX);
      const z = a.minZ + Math.random() * (a.maxZ - a.minZ);
      if (blocked(x, z) || stations.some((st) => Math.hypot(x - st.x, z - st.z) < 3.8)) continue;
      s.position.set(x, 0.9, z);
      return;
    }
  };
  for (let i = 0; i < 9; i++) {
    const s = star(0xffcf3a);
    (s.material as THREE.MeshStandardMaterial).metalness = 0.6;
    (s.material as THREE.MeshStandardMaterial).roughness = 0.25;
    s.scale.setScalar(0.7);
    s.castShadow = true;
    placeStar(s);
    scene.add(s);
    pickups.push(s);
  }
  const sparkles: { m: THREE.Mesh; life: number; v: THREE.Vector3 }[] = [];
  const sparkGeo = new THREE.OctahedronGeometry(0.09);
  const burst = (at: THREE.Vector3) => {
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: [0xffe27a, 0xffffff, 0xffb347][i % 3], toneMapped: false }));
      m.position.copy(at);
      scene.add(m);
      sparkles.push({ m, life: 1, v: new THREE.Vector3((Math.random() - 0.5) * 5, 2 + Math.random() * 3.5, (Math.random() - 0.5) * 5) });
    }
  };

  // زوار يمشون بالساحة وبعضهم واقف يسلّم قبال الحرم
  const crowd: { g: THREE.Group; to: THREE.Vector3; sp: number; wait: number; ph: number }[] = [];
  const pickSpot = () => {
    const a = built.starArea;
    for (let tries = 0; tries < 40; tries++) {
      const x = a.minX + Math.random() * (a.maxX - a.minX);
      const z = a.minZ + Math.random() * (a.maxZ - a.minZ);
      if (!blocked(x, z) && !stations.some((st) => Math.hypot(x - st.x, z - st.z) < 4)) return new THREE.Vector3(x, 0, z);
    }
    return new THREE.Vector3(0, 0, 0);
  };
  const crowdN = /Android|iPhone|iPad/i.test(navigator.userAgent) ? 14 : 26;
  for (let i = 0; i < crowdN; i++) {
    const g = pilgrim(i % 4);
    g.position.copy(pickSpot());
    scene.add(g);
    crowd.push({ g, to: pickSpot(), sp: 0.9 + Math.random() * 0.5, wait: Math.random() < 0.35 ? 4 + Math.random() * 10 : 0, ph: Math.random() * 10 });
  }

  // الطفل والمساعد
  const kid = kidModel(opts.gender);
  const [sx, sz] = PLACES[opts.place].spawn;
  kid.group.position.set(sx, 0, sz);
  kid.group.rotation.y = Math.PI;
  scene.add(kid.group);
  const nameTag = label(opts.name, opts.gender === "boy" ? "#168a45" : "#c8336b");
  nameTag.scale.multiplyScalar(0.45);
  nameTag.position.y = 1.62;
  kid.group.add(nameTag);

  const helper = cutoutSprite(opts.helperCut, 1.5);
  helper.position.set(sx + 0.9, 0, sz + 0.4);
  scene.add(helper);
  const blob = new THREE.Mesh(
    new THREE.CircleGeometry(0.33, 32),
    new THREE.MeshBasicMaterial({ color: 0x3a2a10, transparent: true, opacity: 0.28, depthWrite: false }),
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.06;
  scene.add(blob);

  const marker = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.5, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, toneMapped: false }));
  marker.rotation.x = -Math.PI / 2;
  marker.position.y = 0.08;
  scene.add(marker);

  let path: THREE.Vector3[] = [];
  let camYaw = 0;
  let manualUntil = 0;
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let markerT = 0;
  const walkTo = (x: number, z: number) => {
    path = plan(kid.group.position.x, kid.group.position.z, x, z);
    marker.position.set(x, 0.08, z);
    markerT = 1;
  };

  let down: { x: number; y: number; lastX: number; dragging: boolean } | null = null;
  const onDown = (e: PointerEvent) => {
    down = { x: e.clientX, y: e.clientY, lastX: e.clientX, dragging: false };
    canvas.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent) => {
    if (!down) return;
    if (!down.dragging && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12) down.dragging = true;
    if (down.dragging) {
      camYaw -= (e.clientX - down.lastX) * 0.006;
      manualUntil = performance.now() + 4000;
    }
    down.lastX = e.clientX;
  };
  const onUp = (e: PointerEvent) => {
    const d = down;
    down = null;
    if (!d || d.dragging || paused) return;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    for (const sp of spots) {
      if (raycaster.intersectObject(sp.g, true).length) {
        walkTo(sp.s.x, sp.s.z);
        return;
      }
    }
    const hit = raycaster.intersectObject(ground)[0];
    if (hit) walkTo(hit.point.x, hit.point.z);
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);

  const keys = new Set<string>();
  const kd = (e: KeyboardEvent) => keys.add(e.key.toLowerCase());
  const ku = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
  window.addEventListener("keydown", kd);
  window.addEventListener("keyup", ku);

  let nearStation: string | null = null;
  let paused = false;
  let ready = false;
  const clock = new THREE.Clock();
  let last = 0;
  let raf = 0;
  let walkAmt = 0;
  const intro = { t: 0, dur: 3.2, start: 0 };
  const domeFocus = built.domes[0].clone();

  const loop = () => {
    raf = requestAnimationFrame(loop);
    const t = clock.getElapsedTime();
    const dt = Math.min(t - last, 0.05);
    last = t;
    if (!intro.start) intro.start = t;
    const kp = kid.group.position;

    const fwd = (keys.has("arrowup") || keys.has("w") ? 1 : 0) - (keys.has("arrowdown") || keys.has("s") ? 1 : 0);
    const turn = (keys.has("arrowright") || keys.has("d") ? 1 : 0) - (keys.has("arrowleft") || keys.has("a") ? 1 : 0);
    if (!paused && (fwd || turn)) {
      const f = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw));
      const rgt = new THREE.Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw));
      path = [kp.clone().setY(0).add(f.multiplyScalar(fwd).add(rgt.multiplyScalar(turn)).setLength(1.5))];
    }

    let walking = false;
    if (!paused && path.length) {
      const target = path[0];
      const to = new THREE.Vector3(target.x - kp.x, 0, target.z - kp.z);
      const dist = to.length();
      if (dist < 0.25) path.shift();
      else {
        to.normalize();
        const before = kp.clone().setY(0);
        const step = Math.min(dist, 4.6 * dt);
        const next = collide(before.clone().addScaledVector(to, step));
        if (next.distanceTo(before) < 0.2 * step) path = [];
        else {
          walking = true;
          kp.x = next.x;
          kp.z = next.z;
          const ang = Math.atan2(to.x, to.z);
          let d = ang - kid.group.rotation.y;
          d = Math.atan2(Math.sin(d), Math.cos(d));
          kid.group.rotation.y += d * Math.min(1, 10 * dt);
          if (performance.now() > manualUntil) {
            let cd = kid.group.rotation.y + Math.PI - camYaw;
            cd = Math.atan2(Math.sin(cd), Math.cos(cd));
            camYaw += cd * Math.min(1, 0.8 * dt);
          }
        }
      }
    }
    walkAmt += ((walking ? 1 : 0) - walkAmt) * Math.min(1, 10 * dt);
    kid.animate(walkAmt, t);
    kp.y = walkAmt * Math.abs(Math.sin(t * 9)) * 0.025;

    // المساعد
    const side = new THREE.Vector3(Math.cos(kid.group.rotation.y), 0, -Math.sin(kid.group.rotation.y));
    const back = new THREE.Vector3(-Math.sin(kid.group.rotation.y), 0, -Math.cos(kid.group.rotation.y));
    const want = kp.clone().addScaledVector(side, 0.95).addScaledVector(back, 0.4);
    collide(want);
    helper.position.x += (want.x - helper.position.x) * Math.min(1, 3 * dt);
    helper.position.z += (want.z - helper.position.z) * Math.min(1, 3 * dt);
    helper.position.y = Math.abs(Math.sin(t * 9)) * 0.025 * walkAmt;
    blob.position.x = helper.position.x;
    blob.position.z = helper.position.z;

    for (const s of pickups) {
      s.rotation.y = t * 2;
      s.position.y = 0.9 + Math.sin(t * 3 + s.position.x) * 0.12;
      if (Math.hypot(s.position.x - kp.x, s.position.z - kp.z) < 1.1) {
        burst(s.position);
        placeStar(s);
        opts.onStar();
      }
    }
    for (let i = sparkles.length - 1; i >= 0; i--) {
      const sp = sparkles[i];
      sp.life -= dt * 1.3;
      sp.v.y -= 7 * dt;
      sp.m.position.addScaledVector(sp.v, dt);
      sp.m.rotation.y += dt * 8;
      sp.m.scale.setScalar(Math.max(0.01, sp.life));
      if (sp.life <= 0) {
        scene.remove(sp.m);
        (sp.m.material as THREE.Material).dispose();
        sparkles.splice(i, 1);
      }
    }

    let near: string | null = null;
    for (const sp of spots) if (Math.hypot(sp.s.x - kp.x, sp.s.z - kp.z) < (sp.s.kind === "salam" ? 2.6 : 2.3)) near = sp.s.id;
    const pulse = 1 + Math.sin(t * 2.5) * 0.05;
    for (const r of rings) r.scale.set(pulse, pulse, 1);
    for (const b of beams.values()) (b.material as THREE.MeshBasicMaterial).opacity = 0.42 + Math.sin(t * 2) * 0.1;
    for (const [i, ic] of icons.entries()) {
      ic.rotation.y = t * 0.8 + i;
      ic.position.y = 1.45 + Math.sin(t * 1.6 + i) * 0.12;
    }
    if (near !== nearStation) {
      nearStation = near;
      if (near && !paused) {
        path = [];
        opts.onStation(near);
      }
    }

    for (const c of crowd) {
      const p = c.g.position;
      if (c.wait > 0) {
        c.wait -= dt;
        // واقف يطالع القبة
        const d = built.domes.reduce((a, b) => (a.distanceTo(p) < b.distanceTo(p) ? a : b));
        const ang = Math.atan2(d.x - p.x, d.z - p.z);
        c.g.rotation.y += Math.atan2(Math.sin(ang - c.g.rotation.y), Math.cos(ang - c.g.rotation.y)) * Math.min(1, 2 * dt);
        p.y = 0;
        continue;
      }
      const to = new THREE.Vector3(c.to.x - p.x, 0, c.to.z - p.z);
      const dist = to.length();
      if (dist < 0.4) {
        c.to = pickSpot();
        if (Math.random() < 0.4) c.wait = 3 + Math.random() * 8;
        continue;
      }
      to.normalize();
      // يفسح للطفل
      const away = new THREE.Vector3(p.x - kp.x, 0, p.z - kp.z);
      if (away.length() < 1.6) to.addScaledVector(away.normalize(), 1.2).normalize();
      const next = collide(p.clone().setY(0).addScaledVector(to, c.sp * dt));
      if (next.distanceTo(p.clone().setY(0)) < 0.3 * c.sp * dt) c.to = pickSpot();
      p.x = next.x;
      p.z = next.z;
      p.y = Math.abs(Math.sin(t * 6 * c.sp + c.ph)) * 0.04;
      const ang = Math.atan2(to.x, to.z);
      c.g.rotation.y += Math.atan2(Math.sin(ang - c.g.rotation.y), Math.cos(ang - c.g.rotation.y)) * Math.min(1, 5 * dt);
    }
    for (const b of birds) b.update(t, dt);
    for (const [i, l] of built.lanterns.entries()) l.rotation.y = Math.sin(t * 0.6 + i) * 0.3;
    for (const w of built.water) w.position.y = 0.58 + Math.sin(t * 2) * 0.01;
    for (const flag of built.flags) {
      const hw = flag.userData.halfW as number;
      const pos = flag.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i) + hw;
        pos.setZ(i, Math.sin((x / hw) * 3 - t * 5) * 0.12 * x);
      }
      pos.needsUpdate = true;
    }
    if (markerT > 0) {
      markerT -= dt * 1.5;
      (marker.material as THREE.MeshBasicMaterial).opacity = Math.max(0, markerT);
      marker.scale.setScalar(1 + (1 - markerT));
    }

    stage.follow(kp);

    // الكاميرا: افتتاحية تنزل من فوق القبة، وبعدين تلحق الطفل
    const portrait = camera.aspect < 1;
    const dist2 = 9;
    const height = portrait ? 5 : 4.5;
    const camTo = new THREE.Vector3(kp.x + Math.sin(camYaw) * dist2, height, kp.z + Math.cos(camYaw) * dist2);
    // الكاميرا ما تدخل بجدار أو باب: تقرب من الطفل لين تطلع منه
    for (let k = 1; k > 0.25; k -= 0.04) {
      const cx = kp.x + (camTo.x - kp.x) * k;
      const cz = kp.z + (camTo.z - kp.z) * k;
      if (!camBlocked(cx, cz)) {
        camTo.x = cx;
        camTo.z = cz;
        break;
      }
    }
    const fov = portrait ? 64 : 55;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const ahead = portrait ? 6 : 8;
    const look = new THREE.Vector3(kp.x - Math.sin(camYaw) * ahead, portrait ? 4.5 : 4, kp.z - Math.cos(camYaw) * ahead);
    if (intro.t < intro.dur) {
      // الافتتاحية بالوقت الحقيقي (حتى لو الجهاز بطيء ما تطول)
      intro.t = Math.min(intro.dur, t - intro.start);
      const k = THREE.MathUtils.smootherstep(intro.t / intro.dur, 0, 1);
      const from = new THREE.Vector3(kp.x + 10, 34, kp.z + 34);
      camera.position.lerpVectors(from, camTo, k);
      camera.lookAt(new THREE.Vector3().lerpVectors(domeFocus.clone().setY(12), look, k));
    } else {
      camera.position.lerp(camTo, Math.min(1, 4 * dt));
      camera.lookAt(look);
    }
    stage.render();
    if (!ready) {
      ready = true;
      opts.onReady();
    }
  };
  loop();

  return {
    setPaused(p: boolean) {
      paused = p;
      if (p) path = [];
    },
    // للخريطة: مكان الطفل واتجاهه
    getPose() {
      return { x: kid.group.position.x, z: kid.group.position.z, heading: kid.group.rotation.y, cam: camYaw };
    },
    setDone(ids: string[]) {
      for (const [id, b] of beams) b.visible = !ids.includes(id);
    },
    goTo(id: string) {
      const s = stations.find((x) => x.id === id);
      if (s) walkTo(s.x, s.z);
    },
    stepBack(id: string) {
      const st = stations.find((s) => s.id === id);
      if (!st) return;
      const v = new THREE.Vector3(kid.group.position.x - st.x, 0, kid.group.position.z - st.z);
      if (v.lengthSq() < 0.04) v.set(st.x > 0 ? -1 : st.x < 0 ? 1 : 0, 0, st.x === 0 ? (st.z > 0 ? -1 : 1) : 0);
      v.setLength(st.kind === "salam" ? 3.6 : 4.2);
      path = [new THREE.Vector3(st.x + v.x, 0, st.z + v.z)];
    },
    dispose() {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
      sparkGeo.dispose();
      stage.dispose();
    },
  };
}

export type World = ReturnType<typeof startWorld>;
