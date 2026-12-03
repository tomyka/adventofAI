"use client";
import { useState } from "react";

/* The day's work happens in the Gemini app: copy the task, open Gemini, bring back the share link. */
export function GeminiPanel({ text, url }: { text: string; url: string }) {
  const [msg, setMsg] = useState("");
  return (
    <div className="cnote">
      <p>
        <b>Šiandien kuriame Gemini programėlėje.</b>
      </p>
      <ol style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 4 }}>
        <li>Spausk mygtuką: užduotis nukopijuojama ir atsidaro Gemini.</li>
        <li>Įklijuok tekstą (Ctrl arba Cmd + V) ir kalbėkis su Gemini.</li>
        <li>
          Kai baigsi, Gemini spausk „Bendrinti“, nukopijuok nuorodą ir įklijuok ją dešinėje, laukelyje „Nuoroda į
          darbą“.
        </li>
      </ol>
      <a
        className="btn fill"
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setMsg("Užduotis nukopijuota. Įklijuok ją Gemini.");
          } catch {
            setMsg("Nepavyko nukopijuoti. Nukopijuok tekstą žemiau.");
          }
        }}
      >
        Kopijuoti užduotį ir atidaryti Gemini
      </a>
      <textarea readOnly rows={8} style={{ width: "100%" }} value={text} aria-label="Dienos užduotis Gemini" />
      <p className="jmsg" aria-live="polite" style={{ margin: 0 }}>
        {msg}
      </p>
    </div>
  );
}
