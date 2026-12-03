import type { CSSProperties } from "react";

/* Fixed positions, not Math.random: the same flakes on every render, so nothing shifts between server and browser. */
const FLAKES = Array.from({ length: 42 }, (_, i) => ({
  x: (i * 37) % 100,
  y: (i * 53) % 100,
  s: 3 + (i % 4) * 1.5,
  o: 0.35 + (i % 5) * 0.12,
  t: 9 + (i % 7) * 2,
  d: -((i * 1.7) % 16),
  dx: ((i % 5) - 2) * 18,
}));

/* falling snow behind a band's content; decoration only */
export function Snow() {
  return (
    <div className="snow" aria-hidden="true">
      {FLAKES.map((f, i) => (
        <i
          key={i}
          style={
            {
              "--x": `${f.x}%`,
              "--y": `${f.y}%`,
              "--s": `${f.s}px`,
              "--o": f.o,
              "--t": `${f.t}s`,
              "--d": `${f.d}s`,
              "--dx": `${f.dx}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

/* a soft snow bank along the bottom edge of a band */
export function Drift() {
  return (
    <svg className="drift" viewBox="0 0 1200 60" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 60V34Q60 14 130 30T270 26T420 34T560 22T700 32T850 20T1000 30T1120 24T1200 30V60Z" />
    </svg>
  );
}
