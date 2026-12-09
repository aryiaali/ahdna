"use client";

import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useApp } from "./AppData";

/** أهداف الأذكار اللي أضفناها (circles/{cid}/shared/wird): { id: الهدف } */
export function useCustomTargets() {
  const { circle } = useApp();
  const [t, setT] = useState<Record<string, number>>({});
  useEffect(() => onSnapshot(doc(db, "circles", circle.id, "shared", "wird"), (s) => {
    const items = (s.get("items") as Record<string, { target?: number }> | undefined) ?? {};
    setT(Object.fromEntries(Object.entries(items).map(([id, d]) => [id, Number(d?.target) || 0])));
  }, () => {}), [circle.id]);
  return t;
}
