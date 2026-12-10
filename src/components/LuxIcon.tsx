/** أيقونة ذهبية داخل إطار مزخرف (نجمة ثمانية) لبطاقات الرئيسية */
export default function LuxIcon({ glyph }: { glyph: "book" | "gallery" | "compass" }) {
  return (
    <span className="lux-icon relative grid h-16 w-16 shrink-0 place-items-center" aria-hidden>
      <img src="/lux/frame.svg" alt="" className="absolute inset-0 h-full w-full drop-shadow-[0_4px_10px_rgba(0,0,0,.35)]" />
      <img src={`/lux/${glyph}.svg`} alt="" className="relative h-[52px] w-[52px]" />
    </span>
  );
}
