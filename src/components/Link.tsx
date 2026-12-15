/**
 * رابط عادي بدل next/link.
 * next/link يجيب ملفات .txt مخفية عشان التنقّل يكون سريع، وأحياناً Safari على الآيباد/الآيفون
 * يعرض الملف نفسه كصفحة (نص غريب). الصفحات صغيرة والبيانات محفوظة على الجهاز، فالتحميل العادي سريع.
 */
export default function Link({ href, prefetch: _p, ...rest }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; prefetch?: boolean }) {
  // نفس شكل روابط الموقع: /counter/?tab=zahra
  const [base, hash = ""] = href.split("#");
  const [path, q = ""] = base.split("?");
  const fixed = path.endsWith("/") || /\.[a-z0-9]+$/i.test(path) ? path : path + "/";
  return <a href={(q ? `${fixed}?${q}` : fixed) + (hash ? `#${hash}` : "")} {...rest} />;
}
