"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { addMember, updateMember, type Result } from "@/app/actions";
import type { Member } from "@/lib/types";

export function Members({ members, meId }: { members: Member[]; meId: string }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [nw, setNw] = useState({ email: "", name: "", plays: true, is_admin: false });
  const done = (r: Result, ok: string) => {
    setMsg(r.ok ? ok : r.error);
    if (r.ok) router.refresh();
    return r.ok;
  };
  return (
    <section className="box adm" style={{ display: "grid", gap: 10 }}>
      <h3>Dalyviai ir paskyros</h3>
      <p className="note" style={{ margin: 0 }}>
        Prisijungti gali tik čia pridėti Google paskyros el. paštai. „Žaidžia“: atlieka užduotis. „Admin“: vertina ir
        keičia nustatymus.
      </p>
      {members.map((m) => (
        <Row
          key={m.id}
          m={m}
          self={m.id === meId}
          onSave={async (v) => done(await updateMember(m.id, v), "Išsaugota.")}
        />
      ))}
      <form
        className="wrow"
        style={{ flexWrap: "wrap" }}
        onSubmit={async (e) => {
          e.preventDefault();
          if (done(await addMember(nw), "Pridėta.")) setNw({ email: "", name: "", plays: true, is_admin: false });
        }}
      >
        <input
          type="text"
          placeholder="Vardas"
          value={nw.name}
          maxLength={24}
          onChange={(e) => setNw({ ...nw, name: e.target.value })}
          aria-label="Naujo dalyvio vardas"
        />
        <input
          type="email"
          placeholder="Google el. paštas"
          value={nw.email}
          onChange={(e) => setNw({ ...nw, email: e.target.value })}
          aria-label="Naujo dalyvio el. paštas"
          style={{ flex: "1 1 220px" }}
        />
        <label className="chk">
          <input type="checkbox" checked={nw.plays} onChange={(e) => setNw({ ...nw, plays: e.target.checked })} />
          Žaidžia
        </label>
        <label className="chk">
          <input type="checkbox" checked={nw.is_admin} onChange={(e) => setNw({ ...nw, is_admin: e.target.checked })} />
          Admin
        </label>
        <button className="btn fill" type="submit">
          Pridėti
        </button>
      </form>
      <p className="jmsg" aria-live="polite" style={{ margin: 0 }}>
        {msg}
      </p>
    </section>
  );
}

function Row({
  m,
  self,
  onSave,
}: {
  m: Member;
  self: boolean;
  onSave: (v: { name: string; plays: boolean; is_admin: boolean; hidden: boolean }) => Promise<boolean>;
}) {
  const [v, setV] = useState({ name: m.name, plays: m.plays, is_admin: m.is_admin, hidden: m.hidden });
  const dirty = v.name !== m.name || v.plays !== m.plays || v.is_admin !== m.is_admin || v.hidden !== m.hidden;
  return (
    <div className="wrow" style={{ flexWrap: "wrap", opacity: m.hidden ? 0.6 : 1 }}>
      <input
        type="text"
        value={v.name}
        maxLength={24}
        onChange={(e) => setV({ ...v, name: e.target.value })}
        aria-label={`${m.email} vardas`}
      />
      <span className="note" style={{ flex: "1 1 200px" }}>
        {m.email}
      </span>
      <label className="chk">
        <input type="checkbox" checked={v.plays} onChange={(e) => setV({ ...v, plays: e.target.checked })} />
        Žaidžia
      </label>
      <label className="chk">
        <input
          type="checkbox"
          checked={v.is_admin}
          disabled={self}
          onChange={(e) => setV({ ...v, is_admin: e.target.checked })}
        />
        Admin
      </label>
      <label className="chk">
        <input
          type="checkbox"
          checked={v.hidden}
          disabled={self}
          onChange={(e) => setV({ ...v, hidden: e.target.checked })}
        />
        Pasitraukė
      </label>
      <button className="btn sm" type="button" disabled={!dirty} onClick={() => onSave(v)}>
        Išsaugoti
      </button>
    </div>
  );
}
