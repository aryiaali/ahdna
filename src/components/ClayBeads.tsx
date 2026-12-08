/** مسبحة طين (تربة) مرسومة: حبّات بلون الطين على شكل حلقة وتحتها الشاهد والشرّابة */
export default function ClayBeads({ size = 56, className = "" }: { size?: number; className?: string }) {
  const n = 17, cx = 50, cy = 40, r = 27;
  const beads = Array.from({ length: n }, (_, i) => {
    // الحلقة مفتوحة من تحت عشان يتعلّق فيها الشاهد
    const a = Math.PI / 2 + 0.38 + (i * (2 * Math.PI - 0.76)) / (n - 1);
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  });
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden>
      <defs>
        <radialGradient id="clay" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#d9a77f" />
          <stop offset="55%" stopColor="#a86c46" />
          <stop offset="100%" stopColor="#6f4129" />
        </radialGradient>
      </defs>
      <path d={`M ${beads[0].x} ${beads[0].y} L 50 74 L ${beads[n - 1].x} ${beads[n - 1].y}`} stroke="#6f4129" strokeWidth="1.2" fill="none" />
      {beads.map((b, i) => <circle key={i} cx={b.x} cy={b.y} r="5.6" fill="url(#clay)" stroke="#5e3721" strokeWidth=".5" />)}
      <ellipse cx="50" cy="76" rx="5.5" ry="7.5" fill="url(#clay)" stroke="#5e3721" strokeWidth=".5" />
      <path d="M50 83 L50 88 M46 88 L44 97 M48 88 L47.5 98 M50 88 L50 98.5 M52 88 L52.5 98 M54 88 L56 97" stroke="#7a4a2e" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
