// قطع ثلاثية الأبعاد مشتركة بين شاشة الدخول والعالم: سماء، غيوم، بالونات، فوانيس، حرم بقبة ذهبية

import * as THREE from "three";

export function skyTexture(top: string, mid: string, bottom: string) {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 256;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, top);
  grad.addColorStop(0.55, mid);
  grad.addColorStop(1, bottom);
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const toon = (color: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...extra });

export const gold = () => toon(0xffc93d, { metalness: 0.55, roughness: 0.3, emissive: 0x7a4f00, emissiveIntensity: 0.45 });

export function cloud() {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.25 });
  const parts: [number, number, number, number][] = [
    [0, 0, 0, 1.2], [1.1, -0.15, 0.1, 0.9], [-1.1, -0.2, 0, 0.85], [0.5, 0.55, 0, 0.8], [-0.5, 0.4, 0.2, 0.7],
  ];
  for (const [x, y, z, r] of parts) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), m);
    s.position.set(x, y, z);
    g.add(s);
  }
  return g;
}

const BALLOON_COLORS = [0xff5d8f, 0xffc93c, 0x4fc3f7, 0x7ed957, 0xb388ff, 0xff8a3d];

export function balloon(i: number) {
  const g = new THREE.Group();
  const color = BALLOON_COLORS[i % BALLOON_COLORS.length];
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 24, 20),
    toon(color, { roughness: 0.25, emissive: color, emissiveIntensity: 0.12 }),
  );
  body.scale.set(1, 1.2, 1);
  g.add(body);
  const knot = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.14, 8), toon(color));
  knot.position.y = -0.62;
  knot.rotation.x = Math.PI;
  g.add(knot);
  const string = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 1.4, 4),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  string.position.y = -1.38;
  g.add(string);
  return g;
}

export function lantern(color = 0xffb347) {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.28, 0.6, 6),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.1, transparent: true, opacity: 0.9 }),
  );
  g.add(glass);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.3, 6), gold());
  cap.position.y = 0.45;
  g.add(cap);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.1, 6), gold());
  base.position.y = -0.35;
  g.add(base);
  return g;
}

export function star(color = 0xffe066) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.18 : 0.42;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04 });
  geo.center();
  return new THREE.Mesh(geo, toon(color, { emissive: color, emissiveIntensity: 0.45 }));
}

// حرم بقبة ذهبية ومنارتين وراية خضراء
export function shrine() {
  const g = new THREE.Group();
  const wall = toon(0xf3dfb5);
  const tile = toon(0x2b6cb0);

  const base = new THREE.Mesh(new THREE.BoxGeometry(6, 3, 6), wall);
  base.position.y = 1.5;
  g.add(base);

  // أقواس مزخرفة (زرقاء) على الواجهة
  for (let i = -1; i <= 1; i++) {
    const arch = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2, 0.1), tile);
    arch.position.set(i * 1.8, 1.2, 3.02);
    g.add(arch);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.1, 20, 1, false, 0, Math.PI), tile);
    top.rotation.set(Math.PI / 2, 0, Math.PI / 2);
    top.position.set(i * 1.8, 2.2, 3.02);
    g.add(top);
  }
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.6, 0.12), gold());
  door.position.set(0, 0.8, 3.06);
  g.add(door);

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 1, 32), tile);
  drum.position.y = 3.5;
  g.add(drum);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.2, 40, 30, 0, Math.PI * 2, 0, Math.PI / 1.7), gold());
  dome.scale.set(1, 1.25, 1);
  dome.position.y = 3.9;
  g.add(dome);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.15, 1, 12), gold());
  tip.position.y = 7.1;
  g.add(tip);

  for (const x of [-3.6, 3.6]) {
    const m = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 7, 16), wall);
    shaft.position.y = 3.5;
    m.add(shaft);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.5, 0.35, 16), gold());
    ring.position.y = 6;
    m.add(ring);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.1, 16), gold());
    top.position.y = 6.9;
    m.add(top);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.8, 16), gold());
    cone.position.y = 7.85;
    m.add(cone);
    m.position.x = x;
    g.add(m);
  }

  // راية خضراء فوق القبة
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 6), gold());
  pole.position.y = 8.2;
  g.add(pole);
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.55, 8, 2),
    new THREE.MeshStandardMaterial({ color: 0x1f8a4c, side: THREE.DoubleSide, emissive: 0x0a3d1f, emissiveIntensity: 0.4 }),
  );
  flag.position.set(0.47, 8.6, 0);
  flag.name = "flag";
  g.add(flag);
  return g;
}

export function palm() {
  const g = new THREE.Group();
  const trunkMat = toon(0x9b6b3d);
  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.16 - i * 0.012, 0.2 - i * 0.012, 0.6, 8), trunkMat);
    seg.position.set(i * 0.04, 0.3 + i * 0.55, 0);
    g.add(seg);
  }
  const leafMat = toon(0x3fae5a, { side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.28, 2, 4), leafMat);
    leaf.scale.z = 0.2;
    const a = (i / 7) * Math.PI * 2;
    leaf.position.set(0.25 + Math.cos(a) * 0.8, 3.3, Math.sin(a) * 0.8);
    leaf.rotation.set(Math.sin(a) * 1.1, -a, -Math.cos(a) * 1.1 + 0.1);
    g.add(leaf);
  }
  const dates = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), toon(0xc4572a));
  dates.position.set(0.25, 3.05, 0);
  g.add(dates);
  return g;
}

// صورة (المساعد) بإطار دائري لامع تطلع كأنها شخصية واقفة بالعالم
export function portraitSprite(url: string, ring: string) {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d")!;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const draw = (img?: HTMLImageElement) => {
    g.clearRect(0, 0, size, size);
    g.save();
    g.beginPath();
    g.arc(size / 2, size / 2, size / 2 - 22, 0, Math.PI * 2);
    g.closePath();
    g.fillStyle = "#fff6dc";
    g.fill();
    g.clip();
    if (img) {
      // الشخصية كاملة من الراس للرجل داخل الدائرة
      const s = Math.min((size - 60) / img.width, (size - 60) / img.height);
      const w = img.width * s;
      const h = img.height * s;
      g.drawImage(img, (size - w) / 2, (size - h) / 2 + 10, w, h);
    }
    g.restore();
    g.lineWidth = 22;
    g.strokeStyle = ring;
    g.beginPath();
    g.arc(size / 2, size / 2, size / 2 - 12, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 6;
    g.strokeStyle = "#ffd75e";
    g.beginPath();
    g.arc(size / 2, size / 2, size / 2 - 26, 0, Math.PI * 2);
    g.stroke();
    tex.needsUpdate = true;
  };
  draw();
  const img = new Image();
  img.onload = () => draw(img);
  img.src = url;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  return sprite;
}

export function textSprite(text: string, bg: string) {
  const c = document.createElement("canvas");
  const g = c.getContext("2d")!;
  const font = "bold 64px 'IBM Plex Sans Arabic', system-ui, sans-serif";
  g.font = font;
  const w = Math.ceil(g.measureText(text).width) + 80;
  c.width = w;
  c.height = 120;
  g.font = font;
  g.fillStyle = bg;
  g.beginPath();
  g.roundRect(0, 0, w, 120, 60);
  g.fill();
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.direction = "rtl";
  g.fillText(text, w / 2, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sprite.scale.set((w / 120) * 0.7, 0.7, 1);
  return sprite;
}

export function makeRenderer(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return renderer;
}

export function disposeScene(scene: THREE.Scene) {
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    for (const mat of mats) {
      const mm = mat as THREE.MeshStandardMaterial;
      mm.map?.dispose();
      mm.dispose();
    }
  });
}
