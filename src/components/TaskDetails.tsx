import { CATS } from "@/lib/content";
import { bonusPoints, isScoredDay, taskFor } from "@/lib/game";
import { WK, weekday } from "@/lib/dates";
import type { AiTool } from "@/lib/tool";

/* The task of one day as this member sees it (the language day has their own language):
   shown on the open day page, and to an admin on a day that is still locked. */
export function TaskDetails({
  day,
  seasonYear,
  memberId,
  tool = "gemini",
  canEdit,
}: {
  day: number;
  seasonYear: number;
  memberId: string;
  tool?: AiTool;
  canEdit: boolean;
}) {
  const x = taskFor(day, memberId, seasonYear, tool);
  return (
    <div className="taskd">
      <div className="dhead">
        <span className="tag" style={{ justifySelf: "start" }}>
          {CATS[x.c][0]}
          {x.team ? " · visi laimi kartu" : ""}
          {x.dbl ? " · dvigubi taškai" : ""}
        </span>
        <h2>
          {day}. {x.t}
        </h2>
        <span className="meta">
          {WK[weekday(seasonYear, day)]}, gruodžio {day} · apie {x.m} min.
        </span>
      </div>
      <div className="taskb">
        <p className="task" style={{ margin: 0 }}>
          <b>Užduotis:</b> {x.k}
        </p>
        {/* R-34: days 1 to 5 are the task only, nothing to hand in and nothing scored */}
        {isScoredDay(day) && (
          <div className="goal">
            <p>
              <b>Ką pateikti:</b> {x.r}
            </p>
            <p>
              <b>Premija +{bonusPoints(day)}:</b> {x.b}
            </p>
            {canEdit && (
              <p>
                <b>Pateikti ir pataisyti galima,</b> kol diena neįvertinta, net jei ji jau praėjo.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
