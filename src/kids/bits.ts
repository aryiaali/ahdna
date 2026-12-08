// قطع ثلاثية الأبعاد مشتركة: فوانيس، نجوم، نخيل، الشخصية المقصوصة، واللافتات

import * as THREE from "three";

const toon = (color: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...extra });

const gold = () => new THREE.MeshStandardMaterial({ color: 0xf7c14d, metalness: 1, roughness: 0.22 });

export function lantern(color = 0xffb347) {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.28, 0.6, 6),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2.6, transparent: true, opacity: 0.95 }),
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

// الشخصية المقصوصة (بدون خلفية) واقفة بالعالم: رجولها على الأرض ودايماً تطالع الكاميرا
export function cutoutSprite(url: string, height: number) {
  const tex = new THREE.TextureLoader().load(url, (t) => {
    const img = t.image as HTMLImageElement;
    sprite.scale.set((img.width / img.height) * height, height, 1);
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, alphaTest: 0.35 }));
  sprite.center.set(0.5, 0);
  sprite.scale.set(height * 0.45, height, 1);
  return sprite;
}

function fontFamily(v: string, fallback: string) {
  const f = getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  return f || fallback;
}

// لافتة أنيقة: بطاقة بيضا، نقطة ملوّنة، وسهم صغير تحت
export function label(text: string, color: string, sub?: string) {
  const c = document.createElement("canvas");
  const g = c.getContext("2d")!;
  const plex = fontFamily("--font-plex", "system-ui, sans-serif");
  const big = `600 56px ${plex}`;
  const small = `500 34px ${plex}`;
  g.font = big;
  let w = g.measureText(text).width;
  if (sub) {
    g.font = small;
    w = Math.max(w, g.measureText(sub).width);
  }
  const W = Math.ceil(w) + 150;
  const H = sub ? 168 : 120;
  c.width = W;
  c.height = H + 24;
  const draw = () => {
    g.clearRect(0, 0, c.width, c.height);
    g.shadowColor = "rgba(40,25,5,.25)";
    g.shadowBlur = 14;
    g.shadowOffsetY = 4;
    g.fillStyle = "rgba(255,252,245,.96)";
    g.beginPath();
    g.roundRect(8, 6, W - 16, H - 12, 40);
    g.fill();
    g.beginPath();
    g.moveTo(W / 2 - 16, H - 7);
    g.lineTo(W / 2, H + 14);
    g.lineTo(W / 2 + 16, H - 7);
    g.fill();
    g.shadowColor = "transparent";
    g.fillStyle = color;
    g.beginPath();
    g.arc(W - 52, sub ? 62 : H / 2, 16, 0, Math.PI * 2);
    g.fill();
    g.direction = "rtl";
    g.textAlign = "right";
    g.textBaseline = "middle";
    g.fillStyle = "#2b2114";
    g.font = big;
    g.fillText(text, W - 84, sub ? 62 : H / 2 + 2);
    if (sub) {
      g.font = small;
      g.fillStyle = "#8a7557";
      g.fillText(sub, W - 84, 118);
    }
    tex.needsUpdate = true;
  };
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  draw();
  document.fonts?.ready.then(draw);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, fog: false }));
  sprite.center.set(0.5, 0);
  const k = 0.0105;
  sprite.scale.set(c.width * k, c.height * k, 1);
  sprite.renderOrder = 10;
  return sprite;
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
