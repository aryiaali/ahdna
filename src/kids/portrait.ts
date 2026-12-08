// صور الشخصيات (للواجهات وشاشة الاختيار) نرسمها من نفس الشخصيات الثلاثية الأبعاد
// حتى تطابق اللي يشوفه الطفل بالعالم

import * as THREE from "three";
import { makeCharacter, type CharKind } from "./characters";
import type { Look } from "./looks";

let renderer: THREE.WebGLRenderer | null = null;
const cache = new Map<string, string>();

export function portrait(kind: CharKind, look: Look = { skin: 0, outfit: 0 }, mode: "face" | "body" = "face"): string {
  const key = `${kind}-${JSON.stringify(look)}-${mode}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const W = mode === "face" ? 256 : 320;
  const H = mode === "face" ? 256 : 400;
  if (!renderer) {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
  }
  renderer.setSize(W, H, false);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff6e6, 0x8a7a66, 1.1));
  const key1 = new THREE.DirectionalLight(0xffffff, 2.2);
  key1.position.set(1.5, 2.5, 3);
  scene.add(key1);
  const rim = new THREE.DirectionalLight(0xffe2b0, 1.2);
  rim.position.set(-2, 2, -2);
  scene.add(rim);

  const ch = makeCharacter(kind, look);
  ch.animate(0, 0.5);
  ch.group.rotation.y = mode === "face" ? -0.25 : -0.35;
  scene.add(ch.group);

  const cam = new THREE.PerspectiveCamera(mode === "face" ? 24 : 26, W / H, 0.1, 20);
  if (kind === "hoopoe") {
    // الطير فوق، نقرّب عليه
    ch.group.rotation.y = -0.6;
    cam.position.set(0, mode === "face" ? 1.65 : 1.7, mode === "face" ? 1.6 : 2.2);
    cam.lookAt(0, mode === "face" ? 1.62 : 1.5, 0);
  } else if (mode === "face") {
    cam.position.set(0, 1.28, 2.2);
    cam.lookAt(0, 1.2, 0);
  } else {
    cam.position.set(0, 0.95, 4.1);
    cam.lookAt(0, 0.8, 0);
  }
  renderer.render(scene, cam);
  const url = renderer.domElement.toDataURL("image/png");
  cache.set(key, url);
  ch.group.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.geometry.dispose();
    }
  });
  return url;
}
