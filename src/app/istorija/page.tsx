import { requireMember } from "@/lib/family";
import { ELVES } from "@/lib/content";
import { players } from "@/lib/game";
import { ElfMini } from "@/components/ElfMini";
import { Sodas } from "@/components/Sodas";

const crew = (n: string[]) => (n.length < 2 ? (n[0] ?? "tave") : n.slice(0, -1).join(", ") + " ir " + n[n.length - 1]);

export default async function Story() {
  const f = await requireMember();
  return (
    <section className="band" aria-label="Istorija">
      <div className="wrap">
        <div className="story">
          <div>
            <h2>Istorija: Svajonių staklės</h2>
            <p>
              Kalėdų Senelio dirbtuvėse stovi <b>Svajonių staklės</b>. Jos audžia dovanas iš vaikų idėjų, o jų širdis
              yra didžiulis šiaudinis sodas iš 24 auksinių šiaudelių.
            </p>
            <p>
              Šiais metais į dirbtuves įsėlino <b>Pilkasis Nuobodis</b>. Jis išvogė visus 24 šiaudelius ir išbarstė juos
              po užduotis, kurias įveikti gali tik tikri kūrėjai. Staklės sustojo.
            </p>
            <p>
              Padėti atskubėjo keturi <b>AI elfai</b>:{" "}
              <b>
                <span className="ai">AI</span>stė
              </b>
              ,{" "}
              <b>
                <span className="ai">AI</span>das
              </b>
              ,{" "}
              <b>
                <span className="ai">AI</span>varas
              </b>{" "}
              ir{" "}
              <b>
                <span className="ai">AI</span>rida
              </b>
              . Jie moka programuoti, piešti ir rašyti greičiau už bet ką pasaulyje. Bet turi vieną paslaptį: patys
              nieko nesugalvoja. Jų magija veikia tik tada, kai žmogus duoda gerą idėją ir tikslų burtažodį.
            </p>
            <p>
              Todėl elfai kviečia drąsius kūrėjus: <b>{crew(players(f.members).map((m) => m.name))}</b>. Kiekviena
              įvertinta diena grąžina vieną sodo dalį, ir sodas vėl auga. Dienos geriausias kūrėjas suka skanėstų ratą,
              o per Kūčias, kai sodas bus vėl sveikas, Svajonių staklės vėl pradės austi.
            </p>
          </div>
          <aside className="box sodbox">
            <h3>Kabantis sodas</h3>
            <Sodas n={f.evals.length} />
          </aside>
        </div>
        <div className="cast">
          {ELVES.map((e, i) => (
            <div key={e.n} className="box">
              <ElfMini i={i} />
              <div>
                <b>
                  <span className="ai">AI</span>
                  {e.n}
                </b>
                <p className="note" style={{ margin: "2px 0 0" }}>
                  {e.t}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
