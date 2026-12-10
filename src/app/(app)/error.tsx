"use client";

/** إذا صار خطأ في صفحة: نعرضه بدل ما تختفي الصفحة، عشان نقدر نعرف السبب (صورة الشاشة تكفي) */
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto max-w-xl px-4 py-10 text-center">
      <h1 className="font-serif text-3xl font-bold">حدث خطأ في هذه الصفحة</h1>
      <p className="mt-3 text-mute">التقِط صورةً لهذه الشاشة وأرسِلها، لنعرف السبب ونُصلحه 🤍</p>
      <pre dir="ltr" className="card mt-5 overflow-x-auto whitespace-pre-wrap break-words p-4 text-start text-xs">
        {`${error.name}: ${error.message}\n${(error.stack ?? "").split("\n").slice(0, 6).join("\n")}\n${typeof navigator !== "undefined" ? navigator.userAgent : ""}\n${typeof location !== "undefined" ? location.pathname : ""}`}
      </pre>
      <div className="mt-5 grid gap-3">
        <button onClick={reset} className="btn-solid w-full py-3">حاوِل مرةً أخرى</button>
        <a href="/" className="btn w-full">الرئيسية</a>
      </div>
    </main>
  );
}
