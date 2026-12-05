"use client";
import { useEffect, useState } from "react";
import { COLS, PIECES, readingLine, type Piece } from "@/lib/letter";

const ROWS = PIECES / COLS;
const S = 100; // one piece is S x S in the SVG

/* Whether the tab on an inner edge bulges down/right (+1) or up/left (-1); fixed, so pieces always fit the same way. */
const hTab = (c: number, r: number) => ((c * 5 + r * 3) % 2 ? 1 : -1); // edge under row r
const vTab = (c: number, r: number) => ((c * 3 + r * 7) % 2 ? 1 : -1); // edge right of column c

/* One edge from (x1,y1) to (x2,y2) with a rounded tab pushed along the physical normal (nx,ny) times s. */
function edge(x1: number, y1: number, x2: number, y2: number, nx: number, ny: number, s: number): string {
  if (!s) return `L${x2} ${y2}`;
  const p = (t: number, h: number) =>
    `${(x1 + (x2 - x1) * t + nx * h * S * s).toFixed(1)} ${(y1 + (y2 - y1) * t + ny * h * S * s).toFixed(1)}`;
  return `L${p(0.36, 0)} C${p(0.26, 0.26)} ${p(0.74, 0.26)} ${p(0.64, 0)} L${x2} ${y2}`;
}

function piecePath(i: number): string {
  const c = i % COLS,
    r = Math.floor(i / COLS),
    x = c * S,
    y = r * S;
  const top = r > 0 ? hTab(c, r - 1) : 0,
    bottom = r < ROWS - 1 ? hTab(c, r) : 0,
    left = c > 0 ? vTab(c - 1, r) : 0,
    right = c < COLS - 1 ? vTab(c, r) : 0;
  return (
    `M${x} ${y} ` +
    edge(x, y, x + S, y, 0, 1, top) +
    edge(x + S, y, x + S, y + S, 1, 0, right) +
    edge(x + S, y + S, x, y + S, 0, 1, bottom) +
    edge(x, y + S, x, y, 1, 0, left) +
    "Z"
  );
}

/* The torn letter to Santa: pieces that are back sit on the paper with their words; pieces back since the last visit snap in. */
export function Letter({ pieces, revealed, admin }: { pieces: Piece[]; revealed: number; admin: boolean }) {
  const [seen, setSeen] = useState<Set<number> | null>(null);
  const ids = pieces.map((p) => p.piece).join(",");

  useEffect(() => {
    /* first visit on this device: nothing counts as new */
    const prev = new Set<number>(JSON.parse(localStorage.getItem("aiadv_letter") ?? `[${ids}]`));
    setSeen(prev); // eslint-disable-line react-hooks/set-state-in-effect -- the last visit is only known in the browser
    localStorage.setItem("aiadv_letter", JSON.stringify(ids ? ids.split(",").map(Number) : []));
  }, [ids]);

  const by = new Map(pieces.map((p) => [p.piece, p.text.trim()]));
  let order = 0;
  const cells = Array.from({ length: PIECES }, (_, i) => {
    const n = i + 1,
      t = by.get(n),
      nw = t !== undefined && seen !== null && !seen.has(n);
    return { n, t, nw, delay: nw ? `${(order++ * 0.5).toFixed(1)}s` : undefined };
  });

  const note =
    pieces.length > 0
      ? null
      : revealed === 0
        ? "Pirmosios skiautės grįš, kai bus įvertinta pirmoji diena."
        : admin
          ? "Laiškas dar neparašytas. Parašykite jį Admin skiltyje."
          : "Laiškas dar laukia rašytojo.";

  return (
    <div className="letter">
      <div className="lsheet" aria-hidden="true">
        <svg viewBox={`-14 -14 ${COLS * S + 28} ${ROWS * S + 28}`}>
          {/* holes first, so the tabs of pieces that are back lie on top of them */}
          {[...cells.filter((c) => c.t === undefined), ...cells.filter((c) => c.t !== undefined)].map(
            ({ n, t, nw, delay }) => (
              <path
                key={n}
                d={piecePath(n - 1)}
                className={t === undefined ? "lhole" : "lpiece" + (nw ? " nw" : "")}
                style={delay ? { animationDelay: delay } : undefined}
              />
            ),
          )}
        </svg>
        <div className="lwords" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
          {cells.map(({ n, t, nw, delay }) => (
            <span key={n} className={nw ? "nw" : undefined} style={delay ? { animationDelay: delay } : undefined}>
              {t}
            </span>
          ))}
        </div>
      </div>
      <p className="note" style={{ margin: 0 }}>
        Grįžo {pieces.length} iš {PIECES} skiaučių.
      </p>
      {note ? (
        <p className="note" style={{ margin: 0 }}>
          {note}
        </p>
      ) : (
        <p className="lread">
          <b>Kol kas galima perskaityti:</b> {readingLine(pieces)}
        </p>
      )}
    </div>
  );
}
