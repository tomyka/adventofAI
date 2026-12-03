"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveTreats } from "@/app/actions";
import type { Treat } from "@/lib/types";

/* o: the saved name of the row, so a rename moves the treats already won with it (#4); new rows have none */
type Row = { n: string; q: string; o?: string };
const rowsOf = (treats: Treat[]): Row[] => treats.map((t) => ({ n: t.n, q: String(t.q), o: t.n }));

export function Treats({ treats, left }: { treats: Treat[]; left: Record<string, number> }) {
  const router = useRouter();
  const [rows, setRows] = useState(() => rowsOf(treats));
  const [msg, setMsg] = useState("");
  const save = async () => {
    const r = await saveTreats(
      rows.filter((t) => t.n.trim()).map((t) => ({ n: t.n, q: Number(t.q), ...(t.o ? { o: t.o } : {}) })),
    );
    setMsg(r.ok ? "Išsaugota." : r.error);
    if (!r.ok) return;
    /* the saved names are the originals for the next rename */
    setRows((rs) => rs.filter((t) => t.n.trim()).map((t) => ({ ...t, n: t.n.trim(), o: t.n.trim() })));
    router.refresh();
  };
  return (
    <section className="box adm" style={{ display: "grid", gap: 8 }}>
      <h3>Skanėstų sąrašas</h3>
      <p className="note" style={{ margin: 0 }}>
        Kiekis: kiek nupirkta. Liko: kiek dar neišsukta. Pervadinus skanėstą, jau laimėti skanėstai lieka ir gauna naują
        pavadinimą.
      </p>
      {rows.map((t, i) => (
        <div key={i} className="tr-row">
          <input
            type="text"
            value={t.n}
            maxLength={60}
            title={t.n}
            aria-label="Skanėstas"
            onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, n: e.target.value } : x)))}
          />
          <input
            type="text"
            inputMode="numeric"
            value={t.q}
            aria-label="Kiekis"
            onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))}
          />
          <span className="note" title="Liko">
            {t.o ? (left[t.o] ?? "-") : "-"}
          </span>
          <button
            className="btn"
            type="button"
            aria-label="Pašalinti"
            onClick={() => setRows(rows.filter((_, j) => j !== i))}
          >
            ×
          </button>
        </div>
      ))}
      <div className="wrow">
        <button className="btn" type="button" onClick={() => setRows([...rows, { n: "", q: "1" }])}>
          Pridėti eilutę
        </button>
        <button className="btn fill" type="button" onClick={save}>
          Išsaugoti sąrašą
        </button>
      </div>
      <p className="jmsg" aria-live="polite" style={{ margin: 0 }}>
        {msg}
      </p>
    </section>
  );
}
