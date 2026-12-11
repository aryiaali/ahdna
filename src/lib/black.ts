import { useEffect, useState } from "react";

/** ثيم العزاء (أسود وذهبي وأحمر): يشتغل بالضغط على يوم شهادة أو وفاة، ويرجع بإزالة الضغط */
const KEY = "ahdna:black";
export const EVT = "ahdna:black";

export function blackOn(): string {
  try { return sessionStorage.getItem(KEY) ?? ""; } catch { return ""; }
}

/** id = اليوم أو المناسبة اللي فعّلته؛ null يطفّيه */
export function setBlack(id: string | null) {
  try { if (id) sessionStorage.setItem(KEY, id); else sessionStorage.removeItem(KEY); } catch {}
  window.dispatchEvent(new Event(EVT));
}

/** يبدّل: لو نفس المناسبة مفعّلة يطفّيه، وإلا يشغّله لها */
export const toggleBlack = (id: string) => setBlack(blackOn() === id ? null : id);

/** هل ثيم العزاء مفعّل الحين (للصور اللي لها نسخة سوداء) */
export function useBlack() {
  const [b, setB] = useState(false);
  useEffect(() => { const on = () => setB(!!blackOn()); on(); window.addEventListener(EVT, on); return () => window.removeEventListener(EVT, on); }, []);
  return b;
}
