"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveSettings } from "@/app/actions";
import { D } from "@/lib/content";
import type { Settings } from "@/lib/types";
import type { ModelOption } from "@/lib/models";

export function SettingsForm({ s, models, modelsError, skillText }: { s: Settings; models: ModelOption[]; modelsError: string; skillText: string }) {
  const router = useRouter();
  const [v, setV] = useState({ model: s.model, day_models: s.day_models, gemini_days: s.gemini_days, skill_url: s.skill_url ?? "", unlock_all: s.unlock_all });
  const [pick, setPick] = useState({ day: "21", model: "" });
  const [msg, setMsg] = useState("");
  /* the current choices stay selectable even if the list could not be loaded */
  const opts = [...models, ...[v.model, ...Object.values(v.day_models)].filter((id) => id && !models.some((m) => m.id === id)).map((id) => ({ id, name: id, price: "?" }))];
  const label = (id: string) => { const m = opts.find((o) => o.id === id); return m ? `${m.name} (${m.price})` : id; };
  const save = async () => {
    const r = await saveSettings(v);
    setMsg(r.ok ? "Išsaugota." : r.error);
    if (r.ok) router.refresh();
  };
  const toggleDay = (d: number) => setV({ ...v, gemini_days: v.gemini_days.includes(d) ? v.gemini_days.filter((x) => x !== d) : [...v.gemini_days, d] });

  return (
    <section className="box adm" style={{ display: "grid", gap: 12 }}>
      <h3>AI elfas ir kalendorius</h3>
      {modelsError && <p className="jmsg" style={{ margin: 0 }}>{modelsError}</p>}
      <label className="f">Elfo modelis (kaina už milijoną žodžių dalių: įvestis / išvestis)
        <select value={v.model} onChange={(e) => setV({ ...v, model: e.target.value })}>
          {opts.map((m) => <option key={m.id} value={m.id}>{m.name} - {m.id} ({m.price})</option>)}
        </select>
      </label>
      <div className="f" style={{ display: "grid", gap: 6 }}>
        <span>Ypatingos dienos: tą dieną elfas naudoja kitą modelį</span>
        {Object.entries(v.day_models).sort(([a], [b]) => +a - +b).map(([d, id]) => (
          <div key={d} className="wrow"><span>{d}. {D[+d - 1].t}: <b>{label(id)}</b></span><span className="sp" />
            <button className="btn sm" type="button" onClick={() => { const n = { ...v.day_models }; delete n[d]; setV({ ...v, day_models: n }); }}>Pašalinti</button></div>
        ))}
        <div className="wrow" style={{ flexWrap: "wrap" }}>
          <select value={pick.day} onChange={(e) => setPick({ ...pick, day: e.target.value })} aria-label="Diena">{D.map((x, i) => <option key={i} value={i + 1}>{i + 1}. {x.t}</option>)}</select>
          <select value={pick.model} onChange={(e) => setPick({ ...pick, model: e.target.value })} aria-label="Modelis tai dienai" style={{ flex: "1 1 220px" }}>
            <option value="">Pasirinkite modelį</option>{opts.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.price})</option>)}
          </select>
          <button className="btn" type="button" disabled={!pick.model} onClick={() => setV({ ...v, day_models: { ...v.day_models, [pick.day]: pick.model } })}>Pridėti</button>
        </div>
      </div>
      <div className="f" style={{ display: "grid", gap: 6 }}>
        <span>Dienos Gemini programėlėje (šeimos Google AI planas). Kitos dienos lieka svetainės elfui.</span>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }} role="group" aria-label="Dienos Gemini programėlėje">
          {D.map((_, i) => <label key={i} className="chk"><input type="checkbox" checked={v.gemini_days.includes(i + 1)} onChange={() => toggleDay(i + 1)} />{i + 1}</label>)}
        </div>
      </div>
      <label className="f">Bendrinamo Gemini skill nuoroda (nebūtina)<input type="url" value={v.skill_url} placeholder="https://gemini.google.com/..." onChange={(e) => setV({ ...v, skill_url: e.target.value })} /></label>
      <details><summary>Skill instrukcijos (nukopijuokite į Gemini skill)</summary><textarea readOnly rows={6} style={{ width: "100%" }} value={skillText} /></details>
      <label className="chk"><input type="checkbox" checked={v.unlock_all} onChange={(e) => setV({ ...v, unlock_all: e.target.checked })} />Atrakinti visas dienas iš karto (bandymui)</label>
      <button className="btn fill" type="button" onClick={save}>Išsaugoti nustatymus</button>
      <p className="jmsg" aria-live="polite" style={{ margin: 0 }}>{msg}</p>
    </section>
  );
}
