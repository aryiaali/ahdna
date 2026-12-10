"use client";

/** خطأ برّا الصفحات (في الإطار نفسه): نعرضه بدل الشاشة البيضاء */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="ar" dir="rtl">
      <body style={{ fontFamily: "system-ui", padding: 24, textAlign: "center", background: "#f4f0e8", color: "#1d2b24" }}>
        <h1>حدث خطأ</h1>
        <p>التقِط صورةً لهذه الشاشة وأرسِلها، لنعرف السبب ونُصلحه 🤍</p>
        <pre dir="ltr" style={{ textAlign: "left", whiteSpace: "pre-wrap", wordBreak: "break-word", fontSize: 12, background: "#fff", padding: 12, borderRadius: 12 }}>
          {`${error.name}: ${error.message}\n${(error.stack ?? "").split("\n").slice(0, 6).join("\n")}\n${typeof navigator !== "undefined" ? navigator.userAgent : ""}\n${typeof location !== "undefined" ? location.pathname : ""}`}
        </pre>
        <button onClick={reset} style={{ padding: "12px 24px", borderRadius: 999, border: 0, background: "#0f3a2c", color: "#fff", fontSize: 16 }}>حاوِل مرةً أخرى</button>
      </body>
    </html>
  );
}
