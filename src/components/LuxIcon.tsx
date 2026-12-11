/** أيقونة ذهبية من مجموعة الأيقونات (بلاطة خضراء مزخرفة) لبطاقات الرئيسية */
const TILE: Record<string, string> = { book: "quran", compass: "compass" };

export default function LuxIcon({ glyph }: { glyph: "book" | "gallery" | "compass" }) {
  const t = TILE[glyph];
  return (
    <span className="lux-icon relative grid h-16 w-16 shrink-0 place-items-center" aria-hidden>
      <img src={`/lux/set/${t ?? "arch"}.webp`} alt="" className="absolute -inset-2 h-20 w-20 max-w-none drop-shadow-[0_4px_10px_rgba(0,0,0,.35)]" />
      {!t && <img src={`/lux/${glyph}.svg`} alt="" className="relative mt-1 h-[26px] w-[26px]" />}
    </span>
  );
}
