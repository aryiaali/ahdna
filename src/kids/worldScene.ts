// العالم ثلاثي الأبعاد: كربلاء (حرم الحسين، بين الحرمين، حرم العباس) والنجف (حرم أمير المؤمنين وبرج الساعة)
// الطفل يمشي باللمس أو الأسهم، يسحب الشاشة حتى يلف الكاميرا، والمساعد يمشي وياه

import * as THREE from "three";
import { balloon, cloud, disposeScene, lantern, makeRenderer, palm, portraitSprite, skyTexture, star, textSprite } from "./bits";
import { PLACES, STATIONS, type Gender, type PlaceId } from "./data";
import { addEnvironment, cityBlocks, marbleTexture, pigeons, sahn, shinyGold, shrineBuilding, type Box } from "./shrines";

type Opts = {
  place: PlaceId;
  gender: Gender;
  helperImg: string;
  helperColor: string;
  name: string;
  onStation: (id: string) => void;
  onStar: () => void;
};

type Rect = { minX: number; maxX: number; minZ: number; maxZ: number };
type Circle = { x: number; z: number; r: number };

type Built = {
  boxes: Box[];
  circles: Circle[];
  bounds: Rect;
  starArea: Rect;
  domes: THREE.Vector3[];
  flags: THREE.Mesh[];
};

/* ───── الطفل والخيمة ───── */

function kidModel(gender: Gender) {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xf6d2b8, roughness: 0.7 });
  const robe = new THREE.MeshStandardMaterial({ color: 0x1d1d22, roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 1.4, 20), robe);
  body.position.y = 0.75;
  g.add(body);
  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.07, 8, 24), new THREE.MeshStandardMaterial({ color: 0xb3122e, roughness: 0.6 }));
  sash.position.y = 1.0;
  sash.rotation.set(Math.PI / 2 - 0.5, 0, 0);
  g.add(sash);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 18), skin);
  head.position.y = 1.78;
  g.add(head);
  for (const x of [-0.14, 0.14]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: 0x2a1c12 }));
    eye.position.set(x, 1.82, 0.38);
    g.add(eye);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 6, 12, Math.PI), new THREE.MeshBasicMaterial({ color: 0xc0566a }));
  smile.position.set(0, 1.66, 0.4);
  smile.rotation.z = Math.PI;
  g.add(smile);

  if (gender === "boy") {
    const green = new THREE.MeshStandardMaterial({ color: 0x1f8a4c, roughness: 0.6 });
    const turban = new THREE.Mesh(new THREE.SphereGeometry(0.47, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), green);
    turban.position.y = 1.86;
    turban.scale.y = 1.1;
    g.add(turban);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.07, 8, 24), shinyGold());
    band.position.y = 1.95;
    band.rotation.x = Math.PI / 2 - 0.15;
    g.add(band);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.8, 0.06), green);
    tail.position.set(-0.3, 1.45, -0.3);
    tail.rotation.z = 0.2;
    g.add(tail);
  } else {
    const hijabMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1e, roughness: 0.8 });
    const hijab = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.62), hijabMat);
    hijab.position.set(0, 1.8, -0.04);
    g.add(hijab);
    const drape = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.8, 24, 1, true), hijabMat);
    drape.position.y = 1.35;
    g.add(drape);
  }
  g.traverse((o) => (o.castShadow = true));
  return g;
}

function tent(color: number) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
  const white = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.7, side: THREE.DoubleSide });
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.6, 8), mat);
  roof.position.y = 3;
  g.add(roof);
  const cloth = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 2.2, 8, 1, true), white);
  cloth.position.y = 1.1;
  g.add(cloth);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.8), mat);
  door.position.set(0, 0.9, 2.0);
  g.add(door);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), shinyGold());
  knob.position.y = 3.9;
  g.add(knob);
  g.traverse((o) => (o.castShadow = true));
  return g;
}

function glowRing(color: number) {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.4, 2.7, 48),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6 }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  return ring;
}

function lampPost(scene: THREE.Scene, x: number, z: number, color: number) {
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 3, 8), shinyGold());
  post.position.set(x, 1.5, z);
  post.castShadow = true;
  scene.add(post);
  const l = lantern(color);
  l.position.set(x, 3.3, z);
  l.scale.setScalar(0.8);
  scene.add(l);
  return l;
}

/* ───── الأماكن ───── */

// صحن وحرم بمكان (cx,cz)، والباب يطالع +z أو -z
function holyPlace(
  scene: THREE.Scene,
  out: Built,
  o: { cx: number; cz: number; facing: 1 | -1; sahnW: number; sahnD: number; gate: number; size: number; dome: "karbala" | "najaf"; text: string; flag: number; clock?: boolean; shrineZ: number },
) {
  const rot = o.facing === 1 ? 0 : Math.PI;
  const s = sahn(o.sahnW, o.sahnD, o.gate, { clock: o.clock });
  s.group.position.set(o.cx, 0, o.cz);
  s.group.rotation.y = rot;
  scene.add(s.group);
  for (const b of s.boxes) out.boxes.push({ x: o.cx + b.x * o.facing, z: o.cz + b.z * o.facing, hw: b.hw, hd: b.hd });

  const sh = shrineBuilding({ size: o.size, dome: o.dome, text: o.text, flag: o.flag });
  const sz = o.cz + o.shrineZ * o.facing;
  sh.position.set(o.cx, 0, sz);
  sh.rotation.y = rot;
  scene.add(sh);
  out.boxes.push({ x: o.cx, z: sz + 0.5 * o.facing, hw: o.size / 2 + 0.2, hd: o.size / 2 + 1 });
  const iw = o.size * 0.55;
  for (const x of [-1, 1]) out.circles.push({ x: o.cx + x * (iw / 2 + o.size * 0.08), z: sz + (o.size / 2 + 0.4) * o.facing, r: 1.2 });
  out.domes.push(new THREE.Vector3(o.cx, 0, sz));
  out.flags.push(sh.getObjectByName("flag") as THREE.Mesh);
}

function floor(scene: THREE.Scene, r: Rect, tint?: string) {
  const w = r.maxX - r.minX;
  const d = r.maxZ - r.minZ;
  const t = marbleTexture(tint);
  t.repeat.set(w / 3, d / 3);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 }));
  m.rotation.x = -Math.PI / 2;
  m.position.set((r.minX + r.maxX) / 2, 0.02, (r.minZ + r.maxZ) / 2);
  m.receiveShadow = true;
  scene.add(m);
}

function citySpots(bounds: Rect, pad: number) {
  const spots: { x: number; z: number; w: number; d: number }[] = [];
  let k = 0;
  const rnd = () => ((Math.sin(++k * 12.9898) * 43758.5453) % 1 + 1) % 1;
  for (let z = bounds.minZ - 14; z <= bounds.maxZ + 30; z += 6.5) {
    for (const side of [-1, 1]) {
      for (let row = 0; row < 3; row++) {
        const x = side * (bounds.maxX + pad + row * 7 + rnd() * 1.5);
        spots.push({ x, z: z + rnd() * 2, w: 4.5 + rnd() * 2, d: 4.5 + rnd() * 1.5 });
      }
    }
  }
  for (let x = bounds.minX - 6; x <= bounds.maxX + 6; x += 7)
    for (const zEdge of [bounds.minZ - pad, bounds.maxZ + pad + 22])
      for (let row = 0; row < 2; row++) spots.push({ x: x + rnd() * 2, z: zEdge + Math.sign(zEdge) * row * 7, w: 5 + rnd() * 1.5, d: 5 });
  return spots;
}

function buildKarbala(scene: THREE.Scene, lanterns: THREE.Group[]): Built {
  const out: Built = {
    boxes: [],
    circles: [],
    bounds: { minX: -15.5, maxX: 15.5, minZ: -46, maxZ: 44.5 },
    starArea: { minX: -14, maxX: 14, minZ: -19, maxZ: 21 },
    domes: [],
    flags: [],
  };
  // بين الحرمين
  floor(scene, { minX: -16, maxX: 16, minZ: -21, maxZ: 23 }, "#f0e4cc");
  holyPlace(scene, out, { cx: 0, cz: -34, facing: 1, sahnW: 30, sahnD: 26, gate: 7, size: 12, dome: "karbala", text: "يا حسين", flag: 0xc0122c, shrineZ: -2 });
  holyPlace(scene, out, { cx: 0, cz: 34, facing: -1, sahnW: 26, sahnD: 22, gate: 7, size: 10, dome: "karbala", text: "يا أبا الفضل العباس", flag: 0x1f8a4c, shrineZ: -2 });

  // ممشى أخضر بالنص وفوانيس ونخيل على الجانبين
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 42), new THREE.MeshStandardMaterial({ color: 0x2e9e5b, roughness: 0.9 }));
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(0, 0.04, 1);
  carpet.receiveShadow = true;
  scene.add(carpet);
  for (let z = -17; z <= 19; z += 6) {
    lanterns.push(lampPost(scene, -3.2, z, [0xffb347, 0x7ee8a2, 0xff8fb1][Math.abs(z) % 3]));
    lanterns.push(lampPost(scene, 3.2, z, [0x8fd3ff, 0xffe27a, 0xffb347][Math.abs(z) % 3]));
    out.circles.push({ x: -3.2, z, r: 0.3 }, { x: 3.2, z, r: 0.3 });
  }
  for (let z = -16; z <= 20; z += 9) {
    for (const x of [-14.5, 14.5]) {
      const p = palm();
      p.position.set(x, 0, z);
      p.scale.setScalar(1.3);
      p.traverse((o) => (o.castShadow = true));
      scene.add(p);
      out.circles.push({ x, z, r: 0.5 });
    }
  }
  scene.add(cityBlocks(citySpots(out.bounds, 5)));
  return out;
}

function buildNajaf(scene: THREE.Scene, lanterns: THREE.Group[]): Built {
  const out: Built = {
    boxes: [],
    circles: [],
    bounds: { minX: -17.5, maxX: 17.5, minZ: -34, maxZ: 27 },
    starArea: { minX: -15, maxX: 15, minZ: -3, maxZ: 25 },
    domes: [],
    flags: [],
  };
  floor(scene, { minX: -18, maxX: 18, minZ: -5, maxZ: 28 }, "#efe2c8");
  holyPlace(scene, out, { cx: 0, cz: -20, facing: 1, sahnW: 36, sahnD: 30, gate: 8, size: 13, dome: "najaf", text: "يا علي", flag: 0x1f8a4c, clock: true, shrineZ: -2.5 });

  // نافورة بالساحة
  const marble = new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.35 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2, 0.6, 32), marble);
  base.position.set(0, 0.3, 10);
  base.castShadow = true;
  scene.add(base);
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(1.6, 32),
    new THREE.MeshStandardMaterial({ color: 0x4fc3f7, roughness: 0.1, emissive: 0x0b5d8a, emissiveIntensity: 0.3 }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0.61, 10);
  scene.add(water);
  out.circles.push({ x: 0, z: 10, r: 2.1 });

  for (const [x, z] of [[-15, 0], [15, 0], [-15, 12], [15, 12], [-15, 24], [15, 24]] as const) {
    const p = palm();
    p.position.set(x, 0, z);
    p.scale.setScalar(1.3);
    p.traverse((o) => (o.castShadow = true));
    scene.add(p);
    out.circles.push({ x, z, r: 0.5 });
  }
  for (const [i, [x, z]] of ([[-5, 1], [5, 1], [-5, 21], [5, 21], [-13, 6], [13, 6], [-13, 18], [13, 18]] as const).entries()) {
    lanterns.push(lampPost(scene, x, z, [0xffb347, 0x7ee8a2, 0xff8fb1, 0x8fd3ff][i % 4]));
    out.circles.push({ x, z, r: 0.3 });
  }
  scene.add(cityBlocks(citySpots(out.bounds, 5)));
  return out;
}

/* ───── العالم ───── */

export function startWorld(canvas: HTMLCanvasElement, opts: Opts) {
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  scene.background = skyTexture("#56b4ff", "#b9e4ff", "#fff1d2");
  scene.fog = new THREE.Fog(0xfff1d2, 45, 120);
  addEnvironment(renderer, scene);

  const camera = new THREE.PerspectiveCamera(56, 1, 0.1, 300);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9c49a, 0.6));
  const sun = new THREE.DirectionalLight(0xfff0c8, 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera as THREE.OrthographicCamera;
  sc.left = -32;
  sc.right = 32;
  sc.top = 32;
  sc.bottom = -32;
  sc.far = 120;
  sun.shadow.bias = -0.0005;
  scene.add(sun, sun.target);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0xe6d3ac, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const lanterns: THREE.Group[] = [];
  const built = opts.place === "najaf" ? buildNajaf(scene, lanterns) : buildKarbala(scene, lanterns);
  const birds = built.domes.map((d) => {
    const p = pigeons(d, 10);
    scene.add(p.group);
    return p;
  });

  // المحطات
  const stations = STATIONS.filter((s) => s.place === opts.place);
  const rings: THREE.Mesh[] = [];
  const tents: { id: string; g: THREE.Group }[] = [];
  for (const s of stations) {
    const g = new THREE.Group();
    g.position.set(s.x, 0, s.z);
    const label = textSprite(`${s.emoji} ${s.title}`, `#${s.color.toString(16).padStart(6, "0")}`);
    const ring = glowRing(s.color);
    rings.push(ring);
    g.add(ring);
    if (s.kind === "salam") {
      const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), new THREE.MeshStandardMaterial({ color: 0x1f8a4c, roughness: 0.9 }));
      rug.rotation.x = -Math.PI / 2;
      rug.position.y = 0.05;
      g.add(rug);
      label.position.y = 3.2;
    } else {
      const t = tent(s.color);
      t.rotation.y = s.x > 0 ? -Math.PI / 2 : Math.PI / 2;
      g.add(t);
      label.position.y = 5;
      built.circles.push({ x: s.x, z: s.z, r: 2.1 });
    }
    g.add(label);
    scene.add(g);
    tents.push({ id: s.id, g });
  }

  // زينة السما
  const clouds: THREE.Group[] = [];
  for (let i = 0; i < 9; i++) {
    const c = cloud();
    c.position.set(-60 + i * 15, 26 + Math.random() * 8, -40 + Math.random() * 80);
    c.scale.setScalar(2 + Math.random() * 1.5);
    scene.add(c);
    clouds.push(c);
  }
  const balloons: THREE.Group[] = [];
  for (let i = 0; i < 8; i++) {
    const b = balloon(i);
    const a = built.starArea;
    b.position.set(a.minX + Math.random() * (a.maxX - a.minX), 9 + Math.random() * 14, a.minZ + Math.random() * (a.maxZ - a.minZ));
    scene.add(b);
    balloons.push(b);
  }

  // التصادم: جدران الصحن، الحرم، المنائر، الخيام…
  const R = 0.55;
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

  // نجوم ذهبية
  const pickups: THREE.Mesh[] = [];
  const placeStar = (s: THREE.Mesh) => {
    const a = built.starArea;
    for (let tries = 0; tries < 50; tries++) {
      const x = a.minX + Math.random() * (a.maxX - a.minX);
      const z = a.minZ + Math.random() * (a.maxZ - a.minZ);
      if (blocked(x, z) || stations.some((st) => Math.hypot(x - st.x, z - st.z) < 3.5)) continue;
      s.position.set(x, 1, z);
      return;
    }
  };
  for (let i = 0; i < 9; i++) {
    const s = star();
    s.scale.setScalar(1.1);
    s.castShadow = true;
    placeStar(s);
    scene.add(s);
    pickups.push(s);
  }
  const sparkles: { m: THREE.Mesh; life: number; v: THREE.Vector3 }[] = [];
  const burst = (at: THREE.Vector3) => {
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), new THREE.MeshBasicMaterial({ color: [0xffd23f, 0xffffff, 0xff8fb1][i % 3] }));
      m.position.copy(at);
      scene.add(m);
      sparkles.push({ m, life: 1, v: new THREE.Vector3((Math.random() - 0.5) * 4, 2 + Math.random() * 3, (Math.random() - 0.5) * 4) });
    }
  };

  // الطفل والمساعد
  const kid = kidModel(opts.gender);
  const [sx, sz] = PLACES[opts.place].spawn;
  kid.position.set(sx, 0, sz);
  kid.rotation.y = Math.PI;
  scene.add(kid);
  const nameTag = textSprite(opts.name, opts.gender === "boy" ? "#1f8a4c" : "#d9467a");
  nameTag.scale.multiplyScalar(0.7);
  nameTag.position.y = 2.75;
  kid.add(nameTag);

  const helper = portraitSprite(opts.helperImg, opts.helperColor);
  helper.scale.set(2, 2, 1);
  helper.position.set(sx + 1.8, 2, sz + 0.5);
  scene.add(helper);
  const helperShadow = new THREE.Mesh(new THREE.CircleGeometry(0.6, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18 }));
  helperShadow.rotation.x = -Math.PI / 2;
  helperShadow.position.y = 0.05;
  scene.add(helperShadow);

  const marker = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.5, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }));
  marker.rotation.x = -Math.PI / 2;
  marker.position.y = 0.07;
  scene.add(marker);

  // اللمس: ضغطة = امشِ لهناك، سحب = لف الكاميرا
  const target = kid.position.clone();
  let camYaw = 0;
  let manualUntil = 0;
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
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
    if (!d || d.dragging) return;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    for (const t of tents) {
      if (raycaster.intersectObject(t.g, true).length) {
        const st = stations.find((s) => s.id === t.id)!;
        const v = new THREE.Vector3(kid.position.x - st.x, 0, kid.position.z - st.z).setLength(2.2);
        target.set(st.x + v.x, 0, st.z + v.z);
        showMarker();
        return;
      }
    }
    const hit = raycaster.intersectObject(ground)[0];
    if (hit) {
      target.set(hit.point.x, 0, hit.point.z);
      showMarker();
    }
  };
  let markerT = 0;
  const showMarker = () => {
    marker.position.set(target.x, 0.07, target.z);
    markerT = 1;
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);

  const keys = new Set<string>();
  const kd = (e: KeyboardEvent) => keys.add(e.key.toLowerCase());
  const ku = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
  window.addEventListener("keydown", kd);
  window.addEventListener("keyup", ku);

  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener("resize", resize);

  let nearStation: string | null = null;
  let paused = false;
  const clock = new THREE.Clock();
  let last = 0;
  let raf = 0;
  const sunOffset = new THREE.Vector3(18, 30, 12);

  const loop = () => {
    raf = requestAnimationFrame(loop);
    const t = clock.getElapsedTime();
    const dt = Math.min(t - last, 0.05);
    last = t;

    // الأسهم: قدّام = بعيد عن الكاميرا
    const fwd = (keys.has("arrowup") || keys.has("w") ? 1 : 0) - (keys.has("arrowdown") || keys.has("s") ? 1 : 0);
    const turn = (keys.has("arrowright") || keys.has("d") ? 1 : 0) - (keys.has("arrowleft") || keys.has("a") ? 1 : 0);
    if (!paused && (fwd || turn)) {
      const f = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw));
      const rgt = new THREE.Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw));
      const dir = f.multiplyScalar(fwd).add(rgt.multiplyScalar(turn)).setLength(1.5);
      target.copy(kid.position).setY(0).add(dir);
    }

    const to = new THREE.Vector3(target.x - kid.position.x, 0, target.z - kid.position.z);
    const dist = to.length();
    let walking = !paused && dist > 0.1;
    if (walking) {
      to.normalize();
      const before = kid.position.clone().setY(0);
      const next = collide(before.clone().addScaledVector(to, Math.min(dist, 6.5 * dt)));
      // لو انحصر بجدار يوقف بدل ما يدفّ بمكانه
      if (next.distanceTo(before) < 0.2 * 6.5 * dt) {
        target.copy(before);
        walking = false;
      }
      kid.position.x = next.x;
      kid.position.z = next.z;
      const ang = Math.atan2(to.x, to.z);
      let d = ang - kid.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      kid.rotation.y += d * Math.min(1, 12 * dt);
      // الكاميرا تلف بهدوء ورا الطفل لو ما لفّها هو بنفسه
      if (performance.now() > manualUntil) {
        let cd = kid.rotation.y + Math.PI - camYaw;
        cd = Math.atan2(Math.sin(cd), Math.cos(cd));
        camYaw += cd * Math.min(1, 0.9 * dt);
      }
    }
    kid.position.y = walking ? Math.abs(Math.sin(t * 12)) * 0.15 : Math.sin(t * 2) * 0.03;
    kid.rotation.z = walking ? Math.sin(t * 12) * 0.06 : 0;

    // المساعد على جنب الطفل
    const side = new THREE.Vector3(Math.cos(kid.rotation.y), 0, -Math.sin(kid.rotation.y));
    const back = new THREE.Vector3(-Math.sin(kid.rotation.y), 0, -Math.cos(kid.rotation.y));
    const want = kid.position.clone().addScaledVector(side, 1.7).addScaledVector(back, 0.8);
    helper.position.x += (want.x - helper.position.x) * Math.min(1, 3 * dt);
    helper.position.z += (want.z - helper.position.z) * Math.min(1, 3 * dt);
    helper.position.y = 2 + Math.sin(t * 2.2) * 0.15;
    helperShadow.position.x = helper.position.x;
    helperShadow.position.z = helper.position.z;

    for (const s of pickups) {
      s.rotation.y = t * 2;
      s.position.y = 1 + Math.sin(t * 3 + s.position.x) * 0.2;
      if (Math.hypot(s.position.x - kid.position.x, s.position.z - kid.position.z) < 1.1) {
        burst(s.position);
        placeStar(s);
        opts.onStar();
      }
    }
    for (let i = sparkles.length - 1; i >= 0; i--) {
      const sp = sparkles[i];
      sp.life -= dt * 1.4;
      sp.v.y -= 6 * dt;
      sp.m.position.addScaledVector(sp.v, dt);
      sp.m.scale.setScalar(Math.max(0.01, sp.life));
      if (sp.life <= 0) {
        scene.remove(sp.m);
        sp.m.geometry.dispose();
        (sp.m.material as THREE.Material).dispose();
        sparkles.splice(i, 1);
      }
    }

    let near: string | null = null;
    for (const tt of tents) if (Math.hypot(tt.g.position.x - kid.position.x, tt.g.position.z - kid.position.z) < 3) near = tt.id;
    const pulse = 1 + Math.sin(t * 3) * 0.06;
    for (const r of rings) r.scale.set(pulse, pulse, 1);
    if (near !== nearStation) {
      nearStation = near;
      if (near && !paused) opts.onStation(near);
    }

    for (const b of birds) b.update(t, dt);
    for (const [i, l] of lanterns.entries()) l.rotation.y = t * 0.6 + i;
    for (const c of clouds) {
      c.position.x += dt * 0.8;
      if (c.position.x > 70) c.position.x = -70;
    }
    for (const [i, b] of balloons.entries()) {
      b.position.y += dt * 0.7;
      b.rotation.z = Math.sin(t + i) * 0.15;
      if (b.position.y > 30) b.position.y = 9;
    }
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

    sun.position.copy(kid.position).add(sunOffset);
    sun.target.position.copy(kid.position);

    // الكاميرا ورا الطفل وترفع نظرها شوي حتى تبين القباب الذهبية
    const portrait = camera.aspect < 1;
    const dist2 = portrait ? 19 : 16;
    const height = portrait ? 11 : 9;
    const camTo = new THREE.Vector3(kid.position.x + Math.sin(camYaw) * dist2, height, kid.position.z + Math.cos(camYaw) * dist2);
    camera.position.lerp(camTo, Math.min(1, 4 * dt));
    camera.lookAt(kid.position.x - Math.sin(camYaw) * 6, portrait ? 4.5 : 5, kid.position.z - Math.cos(camYaw) * 6);
    renderer.render(scene, camera);
  };
  camera.position.set(sx, 20, sz + 26);
  loop();

  return {
    setPaused(p: boolean) {
      paused = p;
      if (p) target.copy(kid.position).setY(0);
    },
    stepBack(id: string) {
      const st = stations.find((s) => s.id === id);
      if (!st) return;
      const v = new THREE.Vector3(kid.position.x - st.x, 0, kid.position.z - st.z);
      if (v.lengthSq() < 0.01) v.set(0, 0, 1);
      v.setLength(4.3);
      target.set(st.x + v.x, 0, st.z + v.z);
    },
    dispose() {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
      window.removeEventListener("resize", resize);
      disposeScene(scene);
      scene.environment?.dispose();
      renderer.dispose();
    },
  };
}

export type World = ReturnType<typeof startWorld>;
