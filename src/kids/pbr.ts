// خامات واقعية مرسومة بالكود: لون + نتوءات (normal map) + لمعة (roughness)
// كل خامة ترسم «ارتفاع» بالأبيض والأسود، ومنه نطلع النتوءات حتى الفواصل تغطس والبلاط يبرز

import * as THREE from "three";

type Draw = (g: CanvasRenderingContext2D, s: number) => void;

function canvas(s: number, draw: Draw) {
  const c = document.createElement("canvas");
  c.width = c.height = s;
  draw(c.getContext("2d")!, s);
  return c;
}

// سطح ناعم يتكرر: نسخ الحواف حتى ما يبين خط التكرار
function normalFromHeight(h: HTMLCanvasElement, strength: number) {
  const s = h.width;
  const src = h.getContext("2d")!.getImageData(0, 0, s, s).data;
  const out = document.createElement("canvas");
  out.width = out.height = s;
  const og = out.getContext("2d")!;
  const img = og.createImageData(s, s);
  const at = (x: number, y: number) => src[(((y + s) % s) * s + ((x + s) % s)) * 4] / 255;
  for (let y = 0; y < s; y++)
    for (let x = 0; x < s; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const n = new THREE.Vector3(-dx, dy, 1).normalize();
      const i = (y * s + x) * 4;
      img.data[i] = (n.x * 0.5 + 0.5) * 255;
      img.data[i + 1] = (n.y * 0.5 + 0.5) * 255;
      img.data[i + 2] = (n.z * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  og.putImageData(img, 0, 0);
  return out;
}

function tex(c: HTMLCanvasElement, color: boolean) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

export type PBR = { map: THREE.Texture; normalMap: THREE.Texture; roughnessMap: THREE.Texture };

const cache = new Map<string, { map: HTMLCanvasElement; normal: HTMLCanvasElement; rough: HTMLCanvasElement }>();

function makeSet(key: string, s: number, color: Draw, height: Draw, rough: Draw, strength: number): PBR {
  let c = cache.get(key);
  if (!c) {
    const h = canvas(s, height);
    c = { map: canvas(s, color), normal: normalFromHeight(h, strength), rough: canvas(s, rough) };
    cache.set(key, c);
  }
  // كل مرة خامة جديدة (حتى نقدر نغيّر التكرار) بس الرسم نفسه محفوظ
  return { map: tex(c.map, true), normalMap: tex(c.normal, false), roughnessMap: tex(c.rough, false) };
}

export function pbrMaterial(set: PBR, repeat: [number, number], extra: THREE.MeshStandardMaterialParameters = {}) {
  for (const t of [set.map, set.normalMap, set.roughnessMap]) t.repeat.set(...repeat);
  return new THREE.MeshStandardMaterial({ ...set, roughness: 1, normalScale: new THREE.Vector2(1, 1), ...extra });
}

// عشوائي ثابت (نفس الشكل كل مرة)
function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

/* ───── رخام الأرضية: بلاطات كبيرة بعروق، فواصل غاطسة، ونجمة نحاسية بالتقاطع ───── */

export function marble(tint = "#ece2cf") {
  const n = 4;
  return makeSet(
    "marble" + tint,
    512,
    (g, s) => {
      const t = s / n;
      const base = new THREE.Color(tint);
      const r = rng(7);
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const c = base.clone().offsetHSL(0, (r() - 0.5) * 0.02, (r() - 0.5) * 0.05);
          g.fillStyle = `#${c.getHexString()}`;
          g.fillRect(i * t, j * t, t, t);
          // عروق رخام ناعمة
          for (let k = 0; k < 3; k++) {
            g.strokeStyle = `rgba(${120 + r() * 40},${105 + r() * 30},${90 + r() * 20},${0.06 + r() * 0.1})`;
            g.lineWidth = 0.8 + r() * 2.2;
            g.beginPath();
            const x0 = i * t + r() * t;
            g.moveTo(x0, j * t);
            g.bezierCurveTo(i * t + r() * t, j * t + r() * t, i * t + r() * t, j * t + r() * t, i * t + r() * t, j * t + t);
            g.stroke();
          }
          // حبيبات
          for (let k = 0; k < 140; k++) {
            g.fillStyle = `rgba(90,70,50,${r() * 0.05})`;
            g.fillRect(i * t + r() * t, j * t + r() * t, 1.5, 1.5);
          }
        }
      g.fillStyle = "#b9a888";
      for (let k = 0; k <= n; k++) {
        g.fillRect(k * t - 2, 0, 4, s);
        g.fillRect(0, k * t - 2, s, 4);
      }
      const star8 = (cx: number, cy: number, rr: number, fill: string) => {
        g.fillStyle = fill;
        g.beginPath();
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * Math.PI * 2;
          const q = k % 2 ? rr * 0.55 : rr;
          g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q);
        }
        g.closePath();
        g.fill();
      };
      for (let i = 0; i <= n; i += 2)
        for (let j = 0; j <= n; j += 2) {
          star8(i * t, j * t, 22, "#a7783a");
          star8(i * t, j * t, 11, "#2a5a8c");
        }
    },
    (g, s) => {
      const t = s / n;
      g.fillStyle = "#fff";
      g.fillRect(0, 0, s, s);
      g.fillStyle = "#000";
      for (let k = 0; k <= n; k++) {
        g.fillRect(k * t - 2, 0, 4, s);
        g.fillRect(0, k * t - 2, s, 4);
      }
      g.filter = "blur(1px)";
      g.drawImage(g.canvas, 0, 0);
    },
    (g, s) => {
      const t = s / n;
      g.fillStyle = "#3a3a3a"; // رخام مصقول
      g.fillRect(0, 0, s, s);
      const r = rng(3);
      for (let k = 0; k < 60; k++) {
        g.fillStyle = `rgba(255,255,255,${r() * 0.08})`;
        g.beginPath();
        g.arc(r() * s, r() * s, 10 + r() * 40, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = "#e0e0e0"; // الفواصل خشنة
      for (let k = 0; k <= n; k++) {
        g.fillRect(k * t - 3, 0, 6, s);
        g.fillRect(0, k * t - 3, s, 6);
      }
    },
    3,
  );
}

/* ───── كاشي كربلائي: مربعات مزجّجة فيها وردة ثمانية ونقش ───── */

function kashiTile(g: CanvasRenderingContext2D, x: number, y: number, t: number, deep: boolean) {
  const c = t / 2;
  g.fillStyle = deep ? "#0d2f63" : "#1d5aa8";
  g.fillRect(x, y, t, t);
  // أرابيسك بالزوايا
  g.strokeStyle = deep ? "rgba(70,170,200,.55)" : "rgba(120,210,230,.75)";
  g.lineWidth = t * 0.035;
  for (const [ax, ay] of [[0, 0], [t, 0], [0, t], [t, t]]) {
    g.beginPath();
    g.arc(x + ax, y + ay, t * 0.32, 0, Math.PI * 2);
    g.stroke();
  }
  // نجمة ثمانية
  g.fillStyle = deep ? "#c9a04a" : "#f4efe1";
  g.beginPath();
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2 + Math.PI / 8;
    const q = k % 2 ? t * 0.17 : t * 0.3;
    g.lineTo(x + c + Math.cos(a) * q, y + c + Math.sin(a) * q);
  }
  g.closePath();
  g.fill();
  g.fillStyle = deep ? "#2aa3c4" : "#e0a92c";
  g.beginPath();
  g.arc(x + c, y + c, t * 0.1, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = deep ? "#f4efe1" : "#0f3d78";
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    g.beginPath();
    g.arc(x + c + Math.cos(a) * t * 0.2, y + c + Math.sin(a) * t * 0.2, t * 0.025, 0, Math.PI * 2);
    g.fill();
  }
}

export function kashi(deep = false) {
  const n = 4;
  return makeSet(
    "kashi" + deep,
    512,
    (g, s) => {
      const t = s / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) kashiTile(g, i * t, j * t, t, deep);
      g.fillStyle = "#e9e2d0";
      for (let k = 0; k <= n; k++) {
        g.fillRect(k * t - 1.5, 0, 3, s);
        g.fillRect(0, k * t - 1.5, s, 3);
      }
    },
    (g, s) => {
      const t = s / n;
      g.fillStyle = "#fff";
      g.fillRect(0, 0, s, s);
      // البلاطة محدّبة شوي على الحواف
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const gr = g.createRadialGradient(i * t + t / 2, j * t + t / 2, t * 0.3, i * t + t / 2, j * t + t / 2, t * 0.75);
          gr.addColorStop(0, "#fff");
          gr.addColorStop(1, "#bbb");
          g.fillStyle = gr;
          g.fillRect(i * t, j * t, t, t);
        }
      g.fillStyle = "#000";
      for (let k = 0; k <= n; k++) {
        g.fillRect(k * t - 2, 0, 4, s);
        g.fillRect(0, k * t - 2, s, 4);
      }
    },
    (g, s) => {
      g.fillStyle = "#2a2a2a"; // زجاج لامع
      g.fillRect(0, 0, s, s);
      const t = s / n;
      g.fillStyle = "#d0d0d0";
      for (let k = 0; k <= n; k++) {
        g.fillRect(k * t - 2, 0, 4, s);
        g.fillRect(0, k * t - 2, s, 4);
      }
    },
    2.5,
  );
}

/* ───── حجر طابوق أصفر (جدران البيوت والأعمدة) ───── */

export function brick(tint = "#d9c39a") {
  const rows = 16;
  return makeSet(
    "brick" + tint,
    512,
    (g, s) => {
      const h = s / rows;
      const w = h * 2.6;
      const r = rng(11);
      const base = new THREE.Color(tint);
      g.fillStyle = "#c9b28a";
      g.fillRect(0, 0, s, s);
      for (let j = 0; j < rows; j++)
        for (let x = (j % 2) * -w * 0.5; x < s; x += w) {
          const c = base.clone().offsetHSL((r() - 0.5) * 0.02, 0, (r() - 0.5) * 0.08);
          g.fillStyle = `#${c.getHexString()}`;
          g.fillRect(x + 1.5, j * h + 1.5, w - 3, h - 3);
          if (x + w > s) g.fillRect(x - s + 1.5, j * h + 1.5, w - 3, h - 3);
        }
      for (let k = 0; k < 3000; k++) {
        g.fillStyle = `rgba(80,60,30,${r() * 0.08})`;
        g.fillRect(r() * s, r() * s, 2, 2);
      }
    },
    (g, s) => {
      const h = s / rows;
      const w = h * 2.6;
      g.fillStyle = "#000";
      g.fillRect(0, 0, s, s);
      g.fillStyle = "#fff";
      for (let j = 0; j < rows; j++)
        for (let x = (j % 2) * -w * 0.5; x < s; x += w) {
          g.fillRect(x + 2.5, j * h + 2.5, w - 5, h - 5);
          if (x + w > s) g.fillRect(x - s + 2.5, j * h + 2.5, w - 5, h - 5);
        }
      g.filter = "blur(1.2px)";
      g.drawImage(g.canvas, 0, 0);
    },
    (g, s) => {
      g.fillStyle = "#d8d8d8";
      g.fillRect(0, 0, s, s);
    },
    2,
  );
}

/* ───── ذهب مطروق: لمعة متغيّرة شوي حتى ما يطلع بلاستيك ───── */

export function hammeredGold() {
  return makeSet(
    "gold",
    256,
    (g, s) => {
      g.fillStyle = "#ffffff";
      g.fillRect(0, 0, s, s);
    },
    (g, s) => {
      const r = rng(5);
      g.fillStyle = "#808080";
      g.fillRect(0, 0, s, s);
      for (let k = 0; k < 500; k++) {
        const x = r() * s;
        const y = r() * s;
        const rr = 4 + r() * 10;
        const gr = g.createRadialGradient(x, y, 0, x, y, rr);
        gr.addColorStop(0, "rgba(255,255,255,.25)");
        gr.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = gr;
        g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
      }
    },
    (g, s) => {
      const r = rng(9);
      g.fillStyle = "#3a3a3a";
      g.fillRect(0, 0, s, s);
      for (let k = 0; k < 200; k++) {
        g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "0,0,0"},${r() * 0.12})`;
        g.beginPath();
        g.arc(r() * s, r() * s, 6 + r() * 20, 0, Math.PI * 2);
        g.fill();
      }
    },
    0.8,
  );
}

/* ───── خشب الأبواب والشناشيل ───── */

export function wood() {
  return makeSet(
    "wood",
    256,
    (g, s) => {
      const r = rng(13);
      g.fillStyle = "#6b4122";
      g.fillRect(0, 0, s, s);
      for (let k = 0; k < 90; k++) {
        g.strokeStyle = `rgba(${r() > 0.5 ? "40,20,8" : "140,90,50"},${0.1 + r() * 0.2})`;
        g.lineWidth = 1 + r() * 2;
        const x = r() * s;
        g.beginPath();
        g.moveTo(x, 0);
        g.bezierCurveTo(x + (r() - 0.5) * 10, s * 0.3, x + (r() - 0.5) * 10, s * 0.7, x, s);
        g.stroke();
      }
    },
    (g, s) => {
      g.fillStyle = "#888";
      g.fillRect(0, 0, s, s);
      // ألواح
      g.fillStyle = "#222";
      for (let x = 0; x < s; x += s / 4) g.fillRect(x, 0, 3, s);
    },
    (g, s) => {
      g.fillStyle = "#b0b0b0";
      g.fillRect(0, 0, s, s);
    },
    2,
  );
}

/* ───── ذهب منقوش (داخل الإيوان والأبواب): شبكة نجوم بارزة ───── */

export function goldRelief() {
  const n = 4;
  const lattice = (g: CanvasRenderingContext2D, s: number, lw: number) => {
    const t = s / n;
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= n; j++) {
        const cx = i * t;
        const cy = j * t;
        g.beginPath();
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * Math.PI * 2;
          const q = k % 2 ? t * 0.22 : t * 0.4;
          g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q);
        }
        g.closePath();
        g.lineWidth = lw;
        g.stroke();
        g.beginPath();
        g.arc(cx + t / 2, cy + t / 2, t * 0.14, 0, Math.PI * 2);
        g.stroke();
      }
  };
  return makeSet(
    "goldRelief",
    512,
    (g, s) => {
      g.fillStyle = "#ffffff";
      g.fillRect(0, 0, s, s);
      g.strokeStyle = "#d9c08a";
      lattice(g, s, 6);
    },
    (g, s) => {
      g.fillStyle = "#000";
      g.fillRect(0, 0, s, s);
      g.strokeStyle = "#fff";
      lattice(g, s, 9);
      g.filter = "blur(2px)";
      g.drawImage(g.canvas, 0, 0);
    },
    (g, s) => {
      g.fillStyle = "#383838";
      g.fillRect(0, 0, s, s);
      g.strokeStyle = "#202020";
      lattice(g, s, 6);
    },
    4,
  );
}

/* ───── رصيف حجري (طابوق مدوّر بألوان دافية) ───── */

export function cobble() {
  const rows = 8;
  const stones = (() => {
    const r = rng(21);
    const out: { x: number; y: number; w: number; h: number; c: string }[] = [];
    const s = 512;
    const h = s / rows;
    const cols = ["#d9cbb0", "#cbbb9c", "#e2d6bf", "#c4b293", "#d3c3a4", "#bfae8e"];
    for (let j = 0; j < rows; j++) {
      let x = (j % 2) * -h * 0.6;
      while (x < s) {
        const w = h * (0.9 + r() * 0.8);
        out.push({ x, y: j * h, w, h, c: cols[Math.floor(r() * cols.length)] });
        x += w;
      }
    }
    return out;
  })();
  const draw = (g: CanvasRenderingContext2D, s: number, fill: (c: string) => string, gap: string) => {
    g.fillStyle = gap;
    g.fillRect(0, 0, s, s);
    for (const st of stones)
      for (const dx of [0, -s]) {
        if (st.x + dx + st.w < 0) continue;
        g.fillStyle = fill(st.c);
        g.beginPath();
        g.roundRect(st.x + dx + 3, st.y + 3, st.w - 6, st.h - 6, 10);
        g.fill();
      }
  };
  return makeSet(
    "cobble",
    512,
    (g, s) => {
      draw(g, s, (c) => c, "#9c8f78");
      const r = rng(4);
      for (let k = 0; k < 2500; k++) {
        g.fillStyle = `rgba(90,70,40,${r() * 0.07})`;
        g.fillRect(r() * s, r() * s, 2, 2);
      }
    },
    (g, s) => {
      draw(g, s, () => "#fff", "#000");
      g.filter = "blur(3px)";
      g.drawImage(g.canvas, 0, 0);
    },
    (g, s) => draw(g, s, () => "#bdbdbd", "#f0f0f0"),
    3,
  );
}

/* ───── عشب ───── */

export function grass() {
  return makeSet(
    "grass",
    256,
    (g, s) => {
      g.fillStyle = "#5ea83a";
      g.fillRect(0, 0, s, s);
      const r = rng(17);
      for (let k = 0; k < 2200; k++) {
        const v = r();
        g.strokeStyle = v > 0.5 ? `rgba(140,200,80,${0.25 + r() * 0.3})` : `rgba(40,100,30,${0.2 + r() * 0.3})`;
        g.lineWidth = 1.2;
        const x = r() * s;
        const y = r() * s;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (r() - 0.5) * 3, y - 4 - r() * 5);
        g.stroke();
      }
    },
    (g, s) => {
      g.fillStyle = "#808080";
      g.fillRect(0, 0, s, s);
      const r = rng(19);
      for (let k = 0; k < 1500; k++) {
        g.fillStyle = r() > 0.5 ? "#a0a0a0" : "#606060";
        g.fillRect(r() * s, r() * s, 2, 3);
      }
    },
    (g, s) => {
      g.fillStyle = "#e8e8e8";
      g.fillRect(0, 0, s, s);
    },
    1.5,
  );
}
