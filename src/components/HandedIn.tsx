import { fmtTime } from "@/lib/dates";

/* R-16: the first hand-in time stays; an edit only adds "pataisyta" */
export function HandedIn({ at, edited, bonus }: { at: string; edited: string | null; bonus: boolean }) {
  return (
    <p className="ok" style={{ margin: 0 }}>
      Pateikta {fmtTime(at)}
      {edited ? ` · pataisyta ${fmtTime(edited)}` : ""}
      {bonus ? " · su premija" : ""}
    </p>
  );
}
