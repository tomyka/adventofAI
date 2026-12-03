"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveEvaluation } from "@/app/actions";
import { CR } from "@/lib/content";

type Who = { id: string; name: string; handed: boolean; bonus: boolean };

export function EvalForm({
  day,
  who,
  prev,
}: {
  day: number;
  who: Who[];
  prev?: { scores: Record<string, number[]>; bonus: Record<string, boolean> };
}) {
  const router = useRouter();
  const [sc, setSc] = useState<Record<string, number[]>>(() =>
    Object.fromEntries(who.filter((w) => w.handed).map((w) => [w.id, prev?.scores[w.id] ?? CR.map(() => 3)])),
  );
  const [bo, setBo] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(who.filter((w) => w.handed).map((w) => [w.id, prev?.bonus[w.id] ?? w.bonus])),
  );
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  if (!who.some((w) => w.handed))
    return (
      <p className="note" style={{ margin: 0 }}>
        Dar niekas nepateikė darbo.
      </p>
    );
  const save = async () => {
    setBusy(true);
    const r = await saveEvaluation(day, sc, bo);
    setBusy(false);
    setMsg(r.ok ? "Išsaugota. Nugalėtojai gali sukti ratą." : r.error);
    if (r.ok) router.refresh();
  };
  return (
    <div className="box" style={{ display: "grid", gap: 14 }}>
      <h3>Vertinimas</h3>
      <div className="two">
        {who.map((w) =>
          w.handed ? (
            <div key={w.id} style={{ display: "grid", gap: 8 }}>
              <b>{w.name}</b>
              {CR.map((c, i) => (
                <label key={c} className="crit">
                  {c}
                  <select
                    value={sc[w.id][i]}
                    onChange={(e) =>
                      setSc({ ...sc, [w.id]: sc[w.id].map((v, j) => (j === i ? Number(e.target.value) : v)) })
                    }
                  >
                    {[1, 2, 3, 4, 5].map((v) => (
                      <option key={v}>{v}</option>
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
                Premija +2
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
      <button className="btn fill" type="button" disabled={busy} onClick={save}>
        {prev ? "Išsaugoti naują vertinimą" : "Paskelbti dienos nugalėtoją"}
      </button>
      <p className="jmsg" aria-live="polite" style={{ margin: 0 }}>
        {msg}
      </p>
    </div>
  );
}
