"use client";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { submitWork } from "@/app/actions";

type Mine = { link: string | null; what: string | null; prompt: string | null; bonus: boolean } | null;

const fromMine = (mine: Mine) => ({
  link: mine?.link ?? "",
  what: mine?.what ?? "",
  prompt: mine?.prompt ?? "",
  bonus: mine?.bonus ?? false,
});

/* The signed-in participant's own card: the hand-in form, or the work handed in (children, rendered on the server)
   with "Taisyti", which swaps the card for the form. Only ever writes the caller's own work. */
export function SubmitBox({
  day,
  name,
  hint,
  bonusPts,
  mine,
  canEdit,
  children,
}: {
  day: number;
  name: string;
  hint: string;
  bonusPts: number;
  mine: Mine;
  /* the day is open and not scored yet (R-4) */
  canEdit: boolean;
  children?: ReactNode;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(!mine && canEdit);
  const [v, setV] = useState(() => fromMine(mine));
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState("");
  const [busy, setBusy] = useState(false);

  const head = (
    <h3>
      {name} <span className="tag you">Tu</span>
    </h3>
  );
  const privacy = canEdit && (
    <p className="note" style={{ margin: 0 }}>
      Kiti tavo darbą pamatys tik po vertinimo.
    </p>
  );

  if (!editing || !canEdit)
    return (
      <div className="box own" style={{ display: "grid", gap: 8 }}>
        {head}
        {done && (
          <p className="ok handin-done" role="status" style={{ margin: 0 }}>
            {done}
          </p>
        )}
        {children}
        {privacy}
        {canEdit && (
          <button
            className="btn"
            type="button"
            style={{ justifySelf: "start" }}
            onClick={() => {
              setDone("");
              setEditing(true);
            }}
          >
            Taisyti
          </button>
        )}
      </div>
    );

  const save = async () => {
    setBusy(true);
    const r = await submitWork(day, v);
    setBusy(false);
    if (!r.ok) {
      setMsg(r.error);
      return;
    }
    setMsg("");
    setDone(
      mine
        ? "Pataisymas išsaugotas."
        : "Puiku, tavo darbas pateiktas! Tėvai jį įvertins. Kol diena neįvertinta, dar gali jį pataisyti.",
    );
    setEditing(false);
    router.refresh();
  };
  return (
    <form
      className="box own"
      style={{ display: "grid", gap: 10 }}
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      {head}
      <p className="note" style={{ margin: 0 }}>
        {mine ? "Pataisyk ir spausk „Išsaugoti pataisymą“." : "Kai baigsi, užpildyk ir spausk „Pateikti vertinimui“."}{" "}
        <b>Reikia nuorodos arba aprašymo</b> (užtenka vieno).
      </p>
      <label className="f">
        Nuoroda į darbą
        <input
          type="url"
          value={v.link}
          placeholder="https://..."
          onChange={(e) => setV({ ...v, link: e.target.value })}
        />
      </label>
      <label className="f">
        Ką sukūrei? Trumpai aprašyk
        <textarea value={v.what} placeholder={hint} onChange={(e) => setV({ ...v, what: e.target.value })} />
      </label>
      <label className="f">
        Tavo geriausia žinutė Gemini (nebūtina)
        <textarea value={v.prompt} onChange={(e) => setV({ ...v, prompt: e.target.value })} />
      </label>
      <label className="chk">
        <input type="checkbox" checked={v.bonus} onChange={(e) => setV({ ...v, bonus: e.target.checked })} />
        Atlikau premijinę užduotį (+{bonusPts} tšk.)
      </label>
      {privacy}
      <div className="wrow">
        <button className="btn fill" type="submit" disabled={busy}>
          {mine ? "Išsaugoti pataisymą" : "Pateikti vertinimui"}
        </button>
        {mine && (
          <button
            className="btn"
            type="button"
            disabled={busy}
            onClick={() => {
              setV(fromMine(mine));
              setMsg("");
              setEditing(false);
            }}
          >
            Atšaukti
          </button>
        )}
      </div>
      <p className="jmsg" aria-live="polite" style={{ margin: 0 }}>
        {msg}
      </p>
    </form>
  );
}
