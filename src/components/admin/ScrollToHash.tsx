"use client";
import { useEffect } from "react";

/* /admin?d=N#dN: the browser jumps to #dN before the page settles and the scroll is lost,
   so bring the day into view once the page is on screen. Keyed by the day, it runs again after a new ?d=. */
export function ScrollToHash() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    const raf = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(raf);
  }, []);
  return null;
}
