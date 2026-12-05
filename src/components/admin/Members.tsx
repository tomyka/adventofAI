"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { addMember, updateMember, type Result } from "@/app/actions";
import type { AdminMember } from "@/lib/types";
import type { AiTool } from "@/lib/tool";

const ADMIN_WARN =
  "Administratorius vertina dienas, mato visų darbus dar prieš vertinimą ir keičia visus nustatymus. Tikrai suteikti šias teises?";

export function Members({ members, meId }: { members: AdminMember[]; meId: string }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [nw, setNw] = useState({ email: "", name: "", plays: true, is_admin: false });
  const [confirmAdd, setConfirmAdd] = useState(false);
  const done = (r: Result, ok: string) => {
    setMsg(r.ok ? ok : r.error);
    if (r.ok) router.refresh();
    return r.ok;
  };
  const add = async () => {
    setConfirmAdd(false);
    if (done(await addMember(nw), "Pridėta.")) setNw({ email: "", name: "", plays: true, is_admin: false });
  };
  return (
    <section className="box adm" style={{ display: "grid", gap: 10 }}>
      <h3>Dalyviai ir paskyros</h3>
      <div className="note" style={{ margin: 0, display: "grid", gap: 4 }}>
        <p style={{ margin: 0 }}>Prisijungti gali tik čia pridėti Google paskyros el. paštai.</p>
        <p style={{ margin: 0 }}>
          <b>Žaidžia:</b> atlieka užduotis ir rodomas taškų lentelėje. Nuėmus varnelę, žmogus vis tiek gali prisijungti,
          bet dingsta iš taškų lentelės ir dienų rezultatų. Dienų laimėtojai tada skaičiuojami be šio žmogaus. Taškai
          neištrinami: uždėjus varnelę, jie vėl matomi.
        </p>
        <p style={{ margin: 0 }}>
          <b>Programa:</b> Gemini arba ChatGPT. Pasirinkus ChatGPT, žmogui visi tekstai ir mygtukai kalba apie ChatGPT.
        </p>
        <p style={{ margin: 0 }}>
          <b>Admin:</b> vertina dienas, mato visų darbus dar prieš vertinimą ir keičia nustatymus.
        </p>
        <p style={{ margin: 0 }}>
          <b>Pasitraukė:</b> nebegali prisijungti ir niekur nerodomas. Darbai ir taškai neištrinami: nuėmus varnelę,
          viskas grįžta.
        </p>
      </div>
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
          if (nw.is_admin) setConfirmAdd(true);
          else await add();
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
          <input
            type="checkbox"
            checked={nw.is_admin}
            onChange={(e) => {
              setConfirmAdd(false);
              setNw({ ...nw, is_admin: e.target.checked });
            }}
          />
          Admin
        </label>
        <button className="btn fill" type="submit">
          Pridėti
        </button>
      </form>
      {confirmAdd && (
        <Confirm
          text={`${nw.name || nw.email}: ${ADMIN_WARN}`}
          yes="Taip, pridėti kaip administratorių"
          onYes={add}
          onNo={() => setConfirmAdd(false)}
        />
      )}
      <p className="jmsg" aria-live="polite" style={{ margin: 0 }}>
        {msg}
      </p>
    </section>
  );
}

function Confirm({ text, yes, onYes, onNo }: { text: string; yes: string; onYes: () => void; onNo: () => void }) {
  return (
    <div className="confirm" role="alert" style={{ display: "grid", gap: 8, flexBasis: "100%" }}>
      <p style={{ margin: 0 }}>{text}</p>
      <div className="wrow">
        <button className="btn fill" type="button" onClick={onYes}>
          {yes}
        </button>
        <button className="btn" type="button" onClick={onNo}>
          Atšaukti
        </button>
      </div>
    </div>
  );
}

function Row({
  m,
  self,
  onSave,
}: {
  m: AdminMember;
  self: boolean;
  onSave: (v: {
    name: string;
    plays: boolean;
    is_admin: boolean;
    hidden: boolean;
    ai_tool?: AiTool;
  }) => Promise<boolean>;
}) {
  /* before migration 20261206120000_ai_tool.sql the row has no ai_tool: it counts as Gemini */
  const tool0: AiTool = m.ai_tool ?? "gemini";
  const [v, setV] = useState({
    name: m.name,
    plays: m.plays,
    is_admin: m.is_admin,
    hidden: m.hidden,
    ai_tool: tool0,
  });
  const [confirming, setConfirming] = useState(false);
  const dirty =
    v.name !== m.name ||
    v.plays !== m.plays ||
    v.is_admin !== m.is_admin ||
    v.hidden !== m.hidden ||
    v.ai_tool !== tool0;
  const save = async () => {
    setConfirming(false);
    /* the tool is sent only when it changed, so everything else saves even before the column exists */
    const { ai_tool, ...rest } = v;
    await onSave(ai_tool !== tool0 ? { ...rest, ai_tool } : rest);
  };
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
        Programa:{" "}
        <select
          value={v.ai_tool}
          onChange={(e) => setV({ ...v, ai_tool: e.target.value === "chatgpt" ? "chatgpt" : "gemini" })}
          aria-label={`${m.email} dirbtinio intelekto programa`}
        >
          <option value="gemini">Gemini</option>
          <option value="chatgpt">ChatGPT</option>
        </select>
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
      <button
        className="btn sm"
        type="button"
        disabled={!dirty}
        onClick={() => (v.is_admin && !m.is_admin ? setConfirming(true) : save())}
      >
        Išsaugoti
      </button>
      {self && (
        <p className="note" style={{ margin: 0, flexBasis: "100%" }}>
          Tai tu. Savo „Admin“ ir „Pasitraukė“ pakeisti negali, kad neužsirakintum sau kelio į Admin.
        </p>
      )}
      {confirming && (
        <Confirm
          text={`${v.name}: ${ADMIN_WARN}`}
          yes="Taip, padaryti administratoriumi"
          onYes={save}
          onNo={() => setConfirming(false)}
        />
      )}
    </div>
  );
}
