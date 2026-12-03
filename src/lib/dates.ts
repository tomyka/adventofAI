export const WK = ["Sk", "Pr", "An", "Tr", "Kt", "Pn", "Št"];
export const weekday = (year: number, d: number) => new Date(Date.UTC(year, 11, d)).getUTCDay();
const TZ = "Europe/Vilnius";
export const fmtTime = (iso: string) => {
  const t = new Date(iso);
  return `${t.toLocaleDateString("lt-LT", { timeZone: TZ, month: "long", day: "numeric" })} ${t.toLocaleTimeString("lt-LT", { timeZone: TZ, hour: "2-digit", minute: "2-digit" })}`;
};
