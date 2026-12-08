// «المسرح»: الرسّام، السما الحقيقية (Sky)، إضاءة العصر بظلال واضحة، والذهب يعكس السما

import * as THREE from "three";
import { Sky } from "three/examples/jsm/objects/Sky.js";
import { disposeScene } from "./bits";
import { shinyGold } from "./shrines";

export type Stage = ReturnType<typeof createStage>;

const lowEnd = () => {
  const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));
  return mobile;
};

export function createStage(canvas: HTMLCanvasElement, o: { elevation: number; azimuth: number; fov?: number; far?: number }) {
  const low = lowEnd();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, low ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.6;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(o.fov ?? 52, 1, 0.1, o.far ?? 320);

  // السما
  const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - o.elevation), THREE.MathUtils.degToRad(o.azimuth));
  const sky = new Sky();
  sky.scale.setScalar(280);
  const u = sky.material.uniforms;
  u.turbidity.value = 4;
  u.rayleigh.value = 1.4;
  u.mieCoefficient.value = 0.004;
  u.mieDirectionalG.value = 0.86;
  u.sunPosition.value.copy(sunDir);
  scene.add(sky);

  // الانعكاسات من نفس السما: الذهب يلمع بلون السما والشمس
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envSky = new Sky();
  envSky.scale.setScalar(100);
  Object.assign(envSky.material.uniforms.sunPosition.value, sunDir);
  for (const k of ["turbidity", "rayleigh", "mieCoefficient", "mieDirectionalG"] as const) envSky.material.uniforms[k].value = u[k].value;
  envScene.add(envSky);
  envScene.add(new THREE.HemisphereLight(0xfff4e0, 0xc9a26b, 3));
  const envRT = pmrem.fromScene(envScene, 0.02);
  scene.environment = envRT.texture;
  // ضوء السما المنعكس خفيف حتى الشمس والظلال تبين، والذهب ياخذ انعكاس أقوى لحاله
  scene.environmentIntensity = 0.15;
  const gold = shinyGold();
  gold.envMap = envRT.texture;
  gold.envMapIntensity = 0.7;
  pmrem.dispose();
  envSky.geometry.dispose();
  envSky.material.dispose();

  scene.fog = new THREE.Fog(0xf3dcc0, 70, o.far ?? 320);

  const hemi = new THREE.HemisphereLight(0xdbeaff, 0xcfae7a, 0.55);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffdcb0, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048);
  const sc = sun.shadow.camera;
  sc.left = -34;
  sc.right = 34;
  sc.top = 34;
  sc.bottom = -34;
  sc.near = 1;
  sc.far = 160;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  // للضبط أثناء التطوير: localStorage["kids-look"] = '{"exp":0.6,"env":0.15,"sun":3,"gold":0.55}'
  try {
    const dbg = JSON.parse(localStorage.getItem("kids-look") || "null");
    if (dbg?.exp) renderer.toneMappingExposure = dbg.exp;
    if (dbg?.env !== undefined) scene.environmentIntensity = dbg.env;
    if (dbg?.sun !== undefined) sun.intensity = dbg.sun;
    if (dbg?.gold !== undefined) gold.envMapIntensity = dbg.gold;
  } catch {}

  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener("resize", resize);

  // الشمس تلحق مكان معيّن (الطفل) حتى الظل يكون واضح حواليه
  const follow = (p: THREE.Vector3) => {
    sun.position.copy(p).addScaledVector(sunDir, 80);
    sun.target.position.copy(p);
  };
  follow(new THREE.Vector3());

  return {
    renderer,
    scene,
    camera,
    sun,
    sunDir,
    follow,
    render: () => renderer.render(scene, camera),
    dispose() {
      window.removeEventListener("resize", resize);
      disposeScene(scene);
      envRT.dispose();
      renderer.dispose();
    },
  };
}
