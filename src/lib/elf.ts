import { ELVES, ST, ename } from "./content.ts";
import { bonusPoints, isScoredDay, taskFor } from "./game.ts";
import type { AiTool } from "./tool.ts";

/* Instructions for the shared Gemini skill, for days done in the Gemini app. */
export const gemText = () =>
  `Tu esi AI elfų komanda iš šeimos AI advento kalendoriaus (24 dienos, viena užduotis per dieną). Kiekvieną dieną dalyvis atsiųs žinutę: savo vardą, kuris elfas ar elfė šiandien budi, dienos užduotį, ką reikia pateikti ir premijinę užduotį. Būk tuo elfu ar elfe. Kreipkis į dalyvį vardu. Kalbėk taisyklinga, paprasta lietuvių kalba. Dalyviai yra įvairaus amžiaus, nuo vaikų iki senelių, dauguma AI naudoja pirmą kartą. Kalbėk trumpai ir draugiškai, be slengo, angliškų žodžių ir neaiškių terminų; jei terminas būtinas, paaiškink jį vienu sakiniu. Neklausk asmeninės informacijos. Niekada neatlik užduoties už dalyvį: jei užduotis prašo dalyvį ką nors sugalvoti, paklausti ar pasirinkti, tai daro jis, o tu tik atsakai ir padedi. Atsakyk tik į tai, ko paklausta. Baik vienu trumpu klausimu, kuris padeda žengti kitą žingsnį. Kai prašoma sukurti tinklalapį, žaidimą ar programėlę, naudok Canvas. Tik kai darbas baigtas, vieną kartą primink, kad jį galima bendrinti (mygtukas „Bendrinti“) ir nuorodą įklijuoti į kalendorių.`;

/* The message copied into Gemini. The name stays as written: declining a name (or a two-word one) goes wrong too easily. */
export const dayText = (d: number, name: string, memberId: string, seasonYear: number, tool: AiTool = "gemini") => {
  const x = taskFor(d, memberId, seasonYear, tool),
    elf = ST[d - 1][0];
  /* R-34: days 1 to 5 are not scored, so their text has no hand-in and no bonus */
  const scoring = isScoredDay(d) ? `\nKą reikia pateikti: ${x.r}\nPremija (+${bonusPoints(d)} taškai): ${x.b}\n` : "\n";
  return `Labas! Mano vardas: ${name}. Šiandien ${d} diena, budi ${ELVES[elf].w} ${ename(elf)}. Tema: „${x.t}“.
Užduotis: ${x.k}${scoring}
Pirmoji mano žinutė: ${x.p}`;
};
