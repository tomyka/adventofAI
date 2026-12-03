/* Lithuanian vocative ("Labas, Kajau!") for first names */
export const VOC: [RegExp, string][] = [
  [/ius$/, "iau"],
  [/(?<=[^aeiouyąęėįųū])jus$/, "jau"],
  [/as$/, "ai"],
  [/is$/, "i"],
  [/ys$/, "y"],
  [/us$/, "au"],
  [/ė$/, "e"],
];
export const vok = (n: string): string => {
  const w = String(n).trim().split(/\s+/),
    last = w.pop() ?? "",
    c = VOC.find(([r]) => r.test(last.toLowerCase()));
  if (!c) return String(n);
  const low = last.toLowerCase().replace(c[0], c[1]);
  return [...w, last.slice(0, 1) + low.slice(1)].join(" ");
};
