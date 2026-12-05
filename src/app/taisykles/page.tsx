import { requireMember } from "@/lib/family";
import { CR, D } from "@/lib/content";
import { BONUS, bonusPoints, FIRST_SCORED_DAY, TEAM_DAY, treatsLeft } from "@/lib/game";
import { RULES } from "@/lib/rules";

const DOUBLE_DAY = D.findIndex((x) => x.dbl) + 1;

export default async function Rules() {
  const f = await requireMember();
  const L = treatsLeft(f.settings.treats, f.evals);
  return (
    <>
      <section className="band" aria-label="Taisyklės">
        <div className="wrap">
          <h2>Mūsų AI ir varžybų taisyklės</h2>
          <ol className="rules">
            {RULES.map((r) => (
              <li key={r.t}>
                <b>{r.t}</b> {r.d}
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="band" aria-label="Kaip skiriami taškai">
        <div className="wrap">
          <h2>Kaip skiriami taškai</h2>
          <ol className="rules">
            <li>
              <b>Taškai prasideda nuo {FIRST_SCORED_DAY} dienos.</b> Pirmąsias {FIRST_SCORED_DAY - 1} dienas tik
              išbandai užduotis: jų pateikti nereikia ir taškų už jas nėra.
            </li>
            <li>
              <b>{CR.length} dalykai, kiekvienas nuo 1 iki 5 taškų.</b> Tėvai kiekvieną pateiktą darbą vertina pagal:{" "}
              {CR.map((c) => `„${c}“`).join(", ")}.
            </li>
            <li>
              <b>Premija +{BONUS}.</b> Jei atlikai dienos premijos užduotį, gauni dar {BONUS} taškus.
            </li>
            <li>
              <b>{DOUBLE_DAY} dieną taškai dvigubi.</b> Visi taškai dauginami iš 2, todėl premija tą dieną verta{" "}
              {`+${bonusPoints(DOUBLE_DAY)}`}.
            </li>
            <li>
              <b>Dieną laimi daugiausia taškų surinkęs dalyvis.</b> Jei keli surinko po lygiai, laimi visi jie. Kas
              nepateikė darbo, tą dieną gauna 0 taškų.
            </li>
            <li>
              <b>Komandos diena ({TEAM_DAY} d.).</b> Laimi visi, kas pateikė darbą, ir kiekvienas suka skanėstų ratą po
              vieną kartą.
            </li>
          </ol>
          <p className="note">Kalendoriuje aukso juosta po dienos skaičiumi reiškia savaitgalį.</p>
        </div>
      </section>
      <section className="band alt" aria-label="Skanėstai ir prizai">
        <div className="wrap">
          <h2>Skanėstai ir prizai</h2>
          <p>
            Kas laimėjo dieną, suka skanėstų ratą. Ratas parenka atsitiktinį skanėstą iš tų, kurių dar liko. Komandos
            dieną ratą suka visi, kas pateikė darbą.
          </p>
          <div className="cols" style={{ alignItems: "start" }}>
            <div>
              <h3 style={{ marginBottom: 10 }}>Skanėstai</h3>
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Skanėstas</th>
                      <th className="r">Iš viso</th>
                      <th className="r">Liko</th>
                    </tr>
                  </thead>
                  <tbody>
                    {L.map((t) => (
                      <tr key={t.n}>
                        <td>{t.n}</td>
                        <td className="r">{t.q}</td>
                        <td className="r">{t.left}</td>
                      </tr>
                    ))}
                    <tr>
                      <td>
                        <b>Iš viso</b>
                      </td>
                      <td className="r">
                        <b>{L.reduce((a, t) => a + t.q, 0)}</b>
                      </td>
                      <td className="r">
                        <b>{L.reduce((a, t) => a + t.left, 0)}</b>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div style={{ display: "grid", gap: 12 }}>
              <h3>Sezono prizai per Kūčias</h3>
              <div className="box">
                <span className="tag">1 vieta</span>
                <h3 style={{ marginTop: 8 }}>Didysis sezono prizas</h3>
                <p>
                  Daugiausia taškų per 24 dienas. Renkasi Kalėdų dienos šeimos veiklą ir gauna didesnę kūrybinę dovaną
                  (pvz., micro:bit rinkinį, knygą apie programavimą ar piešimo planšetę).
                </p>
              </div>
              <div className="box">
                <span className="tag">2 vieta</span>
                <h3 style={{ marginTop: 8 }}>Drąsos prizas</h3>
                <p>Taip pat gauna dovaną, tik mažesnę, ir diplomą. Varžybos turi būti smagios visiems.</p>
              </div>
              <div className="box">
                <span className="tag">Suaugusieji</span>
                <h3 style={{ marginTop: 8 }}>Dėl garbės</h3>
                <p>
                  Suaugusieji varžosi dėl dienos skanėstų ir garbės. Sezono prizus gauna geriausi vaikai. Jei daugiausia
                  taškų surinks kas nors iš suaugusiųjų, Kalėdų dienos šeimos veiklą renkasi šis žmogus.
                </p>
              </div>
              <div className="box">
                <span className="tag">Kartu</span>
                <h3 style={{ marginTop: 8 }}>Komandos vakaras</h3>
                <p>
                  Jei kiekvienas vaikas pateikė bent 20 darbų, visa šeima turi picų ir žaidimų vakarą, kuriame žaidžiami
                  tik vaikų sukurti žaidimai.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
