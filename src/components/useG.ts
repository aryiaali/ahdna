"use client";

import { useCallback } from "react";
import { useApp } from "./AppData";

/** G("قرأتَ", "قرأتِ"): صيغة الكلام حسب جنسي (مذكّر إذا ما اخترت بعد) */
export function useG() {
  const { me } = useApp();
  return useCallback((m: string, f: string) => (me.gender === "f" ? f : m), [me.gender]);
}
