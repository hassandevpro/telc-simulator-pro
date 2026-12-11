"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Signale chaque page vue publique au compteur (sans cookie). */
export function VisitBeacon() {
  const path = usePathname();
  useEffect(() => {
    if (path.startsWith("/admin")) return;
    try {
      navigator.sendBeacon("/api/visit");
    } catch {
      /* ignoré */
    }
  }, [path]);
  return null;
}
