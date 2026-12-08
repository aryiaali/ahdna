// العالم ثلاثي الأبعاد: ساحة الحرم، خيام المحطات، نجوم تنجمع، والطفل يمشي باللمس والمساعد يمشي وياه

import * as THREE from "three";
import { balloon, cloud, disposeScene, gold, lantern, makeRenderer, palm, portraitSprite, shrine, skyTexture, star, textSprite } from "./bits";
import { STATIONS, type Gender } from "./data";

type Opts = {
  gender: Gender;
  helperImg: string;
  helperColor: string;
  name: string;
  onStation: (id: string) => void;
  onStar: () => void;
};

const SHRINE = new THREE.Vector3(0, 0, -22);
const WORLD_R = 26;

function kidModel(gender: Gender) {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xf6d2b8, roughness: 0.7 });
  const robe = new THREE.MeshStandardMaterial({ color: 0x1d1d22, roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 1.4, 20), robe);
  body.position.y = 0.75;
  g.add(body);
  // وشاح أحمر وأسود مثل وشاح علي الأكبر
  const sash = new THREE.Mesh(
    new THREE.TorusGeometry(0.5, 0.07, 8, 24),
    new THREE.MeshStandardMaterial({ color: 0xb3122e, roughness: 0.6 }),
  );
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
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.1, 0.022, 6, 12, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0xc0566a }),
  );
  smile.position.set(0, 1.66, 0.4);
  smile.rotation.z = Math.PI;
  g.add(smile);

  if (gender === "boy") {
    const green = new THREE.MeshStandardMaterial({ color: 0x1f8a4c, roughness: 0.6 });
    const turban = new THREE.Mesh(new THREE.SphereGeometry(0.47, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), green);
    turban.position.y = 1.86;
    turban.scale.y = 1.1;
    g.add(turban);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.07, 8, 24), gold());
    band.position.y = 1.95;
    band.rotation.x = Math.PI / 2 - 0.15;
    g.add(band);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.8, 0.06), green);
    tail.position.set(-0.3, 1.45, -0.3);
    tail.rotation.z = 0.2;
    g.add(tail);
  } else {
    const hijabMat = new THREE.MeshStandardMaterial({ color: 0x1f7a4a, roughness: 0.7 });
    const hijab = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.62), hijabMat);
    hijab.position.set(0, 1.8, -0.04);
    g.add(hijab);
    const drape = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.8, 24, 1, true), hijabMat);
    drape.position.y = 1.35;
    g.add(drape);
    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.035, 8, 24, Math.PI * 1.2), gold());
    trim.position.set(0, 1.84, 0.12);
    trim.rotation.set(0.2, 0, -0.1 * Math.PI);
    g.add(trim);
  }
  g.traverse((o) => (o.castShadow = true));
  return g;
}

function tent(color: number) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
  const white = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.7 });
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.6, 8), mat);
  roof.position.y = 3;
  g.add(roof);
  const cloth = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 2.2, 8, 1, true), white);
  cloth.position.y = 1.1;
  (cloth.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  g.add(cloth);
  // فتحة الخيمة
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.8), mat);
  door.position.set(0, 0.9, 2.0);
  g.add(door);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), gold());
  knob.position.y = 3.9;
  g.add(knob);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.4, 2.7, 48),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55 }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  ring.name = "ring";
  g.add(ring);
  g.traverse((o) => {
    if (o.name !== "ring") o.castShadow = true;
  });
  return g;
}

export function startWorld(canvas: HTMLCanvasElement, opts: Opts) {
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  scene.background = skyTexture("#5fb8ff", "#bfe6ff", "#fff4d6");
  scene.fog = new THREE.Fog(0xfff4d6, 35, 80);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x8fd16a, 1.5));
  const sun = new THREE.DirectionalLight(0xfff0c8, 2.6);
  sun.position.set(12, 20, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera as THREE.OrthographicCamera;
  sc.left = -30;
  sc.right = 30;
  sc.top = 30;
  sc.bottom = -30;
  scene.add(sun);

  // الأرض: عشب أخضر، وساحة رخام بالوسط، وممرات للمحطات
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(60, 64),
    new THREE.MeshStandardMaterial({ color: 0x8ad86a, roughness: 0.95 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const marble = new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.35 });
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(5, 48), marble);
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.02;
  plaza.receiveShadow = true;
  scene.add(plaza);
  const fountainBase = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, 0.5, 32), marble);
  fountainBase.position.y = 0.25;
  fountainBase.castShadow = true;
  scene.add(fountainBase);
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(1.45, 32),
    new THREE.MeshStandardMaterial({ color: 0x4fc3f7, roughness: 0.1, metalness: 0.2, emissive: 0x0b5d8a, emissiveIntensity: 0.3 }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.51;
  scene.add(water);
  const spout = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.8 }),
  );
  spout.position.y = 0.9;
  scene.add(spout);

  const pathMat = new THREE.MeshStandardMaterial({ color: 0xf2dcae, roughness: 0.9 });
  const pathTo = (x: number, z: number) => {
    const len = Math.hypot(x, z);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.8, len), pathMat);
    p.rotation.x = -Math.PI / 2;
    p.rotation.z = Math.atan2(x, z);
    p.position.set(x / 2, 0.015, z / 2);
    p.receiveShadow = true;
    scene.add(p);
  };
  for (const s of STATIONS) pathTo(s.x, s.z);
  pathTo(SHRINE.x, SHRINE.z + 4);

  const holy = shrine();
  holy.position.copy(SHRINE);
  holy.traverse((o) => (o.castShadow = true));
  scene.add(holy);
  const flag = holy.getObjectByName("flag") as THREE.Mesh;

  // المحطات
  const tents: { id: string; g: THREE.Group; ring: THREE.Mesh }[] = [];
  for (const s of STATIONS) {
    const label = textSprite(`${s.emoji} ${s.title}`, `#${s.color.toString(16).padStart(6, "0")}`);
    if (s.kind === "salam") {
      // محطة السلام عند باب الحرم: بدل الخيمة سجادة خضراء وحلقة
      const g = new THREE.Group();
      const rug = new THREE.Mesh(new THREE.PlaneGeometry(3, 2), new THREE.MeshStandardMaterial({ color: 0x1f8a4c }));
      rug.rotation.x = -Math.PI / 2;
      rug.position.y = 0.03;
      g.add(rug);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(2.4, 2.7, 48),
        new THREE.MeshBasicMaterial({ color: s.color, transparent: true, opacity: 0.55 }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.04;
      g.add(ring);
      label.position.set(0, 3, 0);
      g.add(label);
      g.position.set(s.x, 0, s.z);
      scene.add(g);
      tents.push({ id: s.id, g, ring });
      continue;
    }
    const g = tent(s.color);
    g.position.set(s.x, 0, s.z);
    g.lookAt(0, 0, 0);
    label.position.set(0, 5, 0);
    g.add(label);
    scene.add(g);
    tents.push({ id: s.id, g, ring: g.getObjectByName("ring") as THREE.Mesh });
  }

  // نخيل حوالين الساحة
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.2;
    const p = palm();
    p.position.set(Math.cos(a) * 22, 0, Math.sin(a) * 22);
    p.scale.setScalar(1.2 + (i % 3) * 0.15);
    p.traverse((o) => (o.castShadow = true));
    scene.add(p);
  }

  // فوانيس معلّقة على أعمدة حول الساحة
  const lanterns: THREE.Group[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.6, 8), gold());
    post.position.set(Math.cos(a) * 6.5, 1.3, Math.sin(a) * 6.5);
    scene.add(post);
    const l = lantern([0xffb347, 0x7ee8a2, 0xff8fb1, 0x8fd3ff][i % 4]);
    l.position.set(Math.cos(a) * 6.5, 2.95, Math.sin(a) * 6.5);
    l.scale.setScalar(0.8);
    scene.add(l);
    lanterns.push(l);
  }

  const clouds: THREE.Group[] = [];
  for (let i = 0; i < 8; i++) {
    const c = cloud();
    c.position.set(-40 + i * 11, 16 + Math.random() * 6, -30 + Math.random() * 20);
    c.scale.setScalar(1.3 + Math.random());
    scene.add(c);
    clouds.push(c);
  }
  const balloons: THREE.Group[] = [];
  for (let i = 0; i < 10; i++) {
    const b = balloon(i);
    const a = Math.random() * Math.PI * 2;
    b.position.set(Math.cos(a) * 15, 4 + Math.random() * 10, Math.sin(a) * 15);
    scene.add(b);
    balloons.push(b);
  }

  // نجوم ذهبية ينجمعها الطفل
  const pickups: THREE.Mesh[] = [];
  const placeStar = (s: THREE.Mesh) => {
    for (;;) {
      const a = Math.random() * Math.PI * 2;
      const r = 4 + Math.random() * 16;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (Math.hypot(x - SHRINE.x, z - SHRINE.z) < 7) continue;
      if (STATIONS.some((st) => Math.hypot(x - st.x, z - st.z) < 3)) continue;
      s.position.set(x, 1, z);
      return;
    }
  };
  for (let i = 0; i < 8; i++) {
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
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 6, 4),
        new THREE.MeshBasicMaterial({ color: [0xffd23f, 0xffffff, 0xff8fb1][i % 3] }),
      );
      m.position.copy(at);
      scene.add(m);
      sparkles.push({ m, life: 1, v: new THREE.Vector3((Math.random() - 0.5) * 4, 2 + Math.random() * 3, (Math.random() - 0.5) * 4) });
    }
  };

  // الطفل والمساعد
  const kid = kidModel(opts.gender);
  kid.position.set(0, 0, 8);
  kid.rotation.y = Math.PI;
  scene.add(kid);
  const nameTag = textSprite(opts.name, opts.gender === "boy" ? "#1f8a4c" : "#d9467a");
  nameTag.scale.multiplyScalar(0.7);
  nameTag.position.y = 2.75;
  kid.add(nameTag);

  const helper = portraitSprite(opts.helperImg, opts.helperColor);
  helper.scale.set(2, 2, 1);
  helper.position.set(1.8, 2, 8.5);
  scene.add(helper);
  const helperShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.6, 24),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18 }),
  );
  helperShadow.rotation.x = -Math.PI / 2;
  helperShadow.position.y = 0.03;
  scene.add(helperShadow);

  const marker = new THREE.Mesh(
    new THREE.RingGeometry(0.35, 0.5, 32),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }),
  );
  marker.rotation.x = -Math.PI / 2;
  marker.position.y = 0.05;
  scene.add(marker);

  // الحركة: لمس/ضغط على الأرض، أو الأسهم/WASD
  const target = kid.position.clone();
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let downAt: { x: number; y: number } | null = null;
  const onDown = (e: PointerEvent) => (downAt = { x: e.clientX, y: e.clientY });
  const onUp = (e: PointerEvent) => {
    if (!downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 12) return;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    // ضغطة على خيمة توديه لها
    for (const t of tents) {
      if (raycaster.intersectObject(t.g, true).length) {
        const st = STATIONS.find((s) => s.id === t.id)!;
        const dir = new THREE.Vector3(-st.x, 0, -st.z).normalize();
        target.set(st.x + dir.x * 1.6, 0, st.z + dir.z * 1.6);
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
    marker.position.set(target.x, 0.05, target.z);
    markerT = 1;
  };
  canvas.addEventListener("pointerdown", onDown);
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
  const camOffset = new THREE.Vector3(0, 9, 13);

  const loop = () => {
    raf = requestAnimationFrame(loop);
    const t = clock.getElapsedTime();
    const dt = Math.min(t - last, 0.05);
    last = t;

    // لوحة المفاتيح
    const kx = (keys.has("arrowright") || keys.has("d") ? 1 : 0) - (keys.has("arrowleft") || keys.has("a") ? 1 : 0);
    const kz = (keys.has("arrowdown") || keys.has("s") ? 1 : 0) - (keys.has("arrowup") || keys.has("w") ? 1 : 0);
    if (!paused && (kx || kz)) target.set(kid.position.x + kx * 1.5, 0, kid.position.z + kz * 1.5);

    // المشي
    const to = new THREE.Vector3().subVectors(target, kid.position);
    to.y = 0;
    const dist = to.length();
    const walking = !paused && dist > 0.08;
    if (walking) {
      const step = Math.min(dist, 6 * dt);
      to.normalize();
      const next = kid.position.clone().addScaledVector(to, step);
      // ما يدخل جوّا الحرم ولا يطلع برا العالم
      const fromShrine = new THREE.Vector3(next.x - SHRINE.x, 0, next.z - SHRINE.z);
      if (fromShrine.length() < 5.2) next.copy(SHRINE).add(fromShrine.setLength(5.2)).setY(0);
      if (Math.hypot(next.x, next.z) < 2) next.setLength(2).setY(0); // النافورة
      if (next.length() > WORLD_R) next.setLength(WORLD_R);
      kid.position.copy(next);
      const ang = Math.atan2(to.x, to.z);
      let d = ang - kid.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      kid.rotation.y += d * Math.min(1, 12 * dt);
    }
    kid.position.y = walking ? Math.abs(Math.sin(t * 12)) * 0.15 : Math.sin(t * 2) * 0.03;
    kid.rotation.z = walking ? Math.sin(t * 12) * 0.06 : 0;

    // المساعد يمشي ورا الطفل على جنبه
    const side = new THREE.Vector3(Math.cos(kid.rotation.y), 0, -Math.sin(kid.rotation.y));
    const back = new THREE.Vector3(-Math.sin(kid.rotation.y), 0, -Math.cos(kid.rotation.y));
    const want = kid.position.clone().addScaledVector(side, 1.7).addScaledVector(back, 0.8);
    helper.position.x += (want.x - helper.position.x) * Math.min(1, 3 * dt);
    helper.position.z += (want.z - helper.position.z) * Math.min(1, 3 * dt);
    helper.position.y = 2 + Math.sin(t * 2.2) * 0.15;
    helperShadow.position.x = helper.position.x;
    helperShadow.position.z = helper.position.z;

    // جمع النجوم
    for (const s of pickups) {
      s.rotation.y = t * 2;
      s.position.y = 1 + Math.sin(t * 3 + s.position.x) * 0.2;
      if (Math.hypot(s.position.x - kid.position.x, s.position.z - kid.position.z) < 1) {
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

    // الوصول لمحطة
    let near: string | null = null;
    for (const tt of tents) {
      const pulse = 1 + Math.sin(t * 3) * 0.06;
      tt.ring.scale.set(pulse, pulse, 1);
      if (Math.hypot(tt.g.position.x - kid.position.x, tt.g.position.z - kid.position.z) < 3) near = tt.id;
    }
    if (near !== nearStation) {
      nearStation = near;
      if (near && !paused) opts.onStation(near);
    }

    // زينة متحركة
    for (const [i, l] of lanterns.entries()) l.rotation.y = t * 0.6 + i;
    for (const c of clouds) {
      c.position.x += dt * 0.6;
      if (c.position.x > 45) c.position.x = -45;
    }
    for (const [i, b] of balloons.entries()) {
      b.position.y += dt * 0.7;
      b.rotation.z = Math.sin(t + i) * 0.15;
      if (b.position.y > 22) b.position.y = 2;
    }
    spout.scale.setScalar(1 + Math.sin(t * 6) * 0.12);
    if (flag) {
      const pos = flag.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i) + 0.45;
        pos.setZ(i, Math.sin(x * 6 - t * 5) * 0.08 * x);
      }
      pos.needsUpdate = true;
    }
    if (markerT > 0) {
      markerT -= dt * 1.5;
      (marker.material as THREE.MeshBasicMaterial).opacity = Math.max(0, markerT);
      marker.scale.setScalar(1 + (1 - markerT));
    }

    // الكاميرا تلحق الطفل
    const portrait = camera.aspect < 1;
    camOffset.set(0, portrait ? 12 : 9, portrait ? 16 : 13);
    const camTo = kid.position.clone().add(camOffset);
    camera.position.lerp(camTo, Math.min(1, 3 * dt));
    camera.lookAt(kid.position.x, 1.2, kid.position.z - 2);
    renderer.render(scene, camera);
  };
  camera.position.copy(kid.position).add(new THREE.Vector3(0, 14, 22));
  loop();

  return {
    setPaused(p: boolean) {
      paused = p;
      if (p) target.copy(kid.position).setY(0);
    },
    // يبعد الطفل شوي عن المحطة بعد ما يسكّر النافذة، عشان ما تفتح مرة ثانية فوراً
    stepBack(id: string) {
      const st = STATIONS.find((s) => s.id === id);
      if (!st) return;
      const dir = new THREE.Vector3(-st.x, 0, -st.z).normalize();
      target.set(st.x + dir.x * 4.2, 0, st.z + dir.z * 4.2);
    },
    dispose() {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
      window.removeEventListener("resize", resize);
      disposeScene(scene);
      renderer.dispose();
    },
  };
}

export type World = ReturnType<typeof startWorld>;
