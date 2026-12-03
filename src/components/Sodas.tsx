"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { KAB, project } from "@/lib/kab";

type Item = { seg: [[number, number, number], [number, number, number]]; cls: string; delay?: string; back?: boolean };

/* Turns slowly, can be spun with the mouse; parts collected since the last visit draw themselves in. */
export function Sodas({ n }: { n: number }) {
  const svg = useRef<SVGSVGElement>(null);
  const [seen, setSeen] = useState(n);

  useEffect(() => {
    const prev = Math.min(n, Number(localStorage.getItem("aiadv_sod") ?? n));
    setSeen(prev); // eslint-disable-line react-hooks/set-state-in-effect -- the last visit is only known in the browser
    localStorage.setItem("aiadv_sod", String(n));
  }, [n]);

  const { items, star, starDelay } = useMemo(() => {
    const it: Item[] = [];
    KAB.forEach((p) => [...(p.t ?? []), ...(p.s ?? []), ...(p.k ?? [])].forEach((seg) => it.push({ seg, cls: "kg" })));
    let d = 0;
    KAB.slice(0, n).forEach((p, i) => {
      const nw = i >= seen,
        c = nw ? " nw" : "",
        delay = nw ? `${(d++ * 0.9).toFixed(1)}s` : undefined;
      (p.t ?? []).forEach((seg) => it.push({ seg, cls: "kt" + c, delay }));
      (p.s ?? []).forEach((seg) => {
        it.push({ seg, cls: "kb" + c, delay, back: true });
        it.push({ seg, cls: "kh" + c, delay, back: true });
      });
      (p.k ?? []).forEach((seg) => it.push({ seg, cls: "kk" + c, delay }));
    });
    return {
      items: it,
      star: n >= 24 ? (seen < 24 ? "kon nw" : "kon") : "koff",
      starDelay: n >= 24 && seen < 24 ? `${(Math.max(0, d - 1) * 0.9).toFixed(1)}s` : undefined,
    };
  }, [n, seen]);

  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const lines = [...el.querySelectorAll<SVGLineElement>(":scope>line")];
    const st = el.querySelector<SVGGElement>("#kstar");
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let a = 0.7,
      raf = 0,
      last = 0,
      on = false,
      drag: { x: number; a: number } | null = null;
    const f = (v: number) => v.toFixed(1);
    const draw = () => {
      const sw = still ? 0 : Math.sin((performance.now() / 1000) * 0.9) * 0.05;
      items.forEach((x, i) => {
        const p = project(x.seg[0], a, sw),
          q = project(x.seg[1], a, sw),
          l = lines[i];
        l.setAttribute("x1", f(p[0]));
        l.setAttribute("y1", f(p[1]));
        l.setAttribute("x2", f(q[0]));
        l.setAttribute("y2", f(q[1]));
        if (x.back) l.style.opacity = (0.6 + 0.4 * Math.min(1, Math.max(0, (80 - (p[2] + q[2]) / 2) / 160))).toFixed(2);
      });
      const c = project([0, -140, 0], a, sw);
      st?.setAttribute("transform", `translate(${f(c[0])} ${f(c[1])})`);
    };
    const loop = (ts: number) => {
      raf = 0;
      if (!on || document.hidden) return;
      const dt = ts - last;
      if (dt >= 30) {
        last = ts;
        if (!drag) a += (Math.min(dt, 100) / 1000) * 0.25;
        draw();
      }
      raf = requestAnimationFrame(loop);
    };
    const go = () => {
      if (!raf && on && !still) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };
    const down = (e: PointerEvent) => {
      drag = { x: e.clientX, a };
      el.setPointerCapture?.(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (drag) {
        a = drag.a + (e.clientX - drag.x) / 60;
        if (still) draw();
      }
    };
    const up = () => {
      drag = null;
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    document.addEventListener("visibilitychange", go);
    const io = new IntersectionObserver((es) => {
      on = es[0].isIntersecting;
      go();
    });
    io.observe(el);
    draw();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener("visibilitychange", go);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, [items]);

  const rays = [...Array(8)].map((_, i) => {
    const a = i * 0.7854,
      r = i % 2 ? 8 : 14;
    return <line key={i} x1="0" y1="0" x2={(Math.sin(a) * r).toFixed(1)} y2={(-Math.cos(a) * r).toFixed(1)} />;
  });
  return (
    <>
      <svg
        ref={svg}
        className="sodas"
        viewBox="0 0 300 410"
        role="img"
        aria-label="Kabantis šiaudinis sodas: surinktos dalys. Galima pasukti pele."
      >
        {items.map((x, i) => (
          <line key={i} className={x.cls} pathLength={1} style={x.delay ? { animationDelay: x.delay } : undefined} />
        ))}
        <g id="kstar" className={star} style={starDelay ? { animationDelay: starDelay } : undefined}>
          <path d="M0 -14V-26a5 5 0 1 1 5 -5" />
          {rays}
        </g>
      </svg>
      <p className="note" style={{ margin: 0 }}>
        Surinkta {n} iš 24 sodo dalių.{n < 24 ? ` Kita dalis: ${KAB[n].n}.` : " Sodas vėl sveikas!"}
        {n > seen ? ` Ką tik prisikabino: ${KAB[n - 1].n}!` : ""}
      </p>
    </>
  );
}
