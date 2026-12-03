import { ELVES } from "./content";

export const SKIN = "#f4c7a1";
export function elfSvg(i: number, x: number, y: number, sc: number): string {
  const e = ELVES[i],
    c = e.c,
    h = e.h;
  return `<g transform="translate(${x} ${y}) scale(${sc})"><g class="elf" style="--d:${i * 0.13}s;--r:${i % 2 ? 3 : -3}deg;--s:${0.42 + i * 0.07}s">
 <ellipse cx="50" cy="160" rx="28" ry="5" fill="#0005"/><g class="hop">
 <g class="lg l"><rect x="37" y="118" width="10" height="32" rx="4" fill="#1f4a2a"/><ellipse cx="38" cy="152" rx="11" ry="6" fill="#6b3b1f"/></g>
 <g class="lg r"><rect x="53" y="118" width="10" height="32" rx="4" fill="#1f4a2a"/><ellipse cx="62" cy="152" rx="11" ry="6" fill="#6b3b1f"/></g>
 <g class="al"><path d="M31 84Q16 96 13 112" stroke="${c}" stroke-width="9" stroke-linecap="round" fill="none"/><circle cx="13" cy="114" r="6" fill="${SKIN}"/></g>
 <g class="ar"><path d="M69 84Q84 96 87 112" stroke="${c}" stroke-width="9" stroke-linecap="round" fill="none"/><circle cx="87" cy="114" r="6" fill="${SKIN}"/></g>
 <path d="M30 80Q50 72 70 80L77 124Q50 132 23 124Z" fill="${c}"/><rect x="26" y="103" width="48" height="7" fill="#3a2410"/><rect x="45" y="102" width="10" height="9" rx="2" fill="#e2a72a"/>
 <path d="M32 81l6 7 6-7 6 7 6-7 6 7 6-7" stroke="#fff" stroke-width="3" fill="none" stroke-linejoin="round"/>
 <path d="M28 56L14 45 29 65Z" fill="${SKIN}"/><path d="M72 56L86 45 71 65Z" fill="${SKIN}"/>
 <circle cx="50" cy="58" r="22" fill="${SKIN}"/><circle cx="42" cy="56" r="2.7" fill="#2a0c12"/><circle cx="58" cy="56" r="2.7" fill="#2a0c12"/>
 <circle cx="37" cy="64" r="4" fill="#ef8f8f" opacity=".6"/><circle cx="63" cy="64" r="4" fill="#ef8f8f" opacity=".6"/>
 <path d="M42 66Q50 73 58 66" stroke="#2a0c12" stroke-width="2.4" fill="none" stroke-linecap="round"/>
 <path d="M27 47Q36 12 78 3Q62 22 73 47Z" fill="${h}"/><circle cx="79" cy="4" r="6" fill="#fff"/><rect x="24" y="42" width="52" height="9" rx="4.5" fill="#fff"/>
 </g></g></g>`;
}
export const mini = (i: number) =>
  `<svg viewBox="0 0 100 168" class="still" aria-hidden="true">${elfSvg(i, 0, 0, 1)}</svg>`;
