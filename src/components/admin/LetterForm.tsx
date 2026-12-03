"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveLetter } from "@/app/actions";
import { LETTER_MAX, PIECES } from "@/lib/letter";

/* The admin writes the secret letter; each scored day brings one of its 24 pieces back for everyone. */
export function LetterForm({ text, revealed }: { text: string; revealed: number }) {
  const router = useRouter();
  const [v, setV] = useState(text);
  const [msg, setMsg] = useState("");
  const save = async () => {
    const r = await saveLetter(v);
    setMsg(r.ok ? "Laiškas išsaugotas ir suplėšytas į 24 skiautes." : r.error);
    if (r.ok) router.refresh();
  };
  return (
    <section className="box adm" style={{ display: "grid", gap: 12 }}>
      <h3>Slaptas laiškas Kalėdų Seneliui</h3>
      <p className="note" style={{ margin: 0 }}>
        Parašykite laišką, kurį šeima atkurs per advento dienas: pavyzdžiui, užuominą, kur paslėpta didžioji dovana. Jis
        suplėšomas į {PIECES} skiautes, o kiekviena įvertinta diena grąžina vieną, ne iš eilės. Dalyviai mato tik
        grįžusias skiautes.
      </p>
      <label className="f">
        Laiško tekstas (bent {PIECES} žodžiai)
        <textarea rows={8} maxLength={LETTER_MAX} value={v} onChange={(e) => setV(e.target.value)} />
      </label>
      <p className="note" style={{ margin: 0 }}>
        {v.trim().length} / {LETTER_MAX} ženklų
      </p>
      {revealed > 0 && text && (
        <p className="note" style={{ margin: 0 }}>
          Jau grįžusių skiaučių: {revealed}. Skiautės grįžta ta pačia tvarka, todėl pataisymai matysis ir jau grįžusiose
          skiautėse.
        </p>
      )}
      <button className="btn fill" type="button" onClick={save}>
        Išsaugoti laišką
      </button>
      <p className="jmsg" aria-live="polite" style={{ margin: 0 }}>
        {msg}
      </p>
    </section>
  );
}
