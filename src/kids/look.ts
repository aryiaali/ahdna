// «المسرح»: الرسّام، السما الحقيقية (Sky)، إضاءة العصر بظلال واضحة، والذهب يعكس السما

import * as THREE from "three";
import { Sky } from "three/examples/jsm/objects/Sky.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { disposeScene } from "./bits";
import { reliefGold, shinyGold } from "./shrines";

export type Stage = ReturnType<typeof createStage>;

const lowEnd = () => {
  const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));
  return mobile;
};

export function createStage(canvas: HTMLCanvasElement, o: { elevation: number; azimuth: number; fov?: number; far?: number; exposure?: number; toon?: boolean }) {
  const low = lowEnd();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // الكرتون: ألوان صافية مشبعة (Neutral)، والواقعي: ACES
  renderer.toneMapping = o.toon ? THREE.NeutralToneMapping : THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = o.exposure ?? 0.6;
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
  if (o.toon) {
    // سما كرتونية: أزرق صافي فوق، فاتح عند الأفق، وغيوم بيضا منفوخة
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(270, 32, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: new THREE.Color(0x3d8fe0) }, mid: { value: new THREE.Color(0x8cc8f5) }, bot: { value: new THREE.Color(0xdff1ff) } },
        vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
        fragmentShader:
          "uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 c = h > 0.18 ? mix(mid, top, smoothstep(0.18, 0.7, h)) : mix(bot, mid, smoothstep(-0.02, 0.18, h)); gl_FragColor = vec4(c, 1.0); }",
      }),
    );
    scene.add(dome);
    const cloudM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xe8f2ff, emissiveIntensity: 0.55, fog: false });
    const rnd = (n: number) => ((Math.sin(n * 12.9898) * 43758.5453) % 1 + 1) % 1;
    for (let i = 0; i < 14; i++) {
      const c = new THREE.Group();
      for (let k = 0; k < 5; k++) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(5 + rnd(i * 7 + k) * 4, 16, 12), cloudM);
        b.position.set((k - 2) * 6, Math.sin(k * 1.3) * 2 + (k === 2 ? 3 : 0), rnd(i + k) * 3);
        b.scale.y = 0.75;
        c.add(b);
      }
      const a = (i / 14) * Math.PI * 2 + rnd(i) * 0.3;
      c.position.set(Math.cos(a) * 190, 45 + rnd(i * 3) * 45, Math.sin(a) * 190);
      c.lookAt(0, c.position.y, 0);
      scene.add(c);
    }
    sky.visible = false;
  }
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
  gold.envMapIntensity = 0.4;
  reliefGold().envMap = envRT.texture;
  pmrem.dispose();
  envSky.geometry.dispose();
  envSky.material.dispose();

  scene.fog = o.toon ? new THREE.Fog(0xcfe8fb, 90, 300) : new THREE.Fog(0xf3dcc0, 70, o.far ?? 320);

  const hemi = o.toon ? new THREE.HemisphereLight(0xcfe6ff, 0x9bc86a, 1.25) : new THREE.HemisphereLight(0xdbeaff, 0xcfae7a, 0.55);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d6, o.toon ? 2.4 : 3);
  if (o.toon) scene.environmentIntensity = 0.35;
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

  // المعالجة بعد الرسم (للأجهزة القوية): ظل التلامس بالزوايا (AO)، لمعة خفيفة للذهب والفوانيس، وتنعيم الحواف
  let composer: EffectComposer | null = null;
  let ao: GTAOPass | null = null;
  if (!low) {
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    composer = new EffectComposer(renderer, rt);
    composer.addPass(new RenderPass(scene, camera));
    ao = new GTAOPass(scene, camera, 1, 1);
    ao.updateGtaoMaterial({ radius: 1.6, distanceExponent: 1.4, thickness: 1.5, scale: 1.1, samples: 16 });
    ao.blendIntensity = o.toon ? 0.6 : 0.9;
    // الأشياء الشفافة (لافتات، الشخصيات المقصوصة، سعف النخل، أعمدة الضوء) ما ناخذ لها ظل زوايا وإلا تطلع مربعات غامقة
    const aoAny = ao as unknown as { _overrideVisibility: () => void; _visibilityCache: THREE.Object3D[] };
    aoAny._overrideVisibility = () => {
      scene.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.Material | undefined;
        const skip = (o as THREE.Sprite).isSprite || (o as THREE.Points).isPoints || (o as THREE.Line).isLine || (m && !Array.isArray(m) && (m.transparent || m.alphaTest > 0));
        if (skip && o.visible) {
          o.visible = false;
          aoAny._visibilityCache.push(o);
        }
      });
    };
    composer.addPass(ao);
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.12, 0.3, 2.6));
    composer.addPass(new OutputPass());
  }

  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    composer?.setPixelRatio(renderer.getPixelRatio());
    composer?.setSize(w, h);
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
    render: () => (composer ? composer.render() : renderer.render(scene, camera)),
    dispose() {
      window.removeEventListener("resize", resize);
      disposeScene(scene);
      envRT.dispose();
      ao?.dispose();
      composer?.dispose();
      renderer.dispose();
    },
  };
}
