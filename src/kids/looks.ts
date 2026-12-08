// خيارات تصميم الشخصية (بدون three حتى تنحمّل بسرعة بشاشة الدخول)

export type Look = { skin: number; outfit: number; hair?: number; hairColor?: number; eyes?: number; cover?: number };
export const LOOK0: Required<Look> = { skin: 0, outfit: 0, hair: 0, hairColor: 0, eyes: 0, cover: 0 };

export const SKINS = ["#f6d2b6", "#e4b48c", "#b9825a"];
export const HAIR_COLORS = ["#4a2c17", "#1d1410", "#8a5630"];
export const EYE_COLORS = ["#5a3a1e", "#1e1410", "#4f7a3a"];
export const HAIR_STYLES = ["مرتّب", "مجعّد", "واقف"];

export type Outfit = { name: string; a: string; b: string; kind: "dish" | "vest" | "abaya" | "floral" };
export const OUTFITS: Record<"boy" | "girl", Outfit[]> = {
  boy: [
    { name: "دشداشة سودا", a: "#1a191c", b: "#1a191c", kind: "dish" },
    { name: "ثوب أبيض وصدرية بنية", a: "#f4f1ea", b: "#8a5a2e", kind: "vest" },
    { name: "ثوب أبيض وصدرية زرقا", a: "#f4f1ea", b: "#2f5d9c", kind: "vest" },
  ],
  girl: [
    { name: "عباية مطرّزة", a: "#18171a", b: "#c4232f", kind: "abaya" },
    { name: "فستان بنفسجي", a: "#8a5cc9", b: "#f29bc0", kind: "floral" },
    { name: "فستان وردي", a: "#d9558a", b: "#ffd166", kind: "floral" },
  ],
};

// خيار الستر: الأول هو الساتر، والباقي ينبّه الطفل بلطف
export type Cover = { name: string; note: string; good?: boolean };
export const COVERS: Record<"boy" | "girl", Cover[]> = {
  girl: [
    { name: "حجاب كامل وأنيق", note: "رائع! هذا يسرّ مولاتنا الزهراء عليها السلام وتدعو لنا", good: true },
    { name: "حجاب غير مكتمل / شعر ظاهر", note: "مولاتنا الزهراء تحب أن نقتدي بها في الستر والوقار" },
    { name: "بدون حجاب", note: "نختار الستر حبّاً بالزهراء عليها السلام" },
  ],
  boy: [
    { name: "لباس ساتر (طويل تحت الركبة)", note: "ممتاز! لباس ساتر ومناسب لآداب المسلم", good: true },
    { name: "لباس غير ساتر (فوق الركبة)", note: "آداب أهل البيت تعلّمنا الحياء والستر، نختار اللباس الطويل" },
  ],
};
export const MODEST_HEARTS = 50;
