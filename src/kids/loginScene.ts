// خلفية الدخول: مشهد سينمائي لحرم الإمام الحسين وقت العصر، الكاميرا تلف بهدوء، حمام يطير وفوانيس تطفو

import * as THREE from "three";
import { lantern, palm } from "./bits";
import { createStage } from "./look";
import { cityBlocks, marbleTexture, pigeons, shrineBuilding } from "./shrines";

export function startLoginScene(canvas: HTMLCanvasElement) {
  const stage = createStage(canvas, { elevation: 16, azimuth: 35, fov: 42 });
  const { scene, camera } = stage;

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0xd9c29a, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const t = marbleTexture();
  t.repeat.set(22, 22);
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(46, 64), new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 }));
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.02;
  plaza.receiveShadow = true;
  scene.add(plaza);

  const holy = shrineBuilding({ size: 12, dome: "karbala", text: "يا حسين", flag: 0xc0122c });
  holy.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true;
  });
  scene.add(holy);
  const flag = holy.getObjectByName("flag") as THREE.Mesh;

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.3;
    const p = palm();
    p.position.set(Math.cos(a) * 17, 0, Math.sin(a) * 17);
    p.scale.setScalar(1.5);
    p.traverse((o) => (o.castShadow = true));
    scene.add(p);
  }
  const spots: { x: number; z: number; w: number; d: number }[] = [];
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const r = 54 + (i % 3) * 7;
    spots.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, w: 5 + (i % 2), d: 5 });
  }
  scene.add(cityBlocks(spots));

  const birds = pigeons(new THREE.Vector3(0, 0, 0), 16);
  scene.add(birds.group);

  const lanterns: THREE.Group[] = [];
  for (let i = 0; i < 9; i++) {
    const l = lantern(0xffc46b);
    const a = (i / 9) * Math.PI * 2;
    l.position.set(Math.cos(a) * 12, 5 + (i % 3) * 2.2, Math.sin(a) * 12);
    l.scale.setScalar(1.3);
    scene.add(l);
    lanterns.push(l);
  }

  const clock = new THREE.Clock();
  let last = 0;
  let raf = 0;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    const time = clock.getElapsedTime();
    const dt = Math.min(time - last, 0.05);
    last = time;
    birds.update(time, dt);
    for (const [i, l] of lanterns.entries()) {
      l.position.y += Math.sin(time * 0.9 + i) * 0.006;
      l.rotation.y = time * 0.3 + i;
    }
    if (flag) {
      const hw = flag.userData.halfW as number;
      const pos = flag.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i) + hw;
        pos.setZ(i, Math.sin((x / hw) * 3 - time * 5) * 0.12 * x);
      }
      pos.needsUpdate = true;
    }
    const portrait = camera.aspect < 1;
    const a = 0.35 + time * 0.045;
    const r = portrait ? 44 : 34;
    camera.position.set(Math.sin(a) * r, portrait ? 6 : 5, Math.cos(a) * r);
    camera.lookAt(0, portrait ? 13 : 9, 0);
    stage.follow(new THREE.Vector3());
    stage.render();
  };
  loop();

  return () => {
    cancelAnimationFrame(raf);
    stage.dispose();
  };
}
