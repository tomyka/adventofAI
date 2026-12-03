"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveSettings } from "@/app/actions";
import type { Settings } from "@/lib/types";

export function SettingsForm({ s, skillText }: { s: Settings; skillText: string }) {
  const router = useRouter();
  const [v, setV] = useState({ skill_url: s.skill_url ?? "", unlock_all: s.unlock_all });
  const [msg, setMsg] = useState("");
  const save = async () => {
    const r = await saveSettings(v);
    setMsg(r.ok ? "Išsaugota." : r.error);
    if (r.ok) router.refresh();
  };
  return (
    <section className="box adm" style={{ display: "grid", gap: 12 }}>
      <h3>Gemini ir kalendorius</h3>
      <p className="note" style={{ margin: 0 }}>
        Visos užduotys atliekamos Gemini programėlėje su šeimos Google AI planu. Mygtukas dienos puslapyje nukopijuoja
        užduotį ir atidaro Gemini arba bendrinamą skill.
      </p>
      <label className="f">
        Bendrinamo Gemini skill nuoroda (nebūtina)
        <input
          type="url"
          value={v.skill_url}
          placeholder="https://gemini.google.com/..."
          onChange={(e) => setV({ ...v, skill_url: e.target.value })}
        />
      </label>
      <details>
        <summary>Skill instrukcijos (nukopijuokite į Gemini skill)</summary>
        <textarea readOnly rows={6} style={{ width: "100%" }} value={skillText} />
      </details>
      <label className="chk">
        <input type="checkbox" checked={v.unlock_all} onChange={(e) => setV({ ...v, unlock_all: e.target.checked })} />
        Atrakinti visas dienas iš karto (bandymui)
      </label>
      <button className="btn fill" type="button" onClick={save}>
        Išsaugoti nustatymus
      </button>
      <p className="jmsg" aria-live="polite" style={{ margin: 0 }}>
        {msg}
      </p>
    </section>
  );
}
