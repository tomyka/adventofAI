"use client";
import { useEffect, useRef } from "react";

/* The desktop day list is taller than a laptop window, so on a day page bring the open day into
   view inside the list. Only the list scrolls, never the page. */
export function DayListScroll({ day }: { day: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const list = ref.current?.parentElement;
    const cur = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!list || !cur) return;
    if (list.scrollHeight <= list.clientHeight) return;
    const l = list.getBoundingClientRect(),
      c = cur.getBoundingClientRect();
    list.scrollTop += c.top - l.top - list.clientHeight / 2 + c.height / 2;
  }, [day]);
  return <span ref={ref} hidden />;
}
