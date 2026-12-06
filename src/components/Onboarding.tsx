"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const RPC_ERRORS: Record<string, string> = {
  invalid_code: "الكود غير صحيح، تأكد منه",
  circle_full: "هذي الحلقة مكتملة",
  already_in_circle: "أنت في حلقة من قبل",
};

export default function Onboarding({ initialName }: { initialName: string }) {
  const supabase = createClient();
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"create" | "join" | null>(null);
  const [err, setErr] = useState("");

  async function saveName() {
    const { data: { user } } = await supabase.auth.getUser();
    if (user && name.trim()) await supabase.from("profiles").update({ display_name: name.trim() }).eq("id", user.id);
  }

  async function run(kind: "create" | "join") {
    if (!name.trim()) { setErr("اكتب اسمك أول"); return; }
    setBusy(kind);
    setErr("");
    await saveName();
    const { error } =
      kind === "create"
        ? await supabase.rpc("create_circle", { p_name: "عهدنا" })
        : await supabase.rpc("join_circle", { p_code: code });
    setBusy(null);
    if (error) {
      const key = Object.keys(RPC_ERRORS).find((k) => error.message.includes(k));
      setErr(key ? RPC_ERRORS[key] : "صار خطأ، حاول مرة ثانية");
      return;
    }
    router.replace(kind === "create" ? "/profile?invite=1" : "/");
    router.refresh();
  }

  return (
    <main className="mx-auto grid min-h-dvh max-w-lg content-center gap-6 px-4 py-10">
      <div>
        <h1 className="font-serif text-4xl font-bold">أهلاً فيك</h1>
        <p className="mt-2 text-mute">خطوتين: اسمك، وبعدها تنشئ حلقتكم أو تنضم لحلقة شريكك.</p>
      </div>

      <label className="grid gap-1">
        اسمك اللي يشوفه شريكك
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} />
      </label>

      <section className="card grid gap-3 p-5">
        <h2 className="font-serif text-2xl font-bold">حلقة جديدة</h2>
        <p className="text-sm text-mute">يطلع لك كود دعوة ترسله لشريكك.</p>
        <button className="btn-solid" onClick={() => run("create")} disabled={!!busy}>
          {busy === "create" ? "لحظة…" : "أنشئ حلقتنا"}
        </button>
      </section>

      <section className="card grid gap-3 p-5">
        <h2 className="font-serif text-2xl font-bold">عندي كود</h2>
        <input
          className="input text-center font-mono text-xl tracking-[.3em] uppercase"
          dir="ltr"
          inputMode="text"
          autoCapitalize="characters"
          placeholder="ABC123"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
        />
        <button className="btn" onClick={() => run("join")} disabled={!!busy || code.length !== 6}>
          {busy === "join" ? "لحظة…" : "انضم"}
        </button>
      </section>

      {err && <p role="alert" className="rounded-xl bg-ashura/10 px-4 py-3 text-ashura">{err}</p>}
    </main>
  );
}
