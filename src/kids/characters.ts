// شخصيات بأسلوب الكرتون ثلاثي الأبعاد (راس كبير وعيون كبيرة): الطفل اللاعب، وعلي وفاطمة المساعدين
// - ولد: شعر بني وعصابة خضرا «يا حسين»، دشداشة سودا بنقشة، وشال أخضر بتطريز ذهبي
// - علي: عمامة خضرا بحزام ذهبي وطرفها نازل، دشداشة سودا وشال مطرّز
// - بنت / فاطمة: حجاب وعباية سودا، وتطريز أحمر على الأطراف وشال أحمر

import * as THREE from "three";

export type CharKind = "boy" | "girl" | "ali" | "fatima";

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

export function makeCharacter(kind: CharKind) {
  const g = new THREE.Group();
  const female = kind === "girl" || kind === "fatima";
  const skin = new THREE.MeshStandardMaterial({ color: 0xf4cdb0, roughness: 0.55 });
  const robe = new THREE.MeshStandardMaterial({ map: damask(), roughness: 0.85, color: 0xffffff });
  const shoeM = new THREE.MeshStandardMaterial({ color: 0x141210, roughness: 0.4 });
  const accent = female ? "#b3141f" : "#0f6b3a";
  const thread = female ? "#e9c29a" : "#e1b04a";

  // ── الرجلين والحذا
  const legs: THREE.Group[] = [];
  for (const sd of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(sd * 0.1, 0.34, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.18, 4, 10), robe);
    leg.position.y = -0.17;
    hip.add(leg);
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), shoeM);
    shoe.scale.set(0.9, 0.55, 1.45);
    shoe.position.set(0, -0.31, 0.04);
    hip.add(shoe);
    g.add(hip);
    legs.push(hip);
  }

  // ── الجسم (دشداشة / عباية) بشكل جرس
  const prof = (female
    ? [[0, 0.1], [0.36, 0.1], [0.33, 0.3], [0.27, 0.55], [0.22, 0.75], [0.21, 0.86], [0.12, 0.93], [0.06, 0.95]]
    : [[0, 0.16], [0.3, 0.16], [0.28, 0.35], [0.24, 0.58], [0.22, 0.76], [0.22, 0.86], [0.12, 0.93], [0.06, 0.95]]
  ).map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(24), 32), robe);
  body.scale.z = 0.86;
  g.add(body);
  // تطريز طرف الثوب
  const hemTex = embroidery("#16151a", female ? "#c4232f" : "#c9a24a");
  hemTex.wrapS = THREE.RepeatWrapping;
  hemTex.repeat.set(2, 1);
  const hemR = female ? 0.355 : 0.3;
  const hem = new THREE.Mesh(new THREE.CylinderGeometry(hemR - 0.01, hemR + 0.005, female ? 0.12 : 0.06, 32, 1, true), new THREE.MeshStandardMaterial({ map: hemTex, roughness: 0.7 }));
  hem.scale.z = 0.86;
  hem.position.y = (female ? 0.1 : 0.16) + (female ? 0.06 : 0.03);
  g.add(hem);
  // حزام عريض
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.24, 0.1, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0x0e0d10, roughness: 0.6 }));
  belt.scale.z = 0.86;
  belt.position.y = 0.6;
  g.add(belt);
  // الشال المطرّز بالقطري
  const sashTex = embroidery(accent, thread, kind === "ali" ? "يا علي" : kind === "fatima" ? "يا زهراء" : "يا حسين");
  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.27, 0.1, 32, 1, true), new THREE.MeshStandardMaterial({ map: sashTex, roughness: 0.6, side: THREE.DoubleSide }));
  sash.scale.z = 0.9;
  sash.position.y = 0.74;
  sash.rotation.z = 0.62;
  g.add(sash);

  // ── اليدين
  const arms: THREE.Group[] = [];
  for (const sd of [-1, 1]) {
    const sh = new THREE.Group();
    sh.position.set(sd * 0.23, 0.86, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.26, 4, 12), robe);
    sleeve.position.y = -0.16;
    sh.add(sleeve);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.06, 16, 1, true), new THREE.MeshStandardMaterial({ map: hemTex, roughness: 0.7 }));
    cuff.position.y = -0.32;
    sh.add(cuff);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 10), skin);
    hand.position.y = -0.38;
    sh.add(hand);
    sh.rotation.z = sd * 0.12;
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
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
  const iris = new THREE.MeshStandardMaterial({ color: 0x5a3a1e, roughness: 0.15 });
  const pupil = new THREE.MeshStandardMaterial({ color: 0x0c0806, roughness: 0.1 });
  const shine = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lash = new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: 0.6 });
  for (const sd of [-1, 1]) {
    const e = new THREE.Group();
    e.position.set(sd * 0.115, 0.0, 0.25);
    e.rotation.y = sd * 0.28;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.078, 20, 16), white);
    ball.scale.set(0.95, 1.1, 0.55);
    e.add(ball);
    const ir = new THREE.Mesh(new THREE.SphereGeometry(0.056, 20, 16), iris);
    ir.scale.set(1, 1.08, 0.4);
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
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.06, 4, 8), new THREE.MeshStandardMaterial({ color: 0x4a2c16 }));
    brow.rotation.z = Math.PI / 2 - sd * 0.18;
    brow.position.set(sd * 0.115, 0.115, 0.27);
    head.add(brow);
    const blush = new THREE.Mesh(new THREE.CircleGeometry(0.045, 16), new THREE.MeshBasicMaterial({ color: 0xf08a8a, transparent: true, opacity: 0.4, depthWrite: false }));
    blush.position.set(sd * 0.17, -0.1, 0.25);
    blush.rotation.y = sd * 0.55;
    head.add(blush);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 8), skin);
  nose.scale.set(1, 0.8, 0.9);
  nose.position.set(0, -0.06, 0.3);
  head.add(nose);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.009, 6, 16, Math.PI), new THREE.MeshStandardMaterial({ color: 0xa8484a }));
  smile.rotation.z = Math.PI;
  smile.position.set(0, -0.13, 0.27);
  head.add(smile);

  if (!female) {
    for (const sd of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), skin);
      ear.scale.set(0.5, 1, 0.8);
      ear.position.set(sd * 0.3, -0.02, 0);
      head.add(ear);
    }
    const hairM = new THREE.MeshStandardMaterial({ color: 0x5a3720, roughness: 0.8 });
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.325, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52), hairM);
    hair.rotation.x = -0.32;
    hair.position.set(0, 0.02, -0.02);
    head.add(hair);
    // غرّة
    for (let i = 0; i < 5; i++) {
      const lock = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), hairM);
      lock.scale.set(1, 0.6, 0.7);
      lock.position.set(-0.16 + i * 0.08, 0.18 - Math.abs(i - 2) * 0.015, 0.24);
      head.add(lock);
    }
    if (kind === "ali") {
      // عمامة خضرا بحزام ذهبي مطرّز، وطرفها نازل على الكتف
      const green = new THREE.MeshStandardMaterial({ color: 0x167a3a, roughness: 0.7 });
      for (const [y, r, tt, tilt] of [[0.13, 0.31, 0.09, 0.1], [0.21, 0.3, 0.09, -0.08], [0.29, 0.27, 0.085, 0.12], [0.36, 0.21, 0.08, -0.05]] as const) {
        const w = new THREE.Mesh(new THREE.TorusGeometry(r, tt, 12, 40), green);
        w.rotation.set(Math.PI / 2 + tilt, 0, 0);
        w.position.y = y;
        head.add(w);
      }
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), green);
      top.scale.y = 0.6;
      top.position.y = 0.38;
      head.add(top);
      const bandTex = embroidery("#167a3a", "#e1b04a");
      bandTex.wrapS = THREE.RepeatWrapping;
      bandTex.repeat.set(1.5, 1);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.345, 0.335, 0.075, 40, 1, true), new THREE.MeshStandardMaterial({ map: bandTex, roughness: 0.5, metalness: 0.2 }));
      band.position.y = 0.15;
      band.rotation.x = -0.06;
      head.add(band);
      const tailTex = embroidery("#167a3a", "#e1b04a");
      tailTex.rotation = Math.PI / 2;
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.62, 0.03), new THREE.MeshStandardMaterial({ map: tailTex, roughness: 0.7 }));
      tail.position.set(-0.24, -0.28, -0.2);
      tail.rotation.set(0.25, 0.4, 0.12);
      head.add(tail);
    } else {
      // عصابة خضرا «يا حسين»
      const bt = embroidery("#0f6b3a", "#e1b04a", "يا حسين");
      bt.wrapS = THREE.RepeatWrapping;
      bt.repeat.set(1, 1);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.085, 40, 1, true), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.6, side: THREE.DoubleSide }));
      band.position.y = 0.1;
      band.rotation.set(-0.12, Math.PI, 0);
      head.add(band);
    }
  } else {
    // حجاب أسود يلف الراس والرقبة، والوجه مفتوح
    const hij = new THREE.MeshStandardMaterial({ map: damask(), roughness: 0.8, side: THREE.DoubleSide });
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.35, 36, 26, Math.PI / 2 + 0.85, Math.PI * 2 - 1.7, 0, Math.PI * 0.82), hij);
    hood.scale.set(1, 1.02, 1);
    hood.position.set(0, 0.01, -0.02);
    head.add(hood);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.045, 10, 40), hij);
    rim.scale.set(0.98, 1.12, 1);
    rim.position.set(0, -0.02, 0.18);
    head.add(rim);
    const cape = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.33, 0.42, 32, 1, true), hij);
    cape.position.set(0, 0.86 - headY + 0.02, -0.01);
    cape.scale.z = 0.92;
    g.add(cape);
    cape.position.set(0, 0.84, -0.01);
    if (kind === "fatima") {
      // طرف تطريز أحمر على الحجاب
      const et = embroidery("#16151a", "#c4232f");
      et.wrapS = THREE.RepeatWrapping;
      et.repeat.set(2, 1);
      const edge = new THREE.Mesh(new THREE.CylinderGeometry(0.335, 0.335, 0.05, 32, 1, true), new THREE.MeshStandardMaterial({ map: et, roughness: 0.7 }));
      edge.position.set(0, 0.64, -0.01);
      edge.scale.z = 0.92;
      g.add(edge);
    }
  }

  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });

  const animate = (walk: number, t: number, speed = 1) => {
    const s = Math.sin(t * 10 * speed) * walk;
    legs[0].rotation.x = s * 0.7;
    legs[1].rotation.x = -s * 0.7;
    arms[0].rotation.x = -s * 0.6;
    arms[1].rotation.x = s * 0.6;
    body.rotation.y = s * 0.06;
    head.rotation.z = Math.sin(t * 1.6) * 0.03 * (1 - walk);
    head.position.y = headY + Math.sin(t * 2.2) * 0.008 * (1 - walk);
  };
  return { group: g, animate };
}
