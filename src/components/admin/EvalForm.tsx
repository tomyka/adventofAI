"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveEvaluation } from "@/app/actions";
import { CR } from "@/lib/content";
import { bonusPoints, missingScoresMessage, scoresComplete } from "@/lib/game";

type Who = { id: string; name: string; handed: boolean; bonus: boolean };
type Scores = Record<string, (number | null)[]>;

/* Scores start empty, so a day is never published by one careless click (#5). The first publish asks again,
   naming who has not handed in: once published, nobody can hand that day in (R-17). */
export function EvalForm({
  day,
  who,
  absent,
  prev,
}: {
  day: number;
  who: Who[];
  /* names of players who have not handed in this day */
  absent: string[];
  prev?: { scores: Record<string, number[]>; bonus: Record<string, boolean> };
}) {
  const router = useRouter();
  const handed = who.filter((w) => w.handed);
  const [sc, setSc] = useState<Scores>(() =>
    Object.fromEntries(handed.map((w) => [w.id, prev?.scores[w.id] ?? CR.map(() => null)])),
  );
  const [bo, setBo] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(handed.map((w) => [w.id, prev?.bonus[w.id] ?? w.bonus])),
  );
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  if (!handed.length)
    return (
      <p className="note" style={{ margin: 0 }}>
        Dar niekas nepateikė darbo.
      </p>
    );
  const missing = handed.filter((w) => !scoresComplete(sc[w.id]));

  const check = () => {
    if (missing.length) {
      setMsg(missingScoresMessage(missing.map((w) => w.name)));
      return false;
    }
    setMsg("");
    return true;
  };
  const save = async () => {
    setConfirming(false);
    setBusy(true);
    const r = await saveEvaluation(day, sc, bo);
    setBusy(false);
    if (!r.ok) {
      setMsg(r.error);
      return;
    }
    setMsg("Išsaugota.");
    /* the day moves to "Įvertintos dienos"; land on it, where the winner is shown */
    if (prev) router.refresh();
    else router.push(`/admin?d=${day}#d${day}`);
  };

  return (
    <div className="box" style={{ display: "grid", gap: 14 }}>
      <h3>{prev ? "Vertinti iš naujo" : "Vertinimas"}</h3>
      <div className="two">
        {who.map((w) =>
          w.handed ? (
            <div key={w.id} style={{ display: "grid", gap: 8 }}>
              <b>{w.name}</b>
              {CR.map((c, i) => (
                <label key={c} className="crit">
                  {c}
                  <select
                    value={sc[w.id][i] ?? ""}
                    onChange={(e) =>
                      setSc({
                        ...sc,
                        [w.id]: sc[w.id].map((v, j) =>
                          j === i ? (e.target.value ? Number(e.target.value) : null) : v,
                        ),
                      })
                    }
                  >
                    <option value="">-</option>
                    {[1, 2, 3, 4, 5].map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
              <label className="chk">
                <input
                  type="checkbox"
                  checked={bo[w.id]}
                  onChange={(e) => setBo({ ...bo, [w.id]: e.target.checked })}
                />
                Premija +{bonusPoints(day)}
              </label>
            </div>
          ) : (
            <div key={w.id}>
              <b>{w.name}</b>
              <p className="note">Nepateikė - 0 taškų.</p>
            </div>
          ),
        )}
      </div>
      {confirming ? (
        <div className="confirm" role="alert" style={{ display: "grid", gap: 10 }}>
          <p style={{ margin: 0 }}>
            {absent.length ? (
              <>
                <b>Dar nepateikė: {absent.join(", ")}.</b> Paskelbus šios dienos jau nebebus galima pateikti.
              </>
            ) : (
              <b>Visi pateikė.</b>
            )}{" "}
            Pateiktų darbų nebebus galima taisyti, o visi pamatys visų darbus ir taškus.
          </p>
          <div className="wrow">
            <button className="btn fill" type="button" disabled={busy} onClick={save}>
              Taip, paskelbti
            </button>
            <button className="btn" type="button" disabled={busy} onClick={() => setConfirming(false)}>
              Atšaukti
            </button>
          </div>
        </div>
      ) : (
        <button
          className="btn fill"
          type="button"
          disabled={busy}
          onClick={() => {
            if (!check()) return;
            if (prev) void save();
            else setConfirming(true);
          }}
        >
          {prev ? "Išsaugoti naują vertinimą" : "Paskelbti dienos rezultatą"}
        </button>
      )}
      <p className="jmsg" aria-live="polite" style={{ margin: 0 }}>
        {msg}
      </p>
    </div>
  );
}
