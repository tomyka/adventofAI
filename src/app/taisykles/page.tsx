import { requireMember } from "@/lib/family";
import { treatsLeft } from "@/lib/game";

export default async function Rules() {
  const f = await requireMember();
  const L = treatsLeft(f.settings.treats, f.evals);
  return (
    <>
      <section className="band" aria-label="Taisyklės">
        <div className="wrap">
          <h2>Mūsų AI ir varžybų taisyklės</h2>
          <ol className="rules">
            <li>
              <b>Asmeninė info lieka namie.</b> AI nesakau savo pavardės, adreso, mokyklos, telefono ar slaptažodžių.
            </li>
            <li>
              <b>AI gali klysti.</b> Svarbius faktus visada patikrinu kitur arba paklausiu kito šeimos nario.
            </li>
            <li>
              <b>Keista? Sustoju ir parodau.</b> Jei AI pasako ką nors nemalonaus ar keisto, parodau kitam šeimos
              nariui.
            </li>
            <li>
              <b>Idėjos mano.</b> Nekopijuoju kitų dalyvių idėjų. Kas nusirašo, tą dieną negauna balų.
            </li>
            <li>
              <b>Sportiškai.</b> Pralaimėjus pasveikinu laimėtoją. Rytoj nauja diena ir naujas ratas.
            </li>
            <li>
              <b>Dalinuosi protingai.</b> Savo kūrinių nuorodas siunčiu tik šeimai ir draugams, kuriuos pažįstu.
            </li>
          </ol>
        </div>
      </section>
      <section className="band alt" aria-label="Skanėstai ir prizai">
        <div className="wrap">
          <h2>Skanėstai ir prizai</h2>
          <p>
            Dienos nugalėtojas suka skanėstų ratą: jis parenka atsitiktinį skanėstą iš sąrašo, kuriame dar liko vienetų.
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
                <h3 style={{ marginTop: 8 }}>Sezono čempionas</h3>
                <p>
                  Daugiausia taškų per 24 dienas. Renkasi Kalėdų dienos šeimos veiklą ir gauna didesnę kūrybinę dovaną
                  (pvz., micro:bit rinkinį, knygą apie programavimą ar piešimo planšetę).
                </p>
              </div>
              <div className="box">
                <span className="tag">2 vieta</span>
                <h3 style={{ marginTop: 8 }}>Drąsiausias kūrėjas</h3>
                <p>Taip pat gauna dovaną, tik mažesnę, ir diplomą. Varžybos turi būti smagios visiems.</p>
              </div>
              <div className="box">
                <span className="tag">Suaugusieji</span>
                <h3 style={{ marginTop: 8 }}>Dėl garbės</h3>
                <p>
                  Suaugę dalyviai varžosi dėl dienos skanėstų ir garbės. Sezono prizus gauna geriausi vaikai, bet jei
                  suaugęs surinks daugiausia taškų, jis renkasi Kalėdų dienos šeimos veiklą.
                </p>
              </div>
              <div className="box">
                <span className="tag">Kartu</span>
                <h3 style={{ marginTop: 8 }}>Komandos vakaras</h3>
                <p>
                  Jei abu vaikai pateikė bent 20 darbų, visa šeima turi picų ir žaidimų vakarą, kuriame žaidžiami tik
                  vaikų sukurti žaidimai.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
