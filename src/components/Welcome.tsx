import { ELVES } from "@/lib/content";
import { RULES } from "@/lib/rules";
import { ElfMini } from "@/components/ElfMini";
import { SignInButton } from "@/components/SignInButton";
import { Drift, Snow } from "@/components/Snow";

const STEPS: readonly { readonly t: string; readonly d: string }[] = [
  { t: "Atsidaro durelės", d: "Kiekvieną gruodžio dieną vidurnaktį atsidaro naujos durelės su nauja užduotimi." },
  {
    t: "Kuri su Gemini",
    d: "Vienu mygtuku nukopijuoji dienos elfo užduotį ir atidarai Gemini programėlę. Gemini padeda, bet kuri tu.",
  },
  {
    t: "Pateiki darbą",
    d: "Įklijuoji nuorodą arba trumpai aprašai, ką sukūrei. Kol diena neįvertinta, savo darbą matai tik tu.",
  },
  {
    t: "Ratas ir laiškas",
    d: "Įvertinus dieną, visi mato visų darbus. Kas laimėjo dieną, suka skanėstų ratą, o grįžta viena suplėšyto laiško skiautė.",
  },
];

/* the first page a signed-out visitor sees: what the calendar is, how a day goes, who the elves are */
export function Welcome() {
  return (
    <>
      <section className="band top wel" aria-label="Sveiki">
        <Snow />
        <div className="wrap whero">
          <div className="wtext">
            <p className="kick">Gruodžio 1-24 · šeimos žaidimas</p>
            <h1>
              Sveiki atvykę į <span className="ai">AI</span> advento kalendorių!
            </h1>
            <p className="lead">
              24 dienos, 24 užduotys. Kartu su dirbtiniu intelektu (AI) kursi istorijas, paveikslėlius, dainas ir net
              žaidimus, o kas vakarą sužinosi, kas laimėjo dieną.
            </p>
            <div className="acts">
              <SignInButton />
              <span className="wnote">Prisijungti gali tik pakviesti šeimos nariai.</span>
            </div>
          </div>
          <div className="doors" aria-hidden="true">
            {Array.from({ length: 24 }, (_, i) => (
              <span key={i} className={i < 3 ? "open" : ""}>
                {i + 1}
              </span>
            ))}
          </div>
        </div>
        <Drift />
      </section>

      <section className="band" aria-label="Kaip tai veikia">
        <div className="wrap">
          <h2>Kaip praeina viena diena</h2>
          <ol className="rules">
            {STEPS.map((s) => (
              <li key={s.t}>
                <b>{s.t}.</b> {s.d}
              </li>
            ))}
          </ol>
          <p className="note wkid">
            Mažiausieji žaidžia kartu su tėvais ar seneliais: šie atlieka Gemini dalį savo paskyroje ir įrašo darbą.
          </p>
        </div>
      </section>

      <section className="band alt" aria-label="Elfai">
        <div className="wrap">
          <h2>Susipažink su elfais</h2>
          <p>Kiekvieną dieną budi vienas iš keturių elfų ir duoda dienos užduotį. Ją atliksi Gemini programėlėje.</p>
          <div className="cast">
            {ELVES.map((e, i) => (
              <div key={e.n} className="box">
                <ElfMini i={i} />
                <div>
                  <h3>
                    <span className="ai">AI</span>
                    {e.n}
                  </h3>
                  <p className="note" style={{ margin: 0 }}>
                    {e.t}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="band" aria-label="Svarbiausios taisyklės">
        <div className="wrap">
          <h2>Trys svarbiausios taisyklės</h2>
          <ol className="rules">
            {RULES.slice(0, 3).map((r) => (
              <li key={r.t}>
                <b>{r.t}</b> {r.d}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="band top wend" aria-label="Pradėti">
        <Snow />
        <div className="wrap">
          <h2>Pasiruošę? Atidarykime pirmąsias dureles.</h2>
          <SignInButton />
        </div>
      </section>
    </>
  );
}
