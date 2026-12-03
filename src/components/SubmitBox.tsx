"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { submitWork } from "@/app/actions";

type Mine = { link: string | null; what: string | null; prompt: string | null; bonus: boolean } | null;

/* Hand-in for days without code (or with a Gemini link). Only ever writes the signed-in participant's own work. */
export function SubmitBox({
  day,
  name,
  hint,
  mine,
  editing: startEditing,
}: {
  day: number;
  name: string;
  hint: string;
  mine: Mine;
  editing: boolean;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(startEditing);
  const [v, setV] = useState({
    link: mine?.link ?? "",
    what: mine?.what ?? "",
    prompt: mine?.prompt ?? "",
    bonus: mine?.bonus ?? false,
  });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  if (!editing)
    return (
      <button className="btn" type="button" onClick={() => setEditing(true)}>
        Taisyti
      </button>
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
    setEditing(false);
    router.refresh();
  };
  return (
    <form
      className="box"
      style={{ display: "grid", gap: 10 }}
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <h3>{name}</h3>
      <p className="note" style={{ margin: 0 }}>
        Kai baigsi, užpildyk ir spausk „Pateikti vertinimui“.
      </p>
      <label className="f">
        Nuoroda į darbą (nebūtina)
        <input
          type="url"
          value={v.link}
          placeholder="https://..."
          onChange={(e) => setV({ ...v, link: e.target.value })}
        />
      </label>
      <label className="f">
        Ką sukūrei?
        <textarea value={v.what} placeholder={hint} onChange={(e) => setV({ ...v, what: e.target.value })} />
      </label>
      <label className="f">
        Tavo geriausia žinutė Gemini
        <textarea value={v.prompt} onChange={(e) => setV({ ...v, prompt: e.target.value })} />
      </label>
      <label className="chk">
        <input type="checkbox" checked={v.bonus} onChange={(e) => setV({ ...v, bonus: e.target.checked })} />
        Atlikau premijinę užduotį
      </label>
      <button className="btn fill" type="submit" disabled={busy}>
        Pateikti vertinimui
      </button>
      <p className="jmsg" aria-live="polite" style={{ margin: 0 }}>
        {msg}
      </p>
    </form>
  );
}
