/** أيقونة ذهبية من مجموعة الأيقونات (بلاطة خضراء مزخرفة) لبطاقات الرئيسية */
const TILE: Record<string, string> = { book: "quran", compass: "compass", gallery: "gallery" };

export default function LuxIcon({ glyph }: { glyph: "book" | "gallery" | "compass" }) {
  return (
    <span className="lux-icon relative grid h-16 w-16 shrink-0 place-items-center" aria-hidden>
      <img src={`/lux/set/${TILE[glyph]}.webp`} alt="" className="absolute -inset-2 h-20 w-20 max-w-none drop-shadow-[0_4px_10px_rgba(0,0,0,.35)]" />
    </span>
  );
}
