"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveSettings } from "@/app/actions";
import type { Settings } from "@/lib/types";

export function SettingsForm({ s, skillText }: { s: Settings; skillText: string }) {
  const router = useRouter();
  const [v, setV] = useState({ skill_url: s.skill_url ?? "", unlock_all: s.unlock_all });
  const [msg, setMsg] = useState("");
  const [copied, setCopied] = useState("");
  const save = async () => {
    const r = await saveSettings(v);
    setMsg(r.ok ? "Išsaugota." : r.error);
    if (r.ok) router.refresh();
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(skillText);
      setCopied("Nukopijuota. Įklijuokite instrukcijas Gemini.");
    } catch {
      setCopied("Nepavyko nukopijuoti. Pažymėkite tekstą ir nukopijuokite jį.");
    }
  };
  return (
    <section className="box adm" style={{ display: "grid", gap: 12 }}>
      <h3>Gemini ir kalendorius</h3>
      <p className="note" style={{ margin: 0 }}>
        Visos užduotys atliekamos Gemini programėlėje su šeimos Google AI planu. Mygtukas dienos puslapyje nukopijuoja
        užduotį ir atidaro Gemini. Jei norite, Gemini programėlėje galite susikurti savo elfų pagalbininką su toliau
        pateiktomis instrukcijomis, bendrinti jį su šeima ir jo nuorodą įklijuoti čia: tada mygtukas atidarys jį.
      </p>
      <div style={{ display: "grid", gap: 6 }}>
        <b>1. Elfų pagalbininko instrukcijos</b>
        <textarea
          readOnly
          rows={6}
          style={{ width: "100%" }}
          value={skillText}
          aria-label="Elfų pagalbininko instrukcijos"
        />
        <div className="wrow">
          <button className="btn" type="button" onClick={copy}>
            Kopijuoti instrukcijas
          </button>
          <span className="note" role="status">
            {copied}
          </span>
        </div>
      </div>
      <label className="f">
        2. Bendrinamo pagalbininko nuoroda (nebūtina)
        <input
          type="url"
          value={v.skill_url}
          placeholder="https://gemini.google.com/..."
          onChange={(e) => setV({ ...v, skill_url: e.target.value })}
        />
      </label>
      <label className="chk">
        <input type="checkbox" checked={v.unlock_all} onChange={(e) => setV({ ...v, unlock_all: e.target.checked })} />
        Atrakinti visas 24 dienas iš karto (bandymui)
      </label>
      <p className="note" style={{ margin: 0 }}>
        Atsirakina ir visų dalyvių kalendorius: vaikai iškart matys visas užduotis ir galės jas pateikti.
      </p>
      <button className="btn fill" type="button" onClick={save}>
        Išsaugoti nustatymus
      </button>
      <p className="jmsg" aria-live="polite" style={{ margin: 0 }}>
        {msg}
      </p>
    </section>
  );
}
