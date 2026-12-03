/* Kabantis sodas (a hanging Lithuanian straw garden): 24 parts in 3D (y points down), one per scored day. Ported from the original page. */
type P3 = [number, number, number];
type Seg = [P3, P3];
export type Part = { n: string; s?: Seg[]; t?: Seg[]; k?: Seg[]; star?: 1 };

const oct = (c: P3, r: number) => {
  const [x, y, z] = c;
  return {
    T: [x, y - r, z] as P3,
    B: [x, y + r, z] as P3,
    M: [
      [x + r, y, z],
      [x, y, z + r],
      [x - r, y, z],
      [x, y, z - r],
    ] as P3[],
  };
};
const ed = (o: ReturnType<typeof oct>): Seg[] =>
  o.M.flatMap(
    (m, i) =>
      [
        [o.T, m],
        [o.B, m],
        [m, o.M[(i + 1) % 4]],
      ] as Seg[],
  );
const tas = (b: P3): Seg[] =>
  [...Array(5)].map((_, j) => {
    const a = j * 1.2566;
    return [b, [b[0] + Math.cos(a) * 6, b[1] + 20, b[2] + Math.sin(a) * 6]] as Seg;
  });

export const KAB: Part[] = (() => {
  const G = oct([0, 0, 0], 100),
    P: Part[] = [];
  G.M.forEach((m) => P.push({ n: "viršutinis šiaudelis", s: [[G.T, m]] }));
  G.M.forEach((m, i) => P.push({ n: "juosmens šiaudelis", s: [[m, G.M[(i + 1) % 4]]] }));
  G.M.forEach((m) => P.push({ n: "apatinis šiaudelis", s: [[G.B, m]] }));
  const side = G.M.map((m) => oct([m[0], m[1] + 52, m[2]], 22));
  side.forEach((o, i) => P.push({ n: "šoninis sodukas", s: ed(o), t: [[G.M[i], o.T]] }));
  const inn = oct([0, -12, 0], 28),
    low = oct([0, 154, 0], 34),
    sm = oct([0, 216, 0], 16);
  P.push({ n: "vidinis sodukas", s: ed(inn), t: [[G.T, inn.T]] });
  P.push({ n: "apatinis sodas", s: ed(low), t: [[G.B, low.T]] });
  P.push({ n: "mažasis sodukas", s: ed(sm), t: [[low.B, sm.T]] });
  side.forEach((o) => P.push({ n: "kutas", k: tas(o.B) }));
  P.push({ n: "kabliukas ir žvaigždė", t: [[G.T, [0, -128, 0]]], k: tas(sm.B), star: 1 });
  return P;
})();

export function project(pt: P3, a: number, sw: number): P3 {
  let [x, y, z] = pt;
  const ca = Math.cos(a),
    sa = Math.sin(a);
  [x, z] = [x * ca + z * sa, -x * sa + z * ca];
  const dy = y + 160,
    cs = Math.cos(sw),
    ss = Math.sin(sw);
  [x, y] = [x * cs - dy * ss, -160 + x * ss + dy * cs];
  [y, z] = [y * 0.985 - z * 0.174, y * 0.174 + z * 0.985];
  const k = (560 / (560 + z)) * 0.86;
  return [150 + x * k, 178 + y * k, z];
}
