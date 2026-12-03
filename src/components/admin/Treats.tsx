"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveTreats } from "@/app/actions";
import type { Treat } from "@/lib/types";

export function Treats({ treats, left }: { treats: Treat[]; left: Record<string, number> }) {
  const router = useRouter();
  const [rows, setRows] = useState(treats.map((t) => ({ n: t.n, q: String(t.q) })));
  const [msg, setMsg] = useState("");
  const save = async () => {
    const r = await saveTreats(rows.filter((t) => t.n.trim()).map((t) => ({ n: t.n, q: Number(t.q) })));
    setMsg(r.ok ? "Išsaugota." : r.error);
    if (r.ok) router.refresh();
  };
  return (
    <section className="box adm" style={{ display: "grid", gap: 8 }}>
      <h3>Skanėstų sąrašas</h3>
      <p className="note" style={{ margin: 0 }}>
        Kiekis: kiek nupirkta. Liko: kiek dar neišsukta.
      </p>
      {rows.map((t, i) => (
        <div key={i} className="tr-row">
          <input
            type="text"
            value={t.n}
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
            {left[t.n] ?? "-"}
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
