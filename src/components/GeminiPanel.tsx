"use client";
import { useState } from "react";
import { hasBlanks } from "@/lib/blanks";

/* Google's help page for sharing a Gemini chat; the steps below follow it (checked 2026-12-03). */
const SHARE_HELP = "https://support.google.com/gemini/answer/13743730?hl=lt";

/* The day's work happens in the Gemini app: copy the task, open Gemini, and on scored days bring back the share link.
   R-34: days 1 to 5 are not scored, so `scored` is false there and the panel is only three short steps. */
export function GeminiPanel({ text, url, scored }: { text: string; url: string; scored: boolean }) {
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const blanks = hasBlanks(text);
  const field = (
    <textarea
      readOnly
      rows={scored ? 8 : 5}
      style={{ width: "100%" }}
      value={text}
      aria-label="Dienos užduotis Gemini"
    />
  );
  return (
    <div className="cnote">
      <p>
        <b>{scored ? "Dienos elfo užduotį atliksi Gemini programėlėje." : "Atlik šios dienos užduotį su Gemini."}</b>
      </p>
      {scored ? (
        <ol style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 6 }}>
          <li>Spausk mygtuką žemiau: užduotis nukopijuojama, o Gemini atsidaro naujame skirtuke.</li>
          <li>
            Gemini apačioje yra laukelis žinutei. Spustelk jį ir įklijuok užduotį: „Windows“ kompiuteryje spausk Ctrl+V,
            „Mac“ kompiuteryje Cmd+V, arba spustelk dešiniuoju pelės mygtuku ir pasirink „Įklijuoti“. Telefone palaikyk
            pirštą laukelyje ir pasirink „Įklijuoti“. Tada išsiųsk žinutę.
          </li>
          <li>Kurk kartu su Gemini: rašyk, ko nori, ir taisyk, kol tau patiks.</li>
          <li>
            Kai baigsi, Gemini programėlėje spausk „Bendrinti“. Šis mygtukas yra po Gemini atsakymu arba viršuje
            (kartais jis vadinasi „Bendrinti ir eksportuoti“). Tada spausk „Bendrinti pokalbį“. Nuoroda nukopijuojama
            pati. Jei matai mygtuką „Kopijuoti viešąją nuorodą“, spausk jį.
          </li>
          <li>
            Nuoroda yra interneto adresas, kuris prasideda https://g.co/gemini/share/ arba
            https://gemini.google.com/share/. Įklijuok ją šiame puslapyje, laukelyje „Nuoroda į darbą“.
          </li>
          <li>
            Pokalbį pagal nuorodą gali atidaryti kiekvienas, kas ją turi. Todėl pokalbyje nerašyk savo pavardės, adreso
            ar telefono numerio, o nuorodą siųsk tik šeimai.
          </li>
        </ol>
      ) : (
        <ol style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 6 }}>
          <li>Spausk mygtuką žemiau: užduotis nukopijuojama, o Gemini atsidaro.</li>
          <li>Įklijuok užduotį Gemini laukelyje žinutei (Ctrl+V, „Mac“ kompiuteryje Cmd+V) ir išsiųsk.</li>
          <li>Kurk kartu su Gemini, kol tau patiks.</li>
        </ol>
      )}
      {blanks && (
        <p className="blanks">
          <b>Šioje užduotyje yra skliaustų su žodžiais „(čia ...)“.</b> Prieš siųsdamas žinutę Gemini, ištrink kiekvieną
          tokį skliaustą ir parašyk savo žodžiais tai, ko jis prašo. Jei jo nepakeisi, Gemini gaus pačius skliaustus.
        </p>
      )}
      <a
        className="btn fill"
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setMsg({
              ok: true,
              t: blanks
                ? "Užduotis nukopijuota. Įklijavęs pakeisk skliaustus „(čia ...)“ savo žodžiais ir tik tada siųsk."
                : "Užduotis nukopijuota. Įklijuok ją Gemini laukelyje žinutei.",
            });
          } catch {
            setMsg({ ok: false, t: "Nepavyko nukopijuoti. Pažymėk tekstą žemiau ir nukopijuok jį." });
          }
        }}
      >
        Kopijuoti užduotį ir atidaryti Gemini
      </a>
      {/* right under the button, so it is seen before Gemini's tab takes over */}
      <p className={msg?.ok ? "ok" : "jmsg"} role="status" style={{ margin: 0 }}>
        {msg?.t}
      </p>
      {scored ? (
        field
      ) : (
        <details open={msg?.ok === false} style={{ width: "100%" }}>
          <summary>Rodyti nukopijuojamą tekstą</summary>
          {field}
        </details>
      )}
      {scored && (
        <p className="note">
          Žingsniai patikrinti pagal{" "}
          <a href={SHARE_HELP} target="_blank" rel="noopener noreferrer">
            „Google“ pagalbos puslapį apie Gemini pokalbių bendrinimą
          </a>
          . Mygtukų pavadinimai tavo Gemini gali šiek tiek skirtis.
        </p>
      )}
    </div>
  );
}
