// شخصيات بأسلوب الكرتون ثلاثي الأبعاد (راس كبير وعيون كبيرة): الطفل اللاعب، وعلي وفاطمة المساعدين
// - ولد: شعر بني وعصابة خضرا «يا حسين»، دشداشة سودا بنقشة، وشال أخضر بتطريز ذهبي
// - علي: عمامة خضرا بحزام ذهبي وطرفها نازل، دشداشة سودا وشال مطرّز
// - بنت / فاطمة: حجاب وعباية سودا، وتطريز أحمر على الأطراف وشال أحمر

import * as THREE from "three";

import { EYE_COLORS, HAIR_COLORS, LOOK0, OUTFITS, SKINS, type Look } from "./looks";

export type CharKind = "boy" | "girl" | "ali" | "fatima" | "grandpa" | "maryam" | "hoopoe";
export type { Look };

function tex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  document.fonts?.ready.then(() => {
    draw(g);
    t.needsUpdate = true;
  });
  return t;
}

const amiri = () => getComputedStyle(document.documentElement).getPropertyValue("--font-amiri").trim() || "serif";

// قماش أسود بنقشة خفيفة (مثل الدشداشة المطرّزة)
let damaskTex: THREE.CanvasTexture | null = null;
function damask() {
  damaskTex ??= tex(
    128,
    128,
    (g) => {
      g.fillStyle = "#18171a";
      g.fillRect(0, 0, 128, 128);
      g.strokeStyle = "rgba(255,255,255,.06)";
      g.lineWidth = 2;
      for (const [x, y] of [[32, 32], [96, 96], [96, 32], [32, 96]]) {
        g.beginPath();
        g.ellipse(x, y, 12, 18, 0, 0, Math.PI * 2);
        g.stroke();
        g.beginPath();
        g.moveTo(x - 14, y);
        g.lineTo(x + 14, y);
        g.stroke();
      }
    },
    [6, 6],
  );
  return damaskTex;
}

// شريط تطريز (للشال والأطراف)
function embroidery(base: string, thread: string, text?: string) {
  return tex(1024, 96, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 1024, 96);
    g.fillStyle = thread;
    g.fillRect(0, 6, 1024, 5);
    g.fillRect(0, 85, 1024, 5);
    for (let x = 0; x < 1024; x += 24) {
      g.beginPath();
      g.moveTo(x, 16);
      g.lineTo(x + 12, 24);
      g.lineTo(x + 24, 16);
      g.lineTo(x + 12, 20);
      g.fill();
      g.beginPath();
      g.moveTo(x, 80);
      g.lineTo(x + 12, 72);
      g.lineTo(x + 24, 80);
      g.lineTo(x + 12, 76);
      g.fill();
    }
    if (text) {
      g.font = `bold 46px ${amiri()}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.direction = "rtl";
      for (const x of [180, 520, 860]) g.fillText(text, x, 50);
    } else {
      for (let x = 20; x < 1024; x += 60) {
        g.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          const r = k % 2 ? 7 : 15;
          g.lineTo(x + Math.cos(a) * r, 48 + Math.sin(a) * r);
        }
        g.fill();
      }
    }
  });
}

// قماش منقوش بورد صغير (لحجاب ولبس البنت)
function floral(base: string, dots: string[]) {
  return tex(
    256,
    256,
    (g) => {
      g.fillStyle = base;
      g.fillRect(0, 0, 256, 256);
      let k = 0;
      for (let y = 16; y < 256; y += 42)
        for (let x = (y / 42) % 2 ? 36 : 14; x < 256; x += 44) {
          g.fillStyle = dots[k++ % dots.length];
          for (let p = 0; p < 5; p++) {
            const a = (p / 5) * Math.PI * 2;
            g.beginPath();
            g.arc(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 6, 0, Math.PI * 2);
            g.fill();
          }
          g.fillStyle = "#fff3c4";
          g.beginPath();
          g.arc(x, y, 4, 0, Math.PI * 2);
          g.fill();
        }
    },
    [2, 2],
  );
}

// نقشة الطاقية البيضا
function kufiTex() {
  return tex(512, 128, (g) => {
    g.fillStyle = "#fbfaf6";
    g.fillRect(0, 0, 512, 128);
    g.strokeStyle = "#d9d3c4";
    g.lineWidth = 3;
    for (let x = 0; x < 512; x += 32) {
      g.beginPath();
      g.moveTo(x, 20);
      g.lineTo(x + 16, 40);
      g.lineTo(x + 32, 20);
      g.stroke();
      g.beginPath();
      g.arc(x + 16, 80, 9, 0, Math.PI * 2);
      g.stroke();
    }
  });
}

// ريش مخطط أسود وأبيض (جناح الهدهد)
function stripes() {
  return tex(128, 128, (g) => {
    g.fillStyle = "#1c1a18";
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = "#f5efe2";
    for (let x = 10; x < 128; x += 28) g.fillRect(x, 0, 11, 128);
  });
}

const std = (color: THREE.ColorRepresentation, roughness = 0.7, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, ...extra });

function book(cover: number, accent: number) {
  const b = new THREE.Group();
  b.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.06), std(cover, 0.5)));
  const pages = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.245, 0.07), std(0xfff6dc));
  pages.position.x = 0.012;
  b.add(pages);
  const orn = new THREE.Mesh(new THREE.CircleGeometry(0.05, 8), std(accent, 0.3, { metalness: 0.6 }));
  orn.position.z = 0.032;
  b.add(orn);
  return b;
}

// ── طائر السلام: هدهد صغير يطير جنب الطفل
function makeHoopoe() {
  const g = new THREE.Group();
  const bird = new THREE.Group();
  bird.position.y = 1.55;
  g.add(bird);
  const feather = std(0xd98c52, 0.75);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 18), feather);
  body.scale.set(0.9, 0.85, 1.3);
  bird.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14), std(0xf2c79a, 0.8));
  belly.scale.set(0.85, 0.8, 1.1);
  belly.position.set(0, -0.04, 0.05);
  bird.add(belly);
  const head = new THREE.Group();
  head.position.set(0, 0.17, 0.2);
  bird.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 16), feather));
  for (const sd of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), std(0x111111, 0.15));
    e.position.set(sd * 0.085, 0.03, 0.08);
    head.add(e);
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    sh.position.set(sd * 0.085 + 0.01, 0.045, 0.11);
    head.add(sh);
  }
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.3, 10), std(0x3a3430, 0.4));
  beak.rotation.x = Math.PI / 2 + 0.25;
  beak.position.set(0, -0.03, 0.26);
  head.add(beak);
  // التاج: ريش برتقالي برؤوس سودا
  for (let i = 0; i < 7; i++) {
    const a = -0.9 + (i / 6) * 1.8;
    const f = new THREE.Group();
    f.position.set(0, 0.08, 0.02);
    f.rotation.x = a - 0.35;
    const quill = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.24, 8), std(0xe79a4c));
    quill.rotation.x = Math.PI;
    quill.position.y = 0.12;
    quill.scale.z = 0.35;
    f.add(quill);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), std(0x1a1716));
    tip.scale.set(1, 1.3, 0.4);
    tip.position.y = 0.24;
    f.add(tip);
    head.add(f);
  }
  const stripeM = new THREE.MeshStandardMaterial({ map: stripes(), roughness: 0.7, side: THREE.DoubleSide });
  const wings: THREE.Group[] = [];
  for (const sd of [-1, 1]) {
    const w = new THREE.Group();
    w.position.set(sd * 0.15, 0.04, -0.02);
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 10), stripeM);
    wing.scale.set(1.2, 0.12, 0.75);
    wing.position.x = sd * 0.18;
    w.add(wing);
    bird.add(w);
    wings.push(w);
  }
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.26), stripeM);
  tail.position.set(0, 0.02, -0.33);
  tail.rotation.x = -0.25;
  bird.add(tail);
  // جنطة صغيرة
  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.05), std(0x8a5a2b));
  bag.position.set(0.13, -0.12, 0.08);
  bird.add(bag);
  for (const sd of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6), std(0x6b625a));
    leg.position.set(sd * 0.05, -0.2, 0);
    bird.add(leg);
  }
  bird.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });
  const animate = (walk: number, t: number) => {
    const f = Math.sin(t * (12 + walk * 8));
    wings[0].rotation.z = -0.25 - f * 0.65;
    wings[1].rotation.z = 0.25 + f * 0.65;
    bird.position.y = 1.55 + Math.sin(t * 2.4) * 0.08;
    bird.rotation.x = walk * 0.15;
    head.rotation.y = Math.sin(t * 0.9) * 0.3 * (1 - walk);
  };
  return { group: g, animate };
}

export function makeCharacter(kind: CharKind, look: Look = LOOK0) {
  if (kind === "hoopoe") return makeHoopoe();
  const L = { ...LOOK0, ...look };
  const g = new THREE.Group();
  const female = kind === "girl" || kind === "fatima" || kind === "maryam";
  const player = kind === "boy" || kind === "girl";
  const fit = player ? OUTFITS[kind][L.outfit % 3] : null;
  const cover = player ? L.cover : 0;
  const short = kind === "boy" && cover === 1;
  const hairC = player ? HAIR_COLORS[L.hairColor % 3] : kind === "grandpa" ? "#e9e6e0" : "#5a3720";
  const skin = std(player ? SKINS[L.skin % 3] : kind === "grandpa" ? 0xeab995 : 0xf4cdb0, 0.55);
  const robe =
    kind === "grandpa"
      ? std(0xefe6d2, 0.85)
      : kind === "maryam"
        ? std(0x7a5a44, 0.85)
        : fit?.kind === "vest"
          ? std(fit.a, 0.8)
          : fit?.kind === "floral"
            ? new THREE.MeshStandardMaterial({ map: floral(fit.a, [fit.b, "#ffffff", fit.b]), roughness: 0.8 })
            : short
              ? std(0x2f6fc0, 0.8)
              : new THREE.MeshStandardMaterial({ map: damask(), roughness: 0.85, color: 0xffffff });
  const shoeM = std(kind === "grandpa" ? 0x6b4423 : 0x141210, 0.4);

  // ── الرجلين والحذا (فوق الركبة: الرجل مكشوفة)
  const legs: THREE.Group[] = [];
  for (const sd of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(sd * 0.1, 0.34, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.18, 4, 10), short ? skin : robe);
    leg.position.y = -0.17;
    hip.add(leg);
    if (short) {
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.14, 14), std(0x5d6b7c));
      sh.position.y = 0.04;
      hip.add(sh);
    }
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), shoeM);
    shoe.scale.set(0.9, 0.55, 1.45);
    shoe.position.set(0, -0.31, 0.04);
    hip.add(shoe);
    g.add(hip);
    legs.push(hip);
  }

  // ── الجسم (دشداشة / عباية / تيشيرت) بشكل جرس
  const prof = (short
    ? [[0, 0.46], [0.27, 0.46], [0.25, 0.6], [0.22, 0.76], [0.22, 0.86], [0.12, 0.93], [0.06, 0.95]]
    : female
      ? [[0, 0.1], [0.36, 0.1], [0.33, 0.3], [0.27, 0.55], [0.22, 0.75], [0.21, 0.86], [0.12, 0.93], [0.06, 0.95]]
      : [[0, 0.16], [0.3, 0.16], [0.28, 0.35], [0.24, 0.58], [0.22, 0.76], [0.22, 0.86], [0.12, 0.93], [0.06, 0.95]]
  ).map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(24), 32), robe);
  body.scale.z = 0.86;
  g.add(body);
  if (short) {
    const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.14, 24), std(0x5d6b7c));
    shorts.scale.z = 0.86;
    shorts.position.y = 0.42;
    g.add(shorts);
  }
  // تطريز طرف الثوب
  const hemTex =
    fit?.kind === "vest"
      ? embroidery("#f4f1ea", fit.b)
      : fit?.kind === "floral"
        ? embroidery(fit.b, "#ffffff")
        : kind === "grandpa"
          ? embroidery("#efe6d2", "#b08a4a")
          : kind === "maryam"
            ? embroidery("#7a5a44", "#e9c29a")
            : embroidery("#16151a", female ? "#c4232f" : "#c9a24a");
  hemTex.wrapS = THREE.RepeatWrapping;
  hemTex.repeat.set(2, 1);
  if (!short) {
    const hemR = female ? 0.355 : 0.3;
    const hem = new THREE.Mesh(new THREE.CylinderGeometry(hemR - 0.01, hemR + 0.005, female ? 0.12 : 0.06, 32, 1, true), new THREE.MeshStandardMaterial({ map: hemTex, roughness: 0.7 }));
    hem.scale.z = 0.86;
    hem.position.y = (female ? 0.1 : 0.16) + (female ? 0.06 : 0.03);
    g.add(hem);
  }
  // حزام
  const beltColor = fit && fit.kind !== "dish" ? fit.b : kind === "maryam" ? "#4a3426" : kind === "grandpa" ? "#8a5a2e" : "#0e0d10";
  if (!short) {
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.24, 0.1, 32, 1, true), std(beltColor, 0.6));
    belt.scale.z = 0.86;
    belt.position.y = 0.6;
    g.add(belt);
  }
  // شال أحمر مطرّز للمرشدين علي وفاطمة
  if (kind === "ali" || kind === "fatima") {
    const sashTex = embroidery("#b3141f", female ? "#e9c29a" : "#e1b04a", kind === "ali" ? "يا علي" : "يا زهراء");
    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.27, 0.1, 32, 1, true), new THREE.MeshStandardMaterial({ map: sashTex, roughness: 0.6, side: THREE.DoubleSide }));
    sash.scale.z = 0.9;
    sash.position.y = 0.74;
    sash.rotation.z = 0.62;
    g.add(sash);
  }

  // صدرية مفتوحة من قدّام (ولد بالثوب الأبيض، والجد)
  if (fit?.kind === "vest" || kind === "grandpa") {
    const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.275, 0.4, 32, 1, true, 0.45, Math.PI * 2 - 0.9), std(fit ? fit.b : "#7a4f2a", 0.75, { side: THREE.DoubleSide }));
    vest.scale.z = 0.88;
    vest.position.y = 0.7;
    g.add(vest);
  }
  if (fit?.kind === "vest") {
    // جنطة على الظهر
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 0.14, 2, 2, 2), std(0x2f6fc0, 0.6));
    pack.position.set(0, 0.72, -0.27);
    g.add(pack);
    const flap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(0x1f4f99, 0.6));
    flap.scale.set(1, 0.5, 0.5);
    flap.position.set(0, 0.88, -0.27);
    g.add(flap);
    for (const sd of [-1, 1]) {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 6, 16, Math.PI), std(0x1f4f99));
      strap.rotation.set(0, Math.PI / 2, Math.PI / 2);
      strap.position.set(sd * 0.14, 0.76, -0.1);
      g.add(strap);
    }
  }

  // ── اليدين (الكم قصير بالتيشيرت)
  const arms: THREE.Group[] = [];
  for (const sd of [-1, 1]) {
    const sh = new THREE.Group();
    sh.position.set(sd * 0.23, 0.86, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, short ? 0.08 : 0.26, 4, 12), robe);
    sleeve.position.y = short ? -0.07 : -0.16;
    sh.add(sleeve);
    if (short) {
      const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.2, 4, 10), skin);
      fore.position.y = -0.24;
      sh.add(fore);
    } else {
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.06, 16, 1, true), new THREE.MeshStandardMaterial({ map: hemTex, roughness: 0.7 }));
      cuff.position.y = -0.32;
      sh.add(cuff);
    }
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 10), skin);
    hand.position.y = -0.38;
    sh.add(hand);
    sh.rotation.z = sd * 0.12;
    if (sd === -1 && (kind === "ali" || kind === "fatima" || kind === "maryam")) {
      // المرشد شايل كتاب: قرآن أخضر، والمعلمة كتب ملوّنة
      const bk = book(kind === "maryam" ? 0x2f6fc0 : 0x167a3a, 0xe1b04a);
      bk.position.set(0.06, -0.4, 0.1);
      bk.rotation.set(0.2, 0.3, 0.2);
      sh.add(bk);
      if (kind === "maryam") {
        const b2 = book(0xc96a3b, 0xfff3c4);
        b2.position.set(0.06, -0.4, 0.17);
        b2.rotation.set(0.2, 0.3, 0.25);
        sh.add(b2);
      }
      sh.userData.holding = true;
    }
    if (sd === 1 && kind === "grandpa") {
      // عصا الجد
      const cane = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.95, 8), std(0x6b4423, 0.6));
      cane.position.set(0, -0.82, 0.05);
      sh.add(cane);
      const knob = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.022, 8, 12, Math.PI), std(0x6b4423, 0.6));
      knob.position.set(-0.06, -0.36, 0.05);
      sh.add(knob);
    }
    g.add(sh);
    arms.push(sh);
  }

  // ── الراس (كبير)
  const headY = 1.24;
  const head = new THREE.Group();
  head.position.y = headY;
  g.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.31, 36, 28), skin);
  skull.scale.set(1, 0.98, 0.95);
  head.add(skull);
  const cheeks = new THREE.Mesh(new THREE.SphereGeometry(0.26, 28, 20), skin);
  cheeks.scale.set(1, 0.8, 0.9);
  cheeks.position.set(0, -0.08, 0.04);
  head.add(cheeks);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.14, 12), skin);
  neck.position.y = 0.98;
  g.add(neck);

  // عيون كبيرة لامعة
  const white = std(0xffffff, 0.25);
  const iris = std(player ? EYE_COLORS[L.eyes % 3] : 0x5a3a1e, 0.15);
  const pupil = std(0x0c0806, 0.1);
  const shine = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lash = std(0x1a120c, 0.6);
  const old = kind === "grandpa";
  for (const sd of [-1, 1]) {
    const e = new THREE.Group();
    e.position.set(sd * 0.115, 0.0, 0.25);
    e.rotation.y = sd * 0.28;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.078, 20, 16), white);
    ball.scale.set(0.95, old ? 0.8 : 1.1, 0.55);
    e.add(ball);
    const ir = new THREE.Mesh(new THREE.SphereGeometry(0.056, 20, 16), iris);
    ir.scale.set(1, old ? 0.8 : 1.08, 0.4);
    ir.position.z = 0.028;
    e.add(ir);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), pupil);
    pu.scale.set(1, 1.08, 0.4);
    pu.position.z = 0.04;
    e.add(pu);
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), shine);
    sp.position.set(0.018, 0.024, 0.05);
    e.add(sp);
    const lid = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.01, 6, 20, Math.PI), lash);
    lid.position.set(0, 0.012, 0.02);
    lid.scale.set(1, 1.15, 1);
    e.add(lid);
    head.add(e);
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(old ? 0.018 : 0.011, 0.06, 4, 8), std(old ? 0xf2f0ea : 0x4a2c16));
    brow.rotation.z = Math.PI / 2 - sd * 0.18;
    brow.position.set(sd * 0.115, 0.115, 0.27);
    head.add(brow);
    const blush = new THREE.Mesh(new THREE.CircleGeometry(0.045, 16), new THREE.MeshBasicMaterial({ color: 0xf08a8a, transparent: true, opacity: 0.4, depthWrite: false }));
    blush.position.set(sd * 0.17, -0.1, 0.25);
    blush.rotation.y = sd * 0.55;
    head.add(blush);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(old ? 0.035 : 0.025, 12, 8), skin);
  nose.scale.set(1, 0.8, 0.9);
  nose.position.set(0, -0.06, 0.3);
  head.add(nose);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.009, 6, 16, Math.PI), std(0xa8484a));
  smile.rotation.z = Math.PI;
  smile.position.set(0, -0.13, 0.27);
  head.add(smile);

  if (kind === "maryam") {
    // نظارة المعلمة
    const fr = std(0x6b4423, 0.4);
    for (const sd of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.009, 8, 24), fr);
      ring.position.set(sd * 0.115, 0.0, 0.31);
      head.add(ring);
    }
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.08, 6), fr);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.01, 0.32);
    head.add(bridge);
  }

  const hairM = std(hairC, 0.8);
  const addEars = () => {
    for (const sd of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), skin);
      ear.scale.set(0.5, 1, 0.8);
      ear.position.set(sd * 0.3, -0.02, 0);
      head.add(ear);
    }
  };
  // شعر الولد: مرتّب / مجعّد / واقف
  const boyHair = (style: number) => {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.325, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52), hairM);
    cap.rotation.x = -0.32;
    cap.position.set(0, 0.02, -0.02);
    head.add(cap);
    if (style === 1) {
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2 * 2.3;
        const r = 0.12 + (i % 3) * 0.07;
        const c = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), hairM);
        c.position.set(Math.cos(a) * r, 0.24 + (0.3 - r) * 0.4, Math.sin(a) * r * 0.9 - 0.01);
        head.add(c);
      }
    } else if (style === 2) {
      for (let i = 0; i < 9; i++) {
        const s = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 8), hairM);
        const x = -0.2 + (i % 5) * 0.1;
        const z = i < 5 ? 0.12 : -0.04;
        s.position.set(x + (i < 5 ? 0 : 0.05), 0.3, z);
        s.rotation.set(z * 1.6, 0, -x * 1.4);
        head.add(s);
      }
    }
    for (let i = 0; i < 5; i++) {
      const lock = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), hairM);
      lock.scale.set(1, 0.6, 0.7);
      lock.position.set(-0.16 + i * 0.08, 0.18 - Math.abs(i - 2) * 0.015, 0.24);
      head.add(lock);
    }
  };
  // عمامة ملفوفة (خضرا لعلي، بيضا للجد)
  const turban = (color: number, withBand: boolean) => {
    const m = std(color, 0.7);
    for (const [y, r, tt, tilt] of [[0.13, 0.31, 0.09, 0.1], [0.21, 0.3, 0.09, -0.08], [0.29, 0.27, 0.085, 0.12], [0.36, 0.21, 0.08, -0.05]] as const) {
      const w = new THREE.Mesh(new THREE.TorusGeometry(r, tt, 12, 40), m);
      w.rotation.set(Math.PI / 2 + tilt, 0, 0);
      w.position.y = y;
      head.add(w);
    }
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), m);
    top.scale.y = 0.6;
    top.position.y = 0.38;
    head.add(top);
    if (withBand) {
      const bandTex = embroidery("#167a3a", "#e1b04a");
      bandTex.wrapS = THREE.RepeatWrapping;
      bandTex.repeat.set(1.5, 1);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.345, 0.335, 0.075, 40, 1, true), std(0xffffff, 0.5, { map: bandTex, metalness: 0.2 }));
      band.position.y = 0.15;
      band.rotation.x = -0.06;
      head.add(band);
      const tailTex = embroidery("#167a3a", "#e1b04a");
      tailTex.rotation = Math.PI / 2;
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.62, 0.03), std(0xffffff, 0.7, { map: tailTex }));
      tail.position.set(-0.24, -0.28, -0.2);
      tail.rotation.set(0.25, 0.4, 0.12);
      head.add(tail);
    }
  };
  // حجاب يلف الراس والرقبة (open: الشعر يبين من قدّام)
  const hijab = (mat: THREE.Material, open: boolean) => {
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.35, 36, 26, Math.PI / 2 + 0.85, Math.PI * 2 - 1.7, 0, Math.PI * 0.82), mat);
    hood.position.set(0, 0.01, -0.02);
    if (open) {
      hood.rotation.x = -0.35;
      hood.position.set(0, 0.0, -0.07);
      const fringe = new THREE.Mesh(new THREE.SphereGeometry(0.32, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), hairM);
      fringe.rotation.x = 0.15;
      fringe.position.set(0, 0.02, 0.0);
      head.add(fringe);
    }
    head.add(hood);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.045, 10, 40), mat);
    rim.scale.set(0.98, 1.12, 1);
    rim.position.set(0, -0.02, open ? 0.12 : 0.18);
    if (open) rim.rotation.x = -0.35;
    head.add(rim);
    const cape = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.33, 0.42, 32, 1, true), mat);
    cape.scale.z = 0.92;
    cape.position.set(0, 0.84, -0.01);
    g.add(cape);
  };

  if (kind === "boy") {
    addEars();
    boyHair(L.hair % 3);
    if (fit?.kind === "vest") {
      const kt = kufiTex();
      kt.wrapS = THREE.RepeatWrapping;
      const kufi = new THREE.Mesh(new THREE.SphereGeometry(0.335, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), std(0xffffff, 0.8, { map: kt }));
      kufi.position.y = 0.04;
      kufi.rotation.x = -0.12;
      head.add(kufi);
    }
  } else if (kind === "ali") {
    addEars();
    boyHair(0);
    turban(0x167a3a, true);
  } else if (kind === "grandpa") {
    addEars();
    turban(0xf4f1ea, false);
    // لحية بيضا وشوارب
    const beardM = std(0xf2f0ea, 0.9);
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 18, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65), beardM);
    beard.scale.set(1, 1.15, 0.85);
    beard.position.set(0, -0.08, 0.05);
    head.add(beard);
    for (const sd of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.08, 4, 8), beardM);
      m.rotation.z = Math.PI / 2 + sd * 0.35;
      m.position.set(sd * 0.05, -0.1, 0.29);
      head.add(m);
    }
    smile.position.y = -0.16;
  } else if (kind === "maryam") {
    hijab(std(0x9a8470, 0.8, { side: THREE.DoubleSide }), false);
  } else if (kind === "fatima") {
    hijab(new THREE.MeshStandardMaterial({ map: damask(), roughness: 0.8, side: THREE.DoubleSide }), false);
    const et = embroidery("#16151a", "#c4232f");
    et.wrapS = THREE.RepeatWrapping;
    et.repeat.set(2, 1);
    const edge = new THREE.Mesh(new THREE.CylinderGeometry(0.335, 0.335, 0.05, 32, 1, true), std(0xffffff, 0.7, { map: et }));
    edge.position.set(0, 0.64, -0.01);
    edge.scale.z = 0.92;
    g.add(edge);
  } else {
    // البنت: حسب خيار الستر
    const mat =
      fit?.kind === "abaya"
        ? new THREE.MeshStandardMaterial({ map: damask(), roughness: 0.8, side: THREE.DoubleSide })
        : new THREE.MeshStandardMaterial({ map: floral(fit!.b, ["#ffffff", fit!.a, "#7cc6f0"]), roughness: 0.8, side: THREE.DoubleSide });
    if (cover === 2) {
      addEars();
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.33, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.55), hairM);
      cap.rotation.x = -0.25;
      head.add(cap);
      const back = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 18), hairM);
      back.scale.set(1.05, 1.1, 0.8);
      back.position.set(0, -0.06, -0.1);
      head.add(back);
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.3, 4, 10), hairM);
      tail.position.set(0, -0.2, -0.3);
      tail.rotation.x = 0.4;
      head.add(tail);
    } else hijab(mat, cover === 1);
  }

  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });
  if (kind === "grandpa" || kind === "maryam") g.scale.setScalar(1.14);

  const animate = (walk: number, t: number, speed = 1) => {
    const s = Math.sin(t * 10 * speed) * walk;
    legs[0].rotation.x = s * 0.7;
    legs[1].rotation.x = -s * 0.7;
    arms[0].rotation.x = arms[0].userData.holding ? -0.9 - s * 0.15 : -s * 0.6;
    arms[1].rotation.x = kind === "grandpa" ? -0.25 - s * 0.2 : s * 0.6;
    body.rotation.y = s * 0.06;
    head.rotation.z = Math.sin(t * 1.6) * 0.03 * (1 - walk);
    head.position.y = headY + Math.sin(t * 2.2) * 0.008 * (1 - walk);
  };
  return { group: g, animate };
}
