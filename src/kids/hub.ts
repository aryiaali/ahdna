// «مدينة الأحباب»: ساحة ملوّنة بأسلوب الألعاب: نافورة بالنص، ساحة أهل البيت (الحرم) قدّام،
// مكتبة المعرفة يسار، مدرسة الأخلاق وبيت العائلة وحديقة التحديات يمين، أشجار وورد ومقاعد وفوانيس،
// وكل مبنى له لوحة خشب وباب مضيء ندخل منه

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { lantern } from "./bits";
import { LAYOUTS, type Building } from "./layout";
import { brick, cobble, grass, kashi, pbrMaterial, wood } from "./pbr";
import { archFrame, arcadeWall, clockTexture, finial, onionDome, pointedArch, reliefGold, shinyGold, shrineBuilding, type Box } from "./shrines";

type Out = {
  boxes: Box[];
  circles: { x: number; z: number; r: number }[];
  domes: THREE.Vector3[];
  flags: THREE.Mesh[];
  lanterns: THREE.Object3D[];
  water: THREE.Mesh[];
};

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, redraw = true) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (redraw)
    document.fonts?.ready.then(() => {
      g.clearRect(0, 0, w, h);
      draw(g);
      t.needsUpdate = true;
    });
  return t;
}

const font = (v: string, fb: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || fb;

/* ───── أيقونات مرسومة (للوحات والأبواب) ───── */

type IconKind = Building["kind"];

function drawIcon(g: CanvasRenderingContext2D, kind: IconKind, cx: number, cy: number, s: number, color: string) {
  g.save();
  g.translate(cx, cy);
  g.scale(s / 100, s / 100);
  g.fillStyle = color;
  g.strokeStyle = color;
  g.lineWidth = 7;
  g.lineJoin = "round";
  g.lineCap = "round";
  if (kind === "library") {
    // كتاب مفتوح
    g.beginPath();
    g.moveTo(0, -22);
    g.quadraticCurveTo(-25, -34, -50, -26);
    g.lineTo(-50, 30);
    g.quadraticCurveTo(-25, 22, 0, 34);
    g.quadraticCurveTo(25, 22, 50, 30);
    g.lineTo(50, -26);
    g.quadraticCurveTo(25, -34, 0, -22);
    g.closePath();
    g.fill();
    g.strokeStyle = "rgba(0,0,0,.25)";
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(0, -20);
    g.lineTo(0, 32);
    for (const sd of [-1, 1])
      for (let i = 0; i < 3; i++) {
        g.moveTo(sd * 10, -8 + i * 12);
        g.lineTo(sd * 40, -12 + i * 12);
      }
    g.stroke();
  } else if (kind === "school") {
    // قبعة تخرج
    g.beginPath();
    g.moveTo(-55, -8);
    g.lineTo(0, -32);
    g.lineTo(55, -8);
    g.lineTo(0, 16);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(-30, 6);
    g.lineTo(-30, 28);
    g.quadraticCurveTo(0, 44, 30, 28);
    g.lineTo(30, 6);
    g.lineTo(0, 18);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(44, -4);
    g.lineTo(44, 30);
    g.stroke();
    g.beginPath();
    g.arc(44, 34, 6, 0, Math.PI * 2);
    g.fill();
  } else if (kind === "house") {
    g.beginPath();
    g.moveTo(-50, -2);
    g.lineTo(0, -42);
    g.lineTo(50, -2);
    g.lineTo(38, -2);
    g.lineTo(38, 40);
    g.lineTo(-38, 40);
    g.lineTo(-38, -2);
    g.closePath();
    g.fill();
    g.fillStyle = "rgba(0,0,0,.28)";
    g.beginPath();
    g.roundRect(-11, 12, 22, 28, [10, 10, 0, 0]);
    g.fill();
  } else if (kind === "garden") {
    // كأس
    g.beginPath();
    g.moveTo(-32, -38);
    g.lineTo(32, -38);
    g.quadraticCurveTo(32, 8, 0, 14);
    g.quadraticCurveTo(-32, 8, -32, -38);
    g.fill();
    g.lineWidth = 8;
    for (const sd of [-1, 1]) {
      g.beginPath();
      g.arc(sd * 36, -20, 14, sd > 0 ? -Math.PI / 2 : Math.PI / 2, sd > 0 ? Math.PI / 2 : (Math.PI * 3) / 2, sd < 0);
      g.stroke();
    }
    g.fillRect(-6, 12, 12, 16);
    g.beginPath();
    g.roundRect(-24, 28, 48, 12, 4);
    g.fill();
  } else {
    // دبوس مكان
    g.beginPath();
    g.arc(0, -14, 30, Math.PI, 0);
    g.quadraticCurveTo(30, 10, 0, 44);
    g.quadraticCurveTo(-30, 10, -30, -14);
    g.fill();
    g.fillStyle = "rgba(0,0,0,.3)";
    g.beginPath();
    g.arc(0, -14, 12, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

/* ───── لوحة خشب باسم المكان + ميدالية أيقونة فوقها ───── */

export function signBoard(b: Building) {
  const grp = new THREE.Group();
  const W = 1024;
  const H = 360;
  const tex = canvasTex(W, H, (g) => {
    // خشب بألواح
    const wood = g.createLinearGradient(0, 0, 0, H);
    wood.addColorStop(0, "#8a5a32");
    wood.addColorStop(1, "#6a4224");
    g.fillStyle = wood;
    g.beginPath();
    g.roundRect(6, 6, W - 12, H - 12, 40);
    g.fill();
    g.strokeStyle = "rgba(40,20,5,.35)";
    g.lineWidth = 3;
    for (let y = 70; y < H; y += 72) {
      g.beginPath();
      g.moveTo(30, y);
      g.lineTo(W - 30, y);
      g.stroke();
    }
    for (let k = 0; k < 80; k++) {
      g.strokeStyle = `rgba(${k % 2 ? "255,220,170" : "40,20,5"},${0.05 + (k % 5) * 0.012})`;
      g.lineWidth = 2;
      const y = 20 + ((k * 53) % (H - 40));
      g.beginPath();
      g.moveTo(30, y);
      g.bezierCurveTo(300, y + 6, 700, y - 6, W - 30, y + 3);
      g.stroke();
    }
    g.strokeStyle = "#4a2c14";
    g.lineWidth = 16;
    g.beginPath();
    g.roundRect(14, 14, W - 28, H - 28, 34);
    g.stroke();
    g.strokeStyle = "#c99a4a";
    g.lineWidth = 4;
    g.beginPath();
    g.roundRect(30, 30, W - 60, H - 60, 24);
    g.stroke();
    g.fillStyle = "#fff3d6";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.direction = "rtl";
    g.shadowColor = "rgba(0,0,0,.45)";
    g.shadowOffsetY = 5;
    g.shadowBlur = 6;
    g.font = `bold 128px ${font("--font-amiri", "serif")}`;
    g.fillText(b.name, W / 2, 140);
    g.font = `600 60px ${font("--font-plex", "sans-serif")}`;
    g.fillStyle = "#f3dcae";
    g.fillText(b.sub, W / 2, 262);
  });
  const board = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.55, 0.14), [
    ...Array(4).fill(new THREE.MeshStandardMaterial({ color: 0x5a3a20, roughness: 0.8 })),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 }),
    new THREE.MeshStandardMaterial({ color: 0x5a3a20, roughness: 0.8 }),
  ]);
  board.castShadow = true;
  grp.add(board);
  // الميدالية
  const med = canvasTex(256, 256, (g) => {
    g.fillStyle = "#c89a3a";
    g.beginPath();
    g.arc(128, 128, 126, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#f2d27a";
    g.beginPath();
    g.arc(128, 128, 112, 0, Math.PI * 2);
    g.fill();
    const in1 = g.createRadialGradient(110, 100, 10, 128, 128, 100);
    in1.addColorStop(0, b.kind === "library" || b.kind === "garden" ? "#f6f0dc" : "#3a72c4");
    in1.addColorStop(1, b.kind === "library" || b.kind === "garden" ? "#d6c79f" : "#1d4a8e");
    g.fillStyle = in1;
    g.beginPath();
    g.arc(128, 128, 98, 0, Math.PI * 2);
    g.fill();
    const ic = b.kind === "library" ? "#2f8a4a" : b.kind === "garden" ? "#e2a41a" : b.kind === "shrine" ? "#f2b51e" : "#ffffff";
    drawIcon(g, b.kind, 128, 128, 120, ic);
  }, false);
  const medal = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 40), [
    shinyGold(),
    new THREE.MeshStandardMaterial({ map: med, roughness: 0.4 }),
    shinyGold(),
  ]);
  // وجه الأسطوانة العلوي يصير قدّام
  medal.rotation.set(Math.PI / 2, 0, 0);
  medal.position.set(0, 1.2, 0.02);
  grp.add(medal);
  return grp;
}

/* ───── باب مضيء ───── */

function portal(kind: IconKind, w: number, h: number) {
  const g = new THREE.Group();
  const tex = canvasTex(256, 384, (c) => {
    c.clearRect(0, 0, 256, 384);
    c.save();
    pointedArch(c, 8, 8, 240, 376);
    c.clip();
    const gr = c.createRadialGradient(128, 240, 10, 128, 220, 230);
    gr.addColorStop(0, "#ffffff");
    gr.addColorStop(0.35, "#fff1b8");
    gr.addColorStop(0.75, "#f0b43c");
    gr.addColorStop(1, "#b9730f");
    c.fillStyle = gr;
    c.fillRect(0, 0, 256, 384);
    drawIcon(c, kind, 128, 220, 90, kind === "school" || kind === "house" ? "#4a7fd4" : "#3f6fd0");
    c.restore();
  }, false);
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, color: new THREE.Color(1.6, 1.5, 1.3), side: THREE.DoubleSide, depthWrite: false }),
  );
  glow.position.y = h / 2;
  g.add(glow);
  const frame = archFrame(w + 0.5, h + 0.35, w, h, 0.3, reliefGold());
  g.add(frame);
  // هالة على الأرض
  const halo = new THREE.Mesh(
    new THREE.CircleGeometry(w * 0.9, 32, 0, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.35, toneMapped: false, depthWrite: false }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.06;
  halo.rotation.z = Math.PI;
  g.add(halo);
  g.userData.glow = glow;
  return g;
}

/* ───── شجرة (هندسة وحدة بألوان، حتى تكون خفيفة) ───── */

function colored(geo: THREE.BufferGeometry, color: THREE.Color, vary = 0.06, noise = 0) {
  // الانتفاخات على الشكل المفهرس حتى الإضاءة تطلع ناعمة (مو مضلّعة)
  const pos0 = geo.attributes.position as THREE.BufferAttribute;
  if (noise) {
    for (let i = 0; i < pos0.count; i++) {
      const x = pos0.getX(i);
      const y = pos0.getY(i);
      const z = pos0.getZ(i);
      const k = 1 + Math.sin(x * 2.1 + y * 1.7) * noise + Math.cos(z * 1.9 - y * 1.3) * noise;
      pos0.setXYZ(i, x * k, y * k, z * k);
    }
  }
  geo.computeVertexNormals();
  const ng = geo.index ? geo.toNonIndexed() : geo;
  ng.deleteAttribute("uv");
  const pos = ng.attributes.position as THREE.BufferAttribute;
  // تدرّج لون ناعم: أفتح فوق وأغمق تحت (مثل الرسم)
  const cols = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) - bb.min.y) / Math.max(0.001, bb.max.y - bb.min.y);
    c.copy(color).offsetHSL(0, 0.02, (t - 0.55) * vary * 2.2);
    c.toArray(cols, i * 3);
  }
  ng.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  return ng;
}

const leafMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: false });

function treeGeometry(seed: number) {
  const parts: THREE.BufferGeometry[] = [];
  const bark = new THREE.Color(0x6e4a2c);
  const trunk = new THREE.CylinderGeometry(0.28, 0.42, 3.2, 10);
  trunk.translate(0, 1.6, 0);
  parts.push(colored(trunk, bark, 0.05));
  for (const [a, tilt] of [[0.3, 0.6], [2.4, 0.7], [4.3, 0.5]]) {
    const br = new THREE.CylinderGeometry(0.1, 0.18, 1.6, 7);
    br.translate(0, 0.8, 0);
    br.rotateZ(tilt);
    br.rotateY(a);
    br.translate(0, 2.6, 0);
    parts.push(colored(br, bark, 0.05));
  }
  const greens = [0x5cb83a, 0x6cc444, 0x4fa832, 0x7fd04c];
  const r = (n: number) => ((Math.sin(seed * 9.1 + n * 7.3) * 43758.5) % 1 + 1) % 1;
  const blobs: [number, number, number, number][] = [
    [0, 4.4, 0, 1.9],
    [1.3, 3.9, 0.4, 1.4],
    [-1.2, 4.0, -0.3, 1.45],
    [0.3, 4.0, 1.3, 1.35],
    [-0.4, 3.8, -1.3, 1.3],
    [0.2, 5.4, -0.2, 1.3],
  ];
  blobs.forEach(([x, y, z, rad], i) => {
    const s = new THREE.SphereGeometry(rad * (0.9 + r(i) * 0.25), 20, 14);
    s.translate(x, y, z);
    parts.push(colored(s, new THREE.Color(greens[i % greens.length]), 0.08, 0.06));
  });
  return mergeGeometries(parts)!;
}

function bushGeometry(r: number, color = 0x4f9a2f) {
  const s = new THREE.SphereGeometry(r, 16, 12);
  s.scale(1, 0.75, 1);
  return colored(s, new THREE.Color(color), 0.1, 0.08);
}

/* ───── مقعد، فانوس، أحواض ورد ───── */

function bench() {
  const g = new THREE.Group();
  const w = pbrMaterial(wood(), [1, 1]);
  const iron = new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.5, metalness: 0.6 });
  for (let i = 0; i < 3; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.06, 0.16), w);
    slat.position.set(0, 0.5, -0.2 + i * 0.2);
    g.add(slat);
  }
  for (let i = 0; i < 2; i++) {
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.15, 0.05), w);
    back.position.set(0, 0.72 + i * 0.22, -0.32);
    back.rotation.x = -0.15;
    g.add(back);
  }
  for (const x of [-0.95, 0.95]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.6), iron);
    leg.position.set(x, 0.25, 0);
    g.add(leg);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.6, 0.06), iron);
    arm.position.set(x, 0.8, -0.32);
    g.add(arm);
  }
  g.traverse((o) => (o.castShadow = true));
  return g;
}

function lamp(out: Out) {
  const g = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: 0x1f1d1b, roughness: 0.4, metalness: 0.7 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.34, 0.6, 12), iron);
  base.position.y = 0.3;
  g.add(base);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 3.4, 12), iron);
  post.position.y = 2.2;
  g.add(post);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.035, 6, 16), shinyGold());
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 3.9;
  g.add(ring);
  const l = lantern(0xffd27a);
  l.scale.setScalar(1.05);
  l.position.y = 4.35;
  g.add(l);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.32, 8), iron);
  cap.position.y = 4.85;
  g.add(cap);
  g.traverse((o) => (o.castShadow = true));
  out.lanterns.push(l);
  return g;
}

/* ───── المباني ───── */

function bookshelfTexture() {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = "#4a2c16";
    g.fillRect(0, 0, 256, 256);
    const cols = ["#b8322a", "#2f6fc0", "#e0a92c", "#2f8a4a", "#7b4bd6", "#d9643a", "#f4efe1"];
    for (let row = 0; row < 4; row++) {
      const y = 10 + row * 62;
      let x = 8;
      let k = row * 3;
      while (x < 246) {
        const w = 8 + ((k * 7) % 9);
        const h = 40 + ((k * 13) % 12);
        g.fillStyle = cols[k % cols.length];
        g.fillRect(x, y + 50 - h, w, h);
        g.fillStyle = "rgba(255,230,160,.5)";
        g.fillRect(x, y + 50 - h + 6, w, 2);
        x += w + 1;
        k++;
      }
      g.fillStyle = "#7a4a26";
      g.fillRect(0, y + 50, 256, 8);
    }
    // ضو دافي من جوّا
    const gr = g.createRadialGradient(128, 128, 20, 128, 128, 180);
    gr.addColorStop(0, "rgba(255,210,120,.35)");
    gr.addColorStop(1, "rgba(255,210,120,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
  }, false);
}

function windowGlass() {
  return new THREE.MeshStandardMaterial({ color: 0x3a6fa8, roughness: 0.08, metalness: 0.6, emissive: 0x0a1a30, emissiveIntensity: 0.3 });
}

// مبنى حجري بواجهة: أقواس، شبابيك، وباب مضيء بالنص. الواجهة على +z المحلي
function facadeBuilding(o: { w: number; d: number; h: number; tint: string; kind: IconKind; storeys: number; windowFill: "shelf" | "glass" }) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(o.w, o.h, o.d), pbrMaterial(brick(o.tint), [o.w / 4, o.h / 4]));
  body.position.y = o.h / 2;
  body.castShadow = body.receiveShadow = true;
  g.add(body);
  // قاعدة وكرنيش
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(o.w + 0.3, 0.6, o.d + 0.3), pbrMaterial(brick("#cdb894"), [o.w / 3, 0.2]));
  plinth.position.y = 0.3;
  g.add(plinth);
  const corn = new THREE.Mesh(new THREE.BoxGeometry(o.w + 0.5, 0.45, o.d + 0.5), pbrMaterial(brick("#efe2c4"), [o.w / 3, 0.2]));
  corn.position.y = o.h + 0.22;
  corn.castShadow = true;
  g.add(corn);
  // حزام كاشي تحت الكرنيش
  const frieze = new THREE.Mesh(new THREE.BoxGeometry(o.w + 0.02, 0.7, o.d + 0.02), pbrMaterial(kashi(false), [o.w / 2, 0.35]));
  frieze.position.y = o.h - 0.35;
  g.add(frieze);

  // أقواس الواجهة
  const sH = (o.h - 0.8) / o.storeys;
  const bays = 3;
  const bw = o.w / bays;
  const fill = o.windowFill === "shelf" ? new THREE.MeshStandardMaterial({ map: bookshelfTexture(), roughness: 0.8, emissive: 0x3a2008, emissiveIntensity: 0.4 }) : windowGlass();
  const kf = pbrMaterial(kashi(false), [0.5, 0.5]);
  for (let st = 0; st < o.storeys; st++)
    for (let i = 0; i < bays; i++) {
      const x = -o.w / 2 + bw * (i + 0.5);
      if (st === 0 && i === 1) continue; // مكان الباب
      const hw = bw * 0.62;
      const hh = sH * 0.72;
      const fr = archFrame(hw + 0.45, hh + 0.35, hw, hh, 0.25, kf);
      fr.position.set(x, st * sH + 0.6 + sH * 0.1, o.d / 2 + 0.12);
      g.add(fr);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(hw, hh), fill);
      pane.position.set(x, st * sH + 0.6 + sH * 0.1 + hh / 2, o.d / 2 + 0.02);
      g.add(pane);
    }
  const door = portal(o.kind, bw * 0.6, Math.min(sH * 0.85, 3.4));
  door.position.set(0, 0.05, o.d / 2 + 0.16);
  g.add(door);
  g.userData.portal = door;
  return g;
}

function blueDome(r: number) {
  const g = new THREE.Group();
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r * 0.92, r * 0.5, 32), pbrMaterial(kashi(false), [4, 0.6]));
  drum.position.y = r * 0.25;
  g.add(drum);
  const dm = new THREE.Mesh(
    new THREE.SphereGeometry(r, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2),
    pbrMaterial(kashi(true), [6, 2], { color: 0x6f9be0 }),
  );
  dm.scale.y = 0.95;
  dm.position.y = r * 0.5;
  dm.castShadow = true;
  g.add(dm);
  // أضلاع ذهبية
  for (let i = 0; i < 12; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(r * 1.005, r * 0.018, 4, 24, Math.PI / 2), shinyGold());
    rib.rotation.y = (i / 12) * Math.PI * 2;
    rib.position.y = r * 0.5;
    rib.scale.y = 0.95;
    g.add(rib);
  }
  const f = finial(r * 0.5);
  f.position.y = r * 1.4;
  g.add(f);
  return g;
}

function library(b: Building) {
  const g = facadeBuilding({ w: b.w, d: b.d, h: 6.2, tint: "#e8d4ad", kind: "library", storeys: 1, windowFill: "shelf" });
  const d = blueDome(2.6);
  d.position.set(0, 6.65, -0.5);
  g.add(d);
  for (const x of [-1, 1]) {
    const t = blueDome(0.7);
    t.position.set(x * (b.w / 2 - 0.5), 6.65, b.d / 2 - 0.5);
    g.add(t);
  }
  return g;
}

function school(b: Building) {
  const g = facadeBuilding({ w: b.w, d: b.d, h: 7.4, tint: "#ecd6a8", kind: "school", storeys: 2, windowFill: "glass" });
  // برج الساعة على الجنب
  const tower = new THREE.Group();
  const tb = new THREE.Mesh(new THREE.BoxGeometry(2.6, 11, 2.6), pbrMaterial(brick("#e6cfa0"), [0.8, 3]));
  tb.position.y = 5.5;
  tb.castShadow = true;
  tower.add(tb);
  const clockM = new THREE.MeshStandardMaterial({ map: clockTexture(), roughness: 0.5 });
  const blueM = new THREE.MeshStandardMaterial({ color: 0x1f5fae });
  const face = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.7, 2.7), [clockM, clockM, blueM, blueM, clockM, clockM]);
  face.position.y = 9.6;
  tower.add(face);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.1, 2.4, 4), new THREE.MeshStandardMaterial({ color: 0x2c5aa0, roughness: 0.5 }));
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 12.2;
  roof.castShadow = true;
  tower.add(roof);
  const f = finial(1);
  f.position.y = 13.3;
  tower.add(f);
  tower.position.set(-b.w / 2 + 1.1, 0, -0.6);
  g.add(tower);
  return g;
}

function roofTiles() {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = "#9c2e1f";
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32)
      for (let x = (y / 32) % 2 ? -16 : 0; x < 256; x += 32) {
        const gr = g.createLinearGradient(0, y, 0, y + 32);
        gr.addColorStop(0, "#d4553a");
        gr.addColorStop(1, "#a33520");
        g.fillStyle = gr;
        g.beginPath();
        g.roundRect(x + 1, y + 1, 30, 30, [0, 0, 14, 14]);
        g.fill();
      }
  }, false);
}

function house(b: Building) {
  const g = new THREE.Group();
  const H = 4.4;
  const wall = new THREE.Mesh(new THREE.BoxGeometry(b.w, H, b.d), pbrMaterial(brick("#f1e2c2"), [b.w / 4, H / 4]));
  wall.position.y = H / 2;
  wall.castShadow = wall.receiveShadow = true;
  g.add(wall);
  // سقف قرميد مائل
  const shape = new THREE.Shape();
  shape.moveTo(-b.w / 2 - 0.6, 0);
  shape.lineTo(0, 2.6);
  shape.lineTo(b.w / 2 + 0.6, 0);
  shape.lineTo(-b.w / 2 - 0.6, 0);
  const rg = new THREE.ExtrudeGeometry(shape, { depth: b.d + 1, bevelEnabled: false });
  rg.translate(0, 0, -(b.d + 1) / 2);
  const tiles = roofTiles();
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping;
  tiles.repeat.set(0.35, 0.35);
  const roof = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.7 }));
  roof.position.y = H;
  roof.castShadow = true;
  g.add(roof);
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.6, 0.7), pbrMaterial(brick("#c98a62"), [0.3, 0.5]));
  chim.position.set(b.w / 4, H + 2, -b.d / 4);
  g.add(chim);
  // شبابيك خشب بإطار وأحواض ورد
  const frameM = new THREE.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.7 });
  for (const x of [-b.w / 3, b.w / 3]) {
    const fr = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 0.15), frameM);
    fr.position.set(x, 2.4, b.d / 2 + 0.05);
    g.add(fr);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), windowGlass());
    gl.position.set(x, 2.4, b.d / 2 + 0.14);
    g.add(gl);
    for (const k of [0, 1]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(k ? 1.2 : 0.06, k ? 0.06 : 1.2, 0.05), frameM);
      bar.position.set(x, 2.4, b.d / 2 + 0.16);
      g.add(bar);
    }
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.3, 0.4), frameM);
    box.position.set(x, 1.5, b.d / 2 + 0.25);
    g.add(box);
    const fl = new THREE.Mesh(bushGeometry(0.35, 0x4f9a2f), leafMat());
    fl.scale.set(2, 1, 0.8);
    fl.position.set(x, 1.75, b.d / 2 + 0.3);
    g.add(fl);
  }
  const door = portal("house", 1.6, 2.8);
  door.position.set(0, 0.05, b.d / 2 + 0.1);
  g.add(door);
  g.userData.portal = door;
  return g;
}

function garden(b: Building, out: Out, wx: number, wz: number, rot: number) {
  const g = new THREE.Group();
  // سياج شجيرات مقصوصة
  const hedgeM = new THREE.MeshStandardMaterial({ color: 0x3f8a2a, roughness: 0.9 });
  const hw = b.w / 2;
  const hd = b.d / 2;
  const hedges: [number, number, number, number][] = [
    [0, -hd, b.w, 0.8],
    [-hw, 0, 0.8, b.d],
    [hw, 0, 0.8, b.d],
    [-hw / 2 - 1, hd, hw - 1, 0.8],
    [hw / 2 + 1, hd, hw - 1, 0.8],
  ];
  for (const [x, z, w, d] of hedges) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.1, d), hedgeM);
    m.position.set(x, 0.55, z);
    m.castShadow = true;
    g.add(m);
    // نحوّلها لإحداثيات العالم للتصادم
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    const X = wx + x * c + z * s;
    const Z = wz - x * s + z * c;
    const sw = Math.abs(c) > 0.5 ? w : d;
    const sd = Math.abs(c) > 0.5 ? d : w;
    out.boxes.push({ x: X, z: Z, hw: sw / 2, hd: sd / 2 });
  }
  // عشب داخلي
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(b.w, b.d), pbrMaterial(grass(), [b.w / 3, b.d / 3]));
  gr.rotation.x = -Math.PI / 2;
  gr.position.y = 0.04;
  gr.receiveShadow = true;
  g.add(gr);
  // كشك خشبي وكأس يلمع
  const woodM = pbrMaterial(wood(), [1, 1]);
  for (const [x, z] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3, 8), woodM);
    p.position.set(x, 1.5, z - 1);
    p.castShadow = true;
    g.add(p);
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3, 1.6, 6), new THREE.MeshStandardMaterial({ color: 0x9c3a24, roughness: 0.7 }));
  roof.position.set(0, 3.8, -1);
  roof.castShadow = true;
  g.add(roof);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 1, 12), pbrMaterial(brick("#efe2c4"), [0.5, 0.3]));
  ped.position.set(0, 0.5, -1);
  g.add(ped);
  const cup = new THREE.Group();
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.18, 0.6, 20), shinyGold());
  bowl.position.y = 0.45;
  cup.add(bowl);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.3, 10), shinyGold());
  stem.position.y = 0.05;
  cup.add(stem);
  for (const sd of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.035, 6, 16), shinyGold());
    h.position.set(sd * 0.45, 0.5, 0);
    cup.add(h);
  }
  cup.position.set(0, 1.1, -1);
  cup.name = "trophy";
  g.add(cup);
  out.circles.push({ x: wx + Math.sin(rot) * -1, z: wz + Math.cos(rot) * -1, r: 2.2 });
  // قوس المدخل
  const door = portal("garden", 2.2, 3);
  door.position.set(0, 0.05, hd);
  g.add(door);
  g.userData.portal = door;
  return g;
}

/* ───── البناء ───── */

export function buildHub(scene: THREE.Scene, out: Out) {
  const L = LAYOUTS.hub;
  const portals: THREE.Group[] = [];
  const spin: THREE.Object3D[] = [];

  // أرض عشب، وساحة ومماشي حجر
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), pbrMaterial(grass(), [40, 40]));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0.01;
  ground.receiveShadow = true;
  scene.add(ground);
  const stone = (x: number, z: number, w: number, d: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), pbrMaterial(cobble(), [w / 5, d / 5]));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.025, z);
    m.receiveShadow = true;
    scene.add(m);
  };
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(13, 64), pbrMaterial(cobble(), [5, 5]));
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.03;
  plaza.receiveShadow = true;
  scene.add(plaza);
  stone(0, 17, 7, 14); // الممشى من البداية
  stone(0, -16, 30, 8); // قدّام الحرم
  stone(-14, -4, 6, 7); // للمكتبة
  stone(13, -8, 6, 7); // للمدرسة
  stone(14, 3, 5, 5);
  stone(12.5, 12, 4, 5);
  // حافة حجرية للساحة
  const curb = new THREE.Mesh(new THREE.TorusGeometry(13, 0.18, 6, 80), pbrMaterial(brick("#d8c8a8"), [20, 1]));
  curb.rotation.x = Math.PI / 2;
  curb.position.y = 0.05;
  curb.scale.z = 0.5;
  scene.add(curb);

  // الحرم + أجنحة أروقة على الجنبين
  for (const b of L.buildings!) {
    const rot = b.face === "+z" ? 0 : b.face === "+x" ? Math.PI / 2 : -Math.PI / 2;
    let obj: THREE.Group;
    if (b.kind === "shrine") {
      obj = shrineBuilding({ size: b.w, dome: "karbala", text: "يا أهل البيت", flag: 0xc0122c });
      // أصغر شوي حتى القبة والمنارات تبين كاملة من الساحة
      const K = 0.74;
      obj.scale.setScalar(K);
      const W = b.w * K;
      out.domes.push(new THREE.Vector3(b.x, 0, b.z));
      out.flags.push(obj.getObjectByName("flag") as THREE.Mesh);
      out.boxes.push({ x: b.x, z: b.z + 0.5, hw: W / 2 + 0.2, hd: W / 2 + 1.1 });
      const iw = W * 0.56;
      for (const x of [-1, 1]) out.circles.push({ x: b.x + x * (iw / 2 + W * 0.07), z: b.z + W / 2 + 0.5, r: W * 0.12 + 0.2 });
      for (const sd of [-1, 1]) {
        const wing = arcadeWall(13, 6, 2, { storeys: 2, faces: [1] });
        wing.position.set(b.x + sd * 13, 0, b.z + 3);
        scene.add(wing);
        out.boxes.push({ x: b.x + sd * 13, z: b.z + 3, hw: 6.5, hd: 1.2 });
      }
      // درج عريض قدّام الحرم
      for (let i = 0; i < 3; i++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(12 - i * 1.5, 0.12, 1.1), pbrMaterial(brick("#f2e8d4"), [3, 0.2]));
        step.position.set(b.x, 0.06 + i * 0.12, b.z + W / 2 + 2.6 - i * 0.9);
        step.receiveShadow = true;
        scene.add(step);
      }
      const sign = signBoard(b);
      sign.position.set(b.x, 6.3, b.z + W / 2 + 1.3);
      scene.add(sign);
    } else if (b.kind === "garden") {
      obj = garden(b, out, b.x, b.z, rot);
      const t = obj.getObjectByName("trophy");
      if (t) spin.push(t);
    } else {
      obj = b.kind === "library" ? library(b) : b.kind === "school" ? school(b) : house(b);
      const sw = b.face === "+z" ? b.w : b.d;
      const sd = b.face === "+z" ? b.d : b.w;
      out.boxes.push({ x: b.x, z: b.z, hw: sw / 2 + 0.3, hd: sd / 2 + 0.3 });
      if (b.kind === "school") {
        // البرج على يسار الواجهة
        const c = Math.cos(rot);
        const s = Math.sin(rot);
        const lx = -b.w / 2 + 1.1;
        const lz = -0.6;
        out.boxes.push({ x: b.x + lx * c + lz * s, z: b.z - lx * s + lz * c, hw: 1.4, hd: 1.4 });
      }
    }
    obj.position.set(b.x, 0, b.z);
    obj.rotation.y = rot;
    obj.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true;
    });
    scene.add(obj);
    if (obj.userData.portal) portals.push(obj.userData.portal);
    if (b.kind !== "shrine") {
      // اللوحة فوق الباب
      const sign = signBoard(b);
      const local = new THREE.Vector3(0, b.kind === "house" ? 3.75 : b.kind === "garden" ? 3.6 : b.kind === "school" ? 4.7 : 5.1, b.d / 2 + 0.45);
      local.applyAxisAngle(new THREE.Vector3(0, 1, 0), rot);
      sign.position.set(b.x + local.x, local.y, b.z + local.z);
      sign.rotation.y = rot;
      scene.add(sign);
    }
  }

  // النافورة بطبقات
  const f = L.fountain!;
  const st = pbrMaterial(brick("#efe4cc"), [2, 0.3]);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.7, 8), st);
  basin.position.set(f.x, 0.35, f.z);
  basin.castShadow = basin.receiveShadow = true;
  scene.add(basin);
  const waterM = new THREE.MeshStandardMaterial({ color: 0x47a8d8, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.88 });
  const water = new THREE.Mesh(new THREE.CircleGeometry(2.35, 8), waterM);
  water.rotation.x = -Math.PI / 2;
  water.rotation.z = Math.PI / 8;
  water.position.set(f.x, 0.62, f.z);
  scene.add(water);
  out.water.push(water);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 1.4, 12), st);
  col.position.set(f.x, 1.2, f.z);
  scene.add(col);
  const bowl2 = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 0.5, 0.35, 16), st);
  bowl2.position.set(f.x, 1.95, f.z);
  scene.add(bowl2);
  const col2 = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 0.8, 10), st);
  col2.position.set(f.x, 2.5, f.z);
  scene.add(col2);
  const bowl3 = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.2, 0.22, 14), st);
  bowl3.position.set(f.x, 2.95, f.z);
  scene.add(bowl3);
  const jetM = new THREE.MeshBasicMaterial({ color: 0xcfefff, transparent: true, opacity: 0.55, depthWrite: false });
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.12, 0.9, 10, 1, true), jetM);
  jet.position.set(f.x, 3.4, f.z);
  scene.add(jet);
  const fall = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.6, 1.3, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xcfefff, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
  fall.position.set(f.x, 1.35, f.z);
  scene.add(fall);
  out.circles.push({ x: f.x, z: f.z, r: 2.9 });

  // حوض ورد حوالين النافورة + أحواض مستطيلة
  const bushes: THREE.Matrix4[] = [];
  const flowers: { m: THREE.Matrix4; c: THREE.Color }[] = [];
  const flowerCols = [0xff6fa3, 0xffffff, 0xffd23f, 0xb06cf0, 0xff4d4d, 0xff9ec7];
  const m4 = new THREE.Matrix4();
  const addBush = (x: number, z: number, s: number) => {
    bushes.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 0.25 * s, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.random() * 6, 0)), new THREE.Vector3(s, s, s)));
    const n = 4 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const rr = Math.random() * 0.45 * s;
      m4.makeTranslation(x + Math.cos(a) * rr, 0.42 * s + Math.random() * 0.1, z + Math.sin(a) * rr);
      flowers.push({ m: m4.clone(), c: new THREE.Color(flowerCols[Math.floor(Math.random() * flowerCols.length)]) });
    }
  };
  const ring = new THREE.Mesh(new THREE.RingGeometry(3.2, 4.4, 48), new THREE.MeshStandardMaterial({ color: 0x5a3e25, roughness: 1 }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.07;
  scene.add(ring);
  const ringCurb = new THREE.Mesh(new THREE.CylinderGeometry(4.55, 4.55, 0.35, 48, 1, true), st);
  ringCurb.position.y = 0.17;
  scene.add(ringCurb);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    addBush(Math.cos(a) * 3.8, Math.sin(a) * 3.8, 0.8 + Math.random() * 0.3);
  }
  out.circles.push({ x: 0, z: 0, r: 4.5 });
  for (const bd of L.beds!) {
    const border = new THREE.Mesh(new THREE.BoxGeometry(bd.w + 0.3, 0.4, bd.d + 0.3), st);
    border.position.set(bd.x, 0.2, bd.z);
    border.castShadow = border.receiveShadow = true;
    scene.add(border);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(bd.w, 0.05, bd.d), new THREE.MeshStandardMaterial({ color: 0x4a3420, roughness: 1 }));
    soil.position.set(bd.x, 0.42, bd.z);
    scene.add(soil);
    const nx = Math.max(1, Math.round(bd.w / 1));
    const nz = Math.max(1, Math.round(bd.d / 1));
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) addBush(bd.x - bd.w / 2 + (i + 0.5) * (bd.w / nx), bd.z - bd.d / 2 + (j + 0.5) * (bd.d / nz), 0.75 + Math.random() * 0.25);
    out.boxes.push({ x: bd.x, z: bd.z, hw: bd.w / 2 + 0.2, hd: bd.d / 2 + 0.2 });
  }
  // البوشات فوق الأحواض شوي
  const bushGeo = bushGeometry(0.55);
  const bushMesh = new THREE.InstancedMesh(bushGeo, leafMat(), bushes.length);
  bushes.forEach((m, i) => {
    m.elements[13] += 0.35;
    bushMesh.setMatrixAt(i, m);
  });
  bushMesh.castShadow = bushMesh.receiveShadow = true;
  scene.add(bushMesh);
  const flowerMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.11, 1), new THREE.MeshStandardMaterial({ roughness: 0.6 }), flowers.length);
  flowers.forEach((f2, i) => {
    f2.m.elements[13] += 0.35;
    flowerMesh.setMatrixAt(i, f2.m);
    flowerMesh.setColorAt(i, f2.c);
  });
  scene.add(flowerMesh);

  // أشجار
  const tm = leafMat();
  for (const [i, [x, z, s]] of L.trees!.entries()) {
    const t = new THREE.Mesh(treeGeometry(i), tm);
    t.position.set(x, 0, z);
    t.scale.setScalar(s);
    t.rotation.y = i * 1.7;
    t.castShadow = t.receiveShadow = true;
    scene.add(t);
    out.circles.push({ x, z, r: 0.5 * s });
  }
  // صف أشجار ورا المباني
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const r = 34 + (i % 3) * 4;
    const t = new THREE.Mesh(treeGeometry(100 + i), tm);
    t.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    t.scale.setScalar(1.2 + (i % 4) * 0.15);
    scene.add(t);
  }

  // مقاعد وفوانيس
  for (const [x, z, r] of L.benches!) {
    const b = bench();
    b.position.set(x, 0, z);
    b.rotation.y = r;
    scene.add(b);
    out.boxes.push({ x, z, hw: Math.abs(Math.sin(r)) > 0.5 ? 0.4 : 1.1, hd: Math.abs(Math.sin(r)) > 0.5 ? 1.1 : 0.4 });
  }
  for (const [x, z] of L.lamps) {
    const l = lamp(out);
    l.position.set(x, 0, z);
    scene.add(l);
    out.circles.push({ x, z, r: 0.35 });
  }

  // مدينة بالخلفية: قباب وبيوت
  const bg = new THREE.Group();
  const bgSpots: [number, number, number][] = [];
  for (let i = 0; i < 18; i++) {
    const x = -30 + i * 3.6;
    bgSpots.push([x, -40 - (i % 3) * 3, 4 + (i % 4) * 1.5]);
  }
  for (const [x, z, h] of bgSpots) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(3.2, h, 3.2), pbrMaterial(brick(["#ecd8b0", "#e4c9a0", "#f0e0c0"][Math.abs(Math.round(x)) % 3]), [0.8, h / 4]));
    m.position.set(x, h / 2, z);
    bg.add(m);
  }
  for (const [x, z, kind] of [[-20, -38, 0], [20, -37, 1], [-9, -44, 1], [11, -45, 0]] as const) {
    const d = kind ? blueDome(2) : onionDome(1.8, "karbala");
    d.position.set(x, 8, z);
    bg.add(d);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2, 2.2, 8, 16), pbrMaterial(brick("#e8d2a6"), [2, 2]));
    base.position.set(x, 4, z);
    bg.add(base);
  }
  scene.add(bg);

  const update = (t: number) => {
    for (const [i, p] of portals.entries()) {
      const gm = (p.userData.glow as THREE.Mesh).material as THREE.MeshBasicMaterial;
      const k = 1.45 + Math.sin(t * 2.2 + i) * 0.2;
      gm.color.setRGB(k, k * 0.94, k * 0.8);
    }
    for (const s of spin) s.rotation.y = t * 0.8;
    jet.scale.y = 1 + Math.sin(t * 6) * 0.08;
    fall.rotation.y = t * 0.3;
  };
  return { update };
}
