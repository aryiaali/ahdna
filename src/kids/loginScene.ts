// خلفية الدخول: سماء مبهجة، بالونات طايرة، غيوم، نجوم ذهبية، وحرم بقبة ذهبية على تلة خضراء

import * as THREE from "three";
import { balloon, cloud, disposeScene, lantern, makeRenderer, palm, skyTexture, star } from "./bits";
import { addEnvironment, shrineBuilding } from "./shrines";

export function startLoginScene(canvas: HTMLCanvasElement) {
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  scene.background = skyTexture("#6ec6ff", "#bfe8ff", "#fff1c9");
  scene.fog = new THREE.Fog(0xfff1c9, 30, 70);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
  camera.position.set(0, 4, 17);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x9be37a, 1.1));
  const sun = new THREE.DirectionalLight(0xfff2cc, 2.4);
  sun.position.set(8, 14, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  // الشمس
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(2, 32, 24), new THREE.MeshBasicMaterial({ color: 0xffe27a }));
  sunBall.position.set(-14, 13, -30);
  scene.add(sunBall);
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(2.4, 3.6, 48),
    new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.5 }),
  );
  halo.position.copy(sunBall.position);
  scene.add(halo);

  // تلة خضراء
  const hill = new THREE.Mesh(
    new THREE.SphereGeometry(30, 64, 32),
    new THREE.MeshStandardMaterial({ color: 0x8fdc6a, roughness: 0.9 }),
  );
  hill.position.set(0, -29, -6);
  hill.receiveShadow = true;
  scene.add(hill);

  addEnvironment(renderer, scene);
  const holy = shrineBuilding({ size: 12, dome: "karbala", text: "يا حسين", flag: 0xc0122c });
  holy.scale.setScalar(0.42);
  holy.position.set(0, 0.3, -9);
  holy.traverse((o) => (o.castShadow = true));
  scene.add(holy);
  const flag = holy.getObjectByName("flag") as THREE.Mesh;

  for (const [x, z, s] of [[-7, -6, 1], [7.5, -5, 1.1], [-10, -11, 0.9], [10.5, -11, 0.9]] as const) {
    const p = palm();
    p.scale.setScalar(s);
    p.position.set(x, -0.2, z);
    p.traverse((o) => (o.castShadow = true));
    scene.add(p);
  }

  // ورود ملونة على التلة
  const flowerColors = [0xff6fa3, 0xffd23f, 0xffffff, 0xb388ff];
  for (let i = 0; i < 60; i++) {
    const f = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 8, 6),
      new THREE.MeshStandardMaterial({ color: flowerColors[i % 4], emissive: flowerColors[i % 4], emissiveIntensity: 0.2 }),
    );
    const a = Math.random() * Math.PI * 2;
    const r = 3 + Math.random() * 13;
    const x = Math.cos(a) * r;
    const z = -6 + Math.sin(a) * r * 0.6;
    const y = Math.sqrt(Math.max(0, 900 - x * x - (z + 6) * (z + 6))) - 29 + 0.1;
    f.position.set(x, y, z);
    scene.add(f);
  }

  const clouds: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) {
    const c = cloud();
    c.position.set(-25 + i * 10, 9 + Math.random() * 5, -18 - Math.random() * 10);
    c.scale.setScalar(0.9 + Math.random() * 0.8);
    scene.add(c);
    clouds.push(c);
  }

  const balloons: { g: THREE.Group; speed: number; phase: number }[] = [];
  for (let i = 0; i < 14; i++) {
    const b = balloon(i);
    b.position.set(-12 + Math.random() * 24, -6 + Math.random() * 18, -4 + Math.random() * 8);
    scene.add(b);
    balloons.push({ g: b, speed: 0.6 + Math.random() * 0.8, phase: Math.random() * 6 });
  }

  const stars: THREE.Mesh[] = [];
  for (let i = 0; i < 18; i++) {
    const s = star(i % 3 === 0 ? 0xffffff : 0xffd23f);
    s.position.set(-14 + Math.random() * 28, 2 + Math.random() * 10, -8 + Math.random() * 6);
    s.scale.setScalar(0.4 + Math.random() * 0.5);
    scene.add(s);
    stars.push(s);
  }

  const lanterns: THREE.Group[] = [];
  for (let i = 0; i < 5; i++) {
    const l = lantern([0xffb347, 0x7ee8a2, 0xff8fb1, 0x8fd3ff, 0xffe27a][i]);
    l.position.set(-8 + i * 4, 6.5 + (i % 2) * 1.2, 2);
    scene.add(l);
    lanterns.push(l);
  }

  let pointerX = 0;
  let pointerY = 0;
  const onMove = (e: PointerEvent) => {
    pointerX = (e.clientX / window.innerWidth) * 2 - 1;
    pointerY = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener("pointermove", onMove);

  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // بالجوال العمودي نبعّد الكاميرا شوي عشان الحرم يبين كامل
    camera.position.z = w < h ? 24 : 17;
    camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener("resize", resize);

  const clock = new THREE.Clock();
  let raf = 0;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    const t = clock.getElapsedTime();

    for (const b of balloons) {
      b.g.position.y += 0.012 * b.speed;
      b.g.position.x += Math.sin(t * 0.8 + b.phase) * 0.004;
      b.g.rotation.z = Math.sin(t + b.phase) * 0.12;
      if (b.g.position.y > 16) b.g.position.y = -7;
    }
    for (const [i, s] of stars.entries()) {
      s.rotation.y = t * (0.8 + (i % 3) * 0.3);
      s.position.y += Math.sin(t * 1.5 + i) * 0.003;
    }
    for (const [i, l] of lanterns.entries()) {
      l.position.y += Math.sin(t * 1.2 + i) * 0.004;
      l.rotation.z = Math.sin(t * 0.9 + i) * 0.08;
    }
    for (const c of clouds) {
      c.position.x += 0.006;
      if (c.position.x > 30) c.position.x = -30;
    }
    halo.rotation.z = t * 0.2;
    halo.scale.setScalar(1 + Math.sin(t * 2) * 0.05);
    holy.position.y = 0.3 + Math.sin(t * 0.8) * 0.05;
    if (flag) {
      const pos = flag.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const hw = flag.userData.halfW as number;
        const x = pos.getX(i) + hw;
        pos.setZ(i, Math.sin((x / hw) * 3 - t * 5) * 0.12 * x);
      }
      pos.needsUpdate = true;
    }

    camera.position.x += (pointerX * 1.5 + Math.sin(t * 0.25) * 1.2 - camera.position.x) * 0.03;
    camera.position.y += (4 - pointerY * 0.8 - camera.position.y) * 0.03;
    camera.lookAt(0, 3, -6);
    renderer.render(scene, camera);
  };
  loop();

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("resize", resize);
    disposeScene(scene);
    renderer.dispose();
  };
}
