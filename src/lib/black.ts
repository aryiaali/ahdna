import { useEffect, useState } from "react";

/** ثيم بالضغط على مناسبة: عزاء (أسود وذهبي وأحمر) ليوم شهادة أو وفاة، أو تصميم المولد لمناسبة مولد.
 *  يرجع بإزالة الضغط. يُحفظ "g|المعرّف" أو "m|المعرّف" لين يُشال أو يتسكّر التطبيق */
const KEY = "ahdna:black";
export const EVT = "ahdna:black";
export type Forced = "g" | "m";

/** القيمة المحفوظة كاملة ("g|d:2026-12-12") أو "" */
export function forcedRaw(): string {
  try { return sessionStorage.getItem(KEY) ?? ""; } catch { return ""; }
}
export const forcedKind = (): Forced | "" => (forcedRaw().split("|")[0] as Forced) || "";
/** معرّف يوم العزاء المفعّل (فاضي لو مو عزاء) */
export const blackOn = (): string => (forcedKind() === "g" ? forcedRaw().slice(2) : "");

export function setForced(kind: Forced | null, id = "") {
  try { if (kind) sessionStorage.setItem(KEY, `${kind}|${id}`); else sessionStorage.removeItem(KEY); } catch {}
  window.dispatchEvent(new Event(EVT));
}
export const setBlack = (id: string | null) => setForced(id ? "g" : null, id ?? "");

/** يبدّل: لو نفس المناسبة مفعّلة يطفّيه، وإلا يشغّله لها */
export const toggleForced = (kind: Forced, id: string) => setForced(forcedRaw() === `${kind}|${id}` ? null : kind, id);
export const toggleBlack = (id: string) => toggleForced("g", id);

/** نوع المناسبة اللي تغيّر الثيم بالضغط: وفاة → عزاء، مولد → تصميم المولد */
export const forcedFor = (o: { type: string; title: string }): Forced | null =>
  o.type === "grief" ? "g" : o.type === "joy" && /ولادة|المولد/.test(o.title) ? "m" : null;

/** القيمة المحفوظة الحالية، تتحدّث مع كل تغيير */
export function useForced() {
  const [v, setV] = useState("");
  useEffect(() => { const on = () => setV(forcedRaw()); on(); window.addEventListener(EVT, on); return () => window.removeEventListener(EVT, on); }, []);
  return v;
}
/** هل ثيم العزاء مفعّل الحين (للصور اللي لها نسخة سوداء) */
export const useBlack = () => useForced().startsWith("g|");
