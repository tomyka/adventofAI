import { requireMember } from "@/lib/family";
import { ELVES } from "@/lib/content";
import { FIRST_SCORED_DAY, piecesBack, players } from "@/lib/game";
import { ElfMini } from "@/components/ElfMini";
import { Letter } from "@/components/Letter";
import { getRevealed } from "@/lib/letter-data";

/* names stay in the nominative: the sentence is built so no name is ever declined */
const crew = (n: string[]) =>
  n.length < 2 ? (n[0] ?? "dar renkama") : n.slice(0, -1).join(", ") + " ir " + n[n.length - 1];

export default async function Story() {
  const f = await requireMember();
  const back = piecesBack(f.evals.length);
  const pieces = await getRevealed(back);
  return (
    <section className="band" aria-label="Istorija">
      <div className="wrap">
        <div className="story">
          <div>
            <h2>Istorija: Suplėšytas laiškas</h2>
            <p>
              Kažkas mūsų šeimoje parašė <b>slaptą laišką Kalėdų Seneliui</b>. Kas jame parašyta, kol kas nežino niekas,
              išskyrus rašytoją.
            </p>
            <p>
              Bet į namus įsėlino <b>Pilkasis Nuobodis</b>. Jis suplėšė laišką į 24 skiautes ir išbarstė jas po
              užduotis, kurias įveikti gali tik tikri kūrėjai.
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
              nieko nesugalvoja. Jų magija veikia tik tada, kai žmogus duoda gerą idėją ir tikslų prašymą.
            </p>
            <p>
              Todėl elfams reikia žmonių. Kūrėjų komanda: <b>{crew(players(f.members).map((m) => m.name))}</b>.
              Pirmąsias {FIRST_SCORED_DAY - 1} dienas tik išbandome užduotis, o nuo {FIRST_SCORED_DAY} dienos kiekviena
              įvertinta diena grąžina vieną laiško skiautę. Pirmas vertinimas grąžina ir pirmųjų dienų skiautes.
              Skiautės grįžta ne iš eilės, todėl spėliokite, kokių žodžių trūksta. Kas laimėjo dieną, suka skanėstų
              ratą. Per Kūčias, kai grįš visos skiautės, laišką perskaitysime visi kartu.
            </p>
          </div>
          <aside className="box letbox">
            <h3>Suplėšytas laiškas</h3>
            <Letter pieces={pieces} revealed={back} admin={f.admin} />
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
