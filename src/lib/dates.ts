export const WK = ["Sk", "Pr", "An", "Tr", "Kt", "Pn", "Št"];
export const weekday = (year: number, d: number) => new Date(Date.UTC(year, 11, d)).getUTCDay();
export const fmtTime = (iso: string) =>
  new Date(iso).toLocaleString("lt-LT", { timeZone: "Europe/Vilnius", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
