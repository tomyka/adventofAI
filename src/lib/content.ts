// Calendar content ported verbatim from the original single-file page (legacy/index.html).
export type CatKey = "pok" | "kur" | "kod" | "zai" | "sau" | "kom";
export type Task = { t: string; c: CatKey; m: number; k: string; r: string; b: string; p: string; team?: number; dbl?: number };
export type Elf = { n: string; c: string; h: string; t: string };

export const CATS: Record<CatKey, [string, string]> = {pok:['Pokalbiai','#4fa3e0'],kur:['Kūryba','#e0609a'],kod:['Kodas','#e2a72a'],zai:['Žaidimai','#53b96a'],sau:['Saugumas','#9b7be0'],kom:['Komanda','#f07a3a']};
/* one day = what to do (k), the concrete result to submit (r), bonus (b), first message to the elf (p) */
export const D: Task[] = [
{t:"Susipažink su AI elfu",c:"pok",m:20,k:"Pasikalbėk su AI elfu: užduok jam 5 klausimus apie Kalėdas.",r:"Tavo 5 klausimai ir smagiausias elfo atsakymas.",b:"Elfas parašo juokingą eilėraštį apie tavo mėgstamiausią maistą.",p:"Atsakinėk trumpai ir juokingai. Kodėl šiaurės elniai nebijo šalčio?"},
{t:"Burtažodžių mokykla",c:"pok",m:25,k:"Paprašyk eilėraščio apie sniegą du kartus: pirmą kartą trumpai, antrą kartą labai tiksliai (kam, kiek eilučių, kokios nuotaikos).",r:"Abu eilėraščiai ir kuris geresnis.",b:"Eilėraštyje yra tavo paties sugalvotas naujas žodis.",p:"Parašyk 8 eilučių juokingą eilėraštį vaikams apie snaigę, kuri nori tapti sniego seniu. Eilutės turi rimuotis."},
{t:"Pasirink savo nuotykį",c:"kur",m:30,k:"Elfas seka pasaką apie pamestą Kalėdų Senelio maišą, o tu renkiesi, kas bus toliau. Rinkis bent 5 kartus.",r:"Pasakos pabaiga ir 3 sakiniai, kas nutiko.",b:"Bent kartą sugalvok savo pasirinkimą, kurio elfas nesiūlė.",p:"Sek man pasaką apie mane ir pamestą Kalėdų Senelio maišą. Kiekvienos dalies gale duok man 3 pasirinkimus ir lauk mano atsakymo."},
{t:"Faktų detektyvas",c:"sau",m:25,k:"Užduok elfui 5 klausimus apie Lietuvą ir patikrink atsakymus internete arba paklausk tėvų.",r:"Kiek elfo atsakymų buvo teisingi iš 5.",b:"Radai elfo klaidą: parodyk, kur jis suklydo.",p:"Kokia yra aukščiausia Lietuvos kalva ir koks jos aukštis?"},
{t:"Mano pirmas tinklalapis",c:"kod",m:45,k:"Su elfu sukurk tinklalapį apie tai, ką labiausiai mėgsti.",r:"Tinklalapis su mygtuku, kurį paspaudus parodomas įdomus faktas.",b:"Mygtukas, kuris įjungia tamsų foną.",p:"Sukurk tinklalapį vaikams apie dinozaurus. Žalias fonas, dideli užrašai ir mygtukas, kurį paspaudus parodomas atsitiktinis faktas apie dinozaurą."},
{t:"Gyvas atvirukas",c:"kod",m:40,k:"Sukurk judantį kalėdinį atviruką seneliams.",r:"Atvirukas, kuriame krenta snaigės, o paspaudus eglutę užsidega lemputės ir pasirodo tavo palinkėjimas.",b:"Atvirukas rodo, kiek dienų liko iki Kūčių.",p:"Sukurk kalėdinį atviruką: tamsiai mėlynas dangus, krentančios snaigės, žalia eglutė. Paspaudus eglutę, užsidega spalvotos lemputės ir pasirodo užrašas „Linksmų Kalėdų, seneliai!“"},
{t:"Šeimos viktorina",c:"kod",m:40,k:"Sukurk viktoriną apie Kalėdas ar savo mėgstamą temą.",r:"Viktorina su 10 klausimų, iš kurių bent 5 sugalvojai pats. Gale rodomi taškai.",b:"Kiekvienam klausimui yra laikmatis.",p:"Sukurk viktoriną su 10 klausimų apie Kalėdas. Po kiekvieno atsakymo parodyk, ar teisinga, o gale parodyk taškus ir juokingą įvertinimą."},
{t:"Neegzistuojantis žvėris",c:"kur",m:30,k:"Sugalvok naują Kalėdų žvėrį ir paprašyk elfo jį nupiešti (pažymėk „Piešti paveikslėlį“).",r:"Žvėries paveikslėlis, jo vardas ir supergalia.",b:"Tas pats žvėris nupieštas dviem skirtingais stiliais.",p:"Nupiešk mielą žvėrelį, kuris yra pusiau pingvinas, pusiau drakonas, su raudonu šaliku, snieguotame miške. Animacinio filmo stilius."},
{t:"Pagauk snaigę",c:"zai",m:40,k:"Sukurk žaidimą: iš dangaus krenta snaigės, o tu jas gaudai krepšeliu.",r:"Žaidimas, kuriame krepšelį valdai rodyklėmis, skaičiuojami taškai ir žaidimas baigiasi.",b:"3 gyvybės ir anglies gabaliukai, kurių negalima gaudyti.",p:"Sukurk žaidimą: iš viršaus krenta snaigės, apačioje krepšelis, valdomas rodyklėmis. Už kiekvieną pagautą snaigę +1 taškas. Po 60 sekundžių žaidimas baigiasi ir parodo taškus."},
{t:"Kodo detektyvas",c:"kod",m:30,k:"Paprašyk elfo snaigių žaidimo ir parodyti, kur jame keičiasi spalva ir greitis. Tada mygtuku „Kodas“ pakeisk tai pats, be elfo.",r:"Žaidimas su 3 tavo paties pakeitimais (pvz., spalva, greitis, užrašas).",b:"Papasakok tėvams, ką daro viena kodo eilutė.",p:"Sukurk paprastą snaigių gaudymo žaidimą. Tada parodyk man 3 vietas kode, kur galiu pats pakeisti spalvą, greitį ir užrašą."},
{t:"Dovanų ruletė",c:"kod",m:35,k:"Sukurk ruletę, kuri išrenka, kokią dovaną pagaminti pačiam.",r:"Ruletė su bent 6 tavo dovanų idėjomis ir mygtuku „Suk!“.",b:"Iki Kūčių tikrai pagamink iškritusią dovaną.",p:"Sukurk spalvingą ruletę su mano dovanų idėjomis. Paspaudus mygtuką „Suk!“, ratas sukasi ir sustoja ties viena idėja."},
{t:"Kalėdinis pianinas",c:"kod",m:45,k:"Sukurk pianiną, kuriuo galima groti kompiuterio klavišais.",r:"Pianinas ir tavo sugrota „Eglutė“ arba „Jingle Bells“ tėvams.",b:"Būgno ar kito instrumento garsas.",p:"Sukurk pianiną, kuriuo galima groti pele ir klavišais A, S, D, F, G, H, J. Kiekvienas klavišas skamba kita nata ir paspaudus užsidega."},
{t:"Stalo žaidimas",c:"kur",m:60,k:"Su elfu sugalvok kalėdinį stalo žaidimą su kauliuku ir pasidaryk jį ant popieriaus.",r:"Nupiešta lenta, figūrėlės ir 5 taisyklės. Vakare šeima sužaidžia.",b:"Elfas suranda spragą taisyklėse, o tu ją pataisai.",p:"Padėk sugalvoti kalėdinį stalo žaidimą 2-4 žaidėjams su kauliuku. Tema: elfai skuba pristatyti dovanas. Pasiūlyk 3 idėjas, aš išsirinksiu vieną."},
{t:"AI mokytojas",c:"pok",m:25,k:"Paprašyk elfo išmokyti tave ko nors naujo mažais žingsniais.",r:"3 minučių pamoka tėvams apie tai, ką išmokai.",b:"Elfo 5 klausimų testas, atsakytas be klaidų.",p:"Būk mano mokytojas. Išmokyk mane, kaip veikia ugnikalniai. Aiškink mažais žingsniais ir po kiekvieno užduok man klausimą."},
{t:"Komiksas",c:"kur",m:40,k:"Sukurk komiksą apie savo žvėrį iš 8 dienos: elfas piešia, tu sugalvoji istoriją.",r:"4 paveikslėliai su tavo užrašais, kurie pasakoja istoriją.",b:"Žvėris visuose paveikslėliuose atrodo taip pat.",p:"Nupiešk komikso kadrą: pingvinas-drakonas su raudonu šaliku bando iškepti meduolius, bet netyčia juos sudegina savo ugnimi. Spalvotas komikso stilius, be teksto."},
{t:"Kūčių stalas",c:"zai",m:40,k:"Paklausk elfo apie Kūčių patiekalus, patikrink su močiute ar tėvais ir sukurk žaidimą.",r:"Žaidimas, kuriame reikia sudėti tinkamus patiekalus ant Kūčių stalo.",b:"Radai patiekalą, dėl kurio elfas ir močiutė nesutaria.",p:"Sukurk žaidimą: reikia tempti patiekalus ant Kūčių stalo. Tinkami Kūčių patiekalai lieka, o netinkami, pavyzdžiui, kepsnys, atšoka atgal."},
{t:"Klaidų medžioklė",c:"kod",m:35,k:"Tėvai slapta sugadina tavo žaidimą (mygtukas „Kodas“). Surask ir pataisyk klaidą su elfo pagalba.",r:"Pataisytas žaidimas ir vienas sakinys: kas buvo sugadinta.",b:"Klaidą radai pats, be elfo.",p:"Mano žaidime snaigės nebekrenta. Ko tikėjausi: kad kristų. Kas vyksta: jos stovi vietoje. Padėk surasti klaidą."},
{t:"Kūčių burtai",c:"kod",m:35,k:"Sukurk šiaudo traukimo burtus: paspaudi staltiesę ir ištrauki šiaudą su spėjimu.",r:"Programėlė su bent 10 tavo sugalvotų juokingų spėjimų.",b:"20 spėjimų ir dar vieni burtai.",p:"Sukurk programėlę su balta staltiese ir šiaudais. Paspaudus vienas šiaudas ištraukiamas su animacija. Ilgas šiaudas reiškia „Ilgas ir laimingas gyvenimas!“, trumpas - juokingą spėjimą."},
{t:"Didysis žaidimas",c:"zai",m:60,k:"Sukurk žaidimą, kuriame elfas šokinėja per platformas ir renka dovanas.",r:"Žaidimas su 3 lygiais ir pradžios ekranu.",b:"Rekordų lentelė.",p:"Sukurk platformų žaidimą: elfas šokinėja per platformas ir renka dovanas. Rodyklės judėti, tarpas šokti. 3 lygiai, kiekvienas sunkesnis. Pradžios ekranas su mygtuku „Pradėti“."},
{t:"Komandos diena",c:"kom",m:60,team:1,k:"Visi kartu sukurkite vieną žaidimą: du elfai varžosi, kuris per 60 sekundžių surinks daugiau dovanų.",r:"Žaidimas dviem žaidėjams prie vienos klaviatūros. Kiekvienas pateikia, ką padarė pats.",b:"Jūsų studijos pavadinimas ir logotipas.",p:"Kuriame žaidimą kartu. Du elfai varžosi, kuris per 60 sekundžių surinks daugiau dovanų. Vienas valdomas klavišais W, A, S, D, kitas rodyklėmis."},
{t:"AI mūšis",c:"kod",m:50,k:"Tą pačią užduotį duok dviem AI: elfui čia ir Kimi (kimi.com). Kiekvienas sukuria 5 skirtingus tinklalapio dizainus.",r:"Gražiausias iš 10 dizainų ir vienas sakinys: kuris AI laimėjo ir kodėl.",b:"Lentelė: kuris gražesnis, kuris veikia, kuris geriau supranta lietuviškai.",p:"Sukurk tinklalapį apie šiaurės elnius vaikams, 5 visiškai skirtingais dizainais: paprastas, senų kompiuterinių žaidimų, pasakų knygos, kosmoso, lietuviškų raštų. Viršuje mygtukai dizainams perjungti."},
{t:"Didžiojo projekto planas",c:"kom",m:40,k:"Išsirink, ką kursi paskutinėmis dienomis, ir su elfu sudaryk planą.",r:"Popieriuje nupieštas vaizdas ir 5 žingsnių planas. Pirmi 2 žingsniai jau padaryti.",b:"Elfas įvertina planą, o tu jį pagerini.",p:"Noriu sukurti žaidimą, kuriame katinas gaudo pelę sniege. Padėk man suskaidyti darbą į 5 mažus žingsnius nuo lengviausio iki sunkiausio."},
{t:"Gamyba ir šlifavimas",c:"kod",m:60,k:"Užbaik savo projektą ir duok jį išbandyti 2 žmonėms.",r:"Baigtas projektas ir 2 dalykai, kuriuos pataisei po bandymo.",b:"Skiltis „Apie“, kur parašyta, kuo padėjo elfas.",p:"Štai mano žaidimas. Būk griežtas, bet draugiškas bandytojas: kas gali būti neaišku naujam žaidėjui? Pasiūlyk 3 patobulinimus."},
{t:"Kūčių premjera",c:"kom",m:30,dbl:1,k:"Prieš Kūčių vakarienę parodyk savo projektą šeimai. Šios dienos taškai dvigubi!",r:"3 minučių pristatymas: ką sukūrei, kas buvo sunkiausia, ko išmokai.",b:"Atsakai į 3 šeimos klausimus.",p:"Padėk man pasiruošti 3 minučių pristatymą apie mano projektą. Užduok man 5 klausimus, kuriuos gali užduoti šeima."}
];
export const ELVES: Elf[] = [{n:'stė',c:'#2f8f4e',h:'#c8233c',t:'Vyriausioji. Mėgsta kodą ir tvarką.'},{n:'das',c:'#2c6fb7',h:'#e2a72a',t:'Pokalbių meistras. Žino daug, bet kartais pagražina.'},{n:'varas',c:'#c8233c',h:'#2f8f4e',t:'Piešėjas. Viską mato spalvomis.'},{n:'rida',c:'#7b4bc4',h:'#e0609a',t:'Žaidimų ir muzikos kūrėja.'}];
export const ename = (i: number) => 'AI'+ELVES[i].n;
/* per day: which elf speaks [index into ELVES] and what it says */
export const ST: [number, string][] = [[0,'Pirmas šiaudelis paslėptas pokalbyje. Susipažink su mumis! Mes atsakysim į bet ką, tik ne visada teisingai.'],
[1,'Pilkasis Nuobodis supainiojo mano burtažodžius, jie tapo miglotai neaiškūs. Išmokyk mane tikslių burtažodžių!'],
[3,'Nuobodis pavogė mano pasakų knygą. Parašyk su manimi naują pasaką, ir šiaudelis tavo.'],
[2,'Nuobodis paskleidė melagingų faktų rūką. Net aš kartais juo patikiu. Padėk atskirti tiesą!'],
[0,'Dirbtuvių vartams reikia tinklalapio. Tu esi dizaineris, o aš statybininkė.'],
[1,'Nuobodis sustabdė Kalėdų paštą, ir seneliai negavo nė vieno laiško. Siųskime gyvą atviruką!'],
[3,'Nuobodis tvirtina, kad niekas nieko nežino apie Kalėdas. Įrodykime priešingai viktorina!'],
[2,'Dirbtuvėms reikia sargo-žvėrelio, kuris atbaidytų Nuobodį. Sugalvok jį, o aš nupiešiu.'],
[3,'Iš dangaus krenta stebuklingos snaigės, bet Nuobodis jas tirpdo. Pagauk kuo daugiau!'],
[0,'Šiandien atidarysime mano galvą: pažiūrėk, kaip kodas atrodo iš vidaus. Nebijok, neskauda!'],
[1,'Nuobodis sumaišė visus dovanų sąrašus. Sukurk ruletę, kuri padės išsirinkti.'],
[3,'Svajonių staklės sukasi tik skambant muzikai. Sukurk instrumentą ir pagrok!'],
[2,'Šiandien ekranai ilsisi. Nuobodis labiausiai bijo šeimos juoko prie stalo žaidimo.'],
[1,'Aš moku mokyti! Išmok iš manęs ką nors naujo ir perduok kitiems.'],
[2,'Tavo sargas-žvėrelis tapo didvyriu. Dirbtuvės nori komikso apie jo žygdarbius!'],
[0,'Kūčių stalas be dvylikos patiekalų - kaip staklės be šiaudelių. Surink jį!'],
[3,'Nuobodis įvėlė klaidą į mūsų žaidimus! Sumedžiok ją.'],
[1,'Senoviniai Kūčių burtai saugo dirbtuves. Sukurk skaitmeninius burtus.'],
[3,'Nuobodžio tvirtovė turi tris lygius. Sukurk žaidimą ir prasibrauk!'],
[2,'Vieni mes silpni, kartu nenugalimi. Šiandien kuriame visi kartu.'],
[0,'Atvyko svečias iš toli: elfas Kimi. Jis sako, kad yra stipresnis už mus. Patikrink!'],
[1,'Liko trys šiaudeliai. Didžiajam kūriniui reikia didelio plano.'],
[3,'Staklės jau beveik sukasi! Nušlifuok savo kūrinį, kad blizgėtų.'],
[2,'Paskutinis šiaudelis - tavo premjera. Šiandien Svajonių staklės vėl audžia!']];
export const CR = ['Idėja','Padaryta, ką reikėjo pateikti','Kaip kalbėjosi su elfu','Pastangos ir pristatymas'];
export const TREATS0: { n: string; q: number }[] = [
{n:'Varškės sūrelis „Magija“',q:3},{n:'Kinder Surprise kiaušinis',q:3},{n:'Šokoladinis Kalėdų Senelis',q:2},{n:'Ledinukų lazdelė',q:4},
{n:'Guminukų pakelis',q:3},{n:'Rūtos saldainių saujelė',q:2},{n:'Karšto šokolado puodelis su zefyrais',q:2},{n:'Lipdukų lapas',q:2},
{n:'Linksmos kalėdinės kojinės',q:2},{n:'LEGO minifigūrėlė',q:2},{n:'Kolekcinių kortelių pakelis',q:1},{n:'Spalvotų žymeklių rinkinys',q:1},
{n:'Antistresinis žaisliukas',q:1},{n:'Kuponas: 30 min. vėliau miegoti',q:2},{n:'Kuponas: tu renkiesi vakarienę',q:1},{n:'Kuponas: diena be buities darbų',q:2},
{n:'Kuponas: 30 min. papildomų žaidimų',q:2},{n:'Kuponas: pusryčiai į lovą',q:2},{n:'Kuponas: 10 min. pečių masažas',q:2},{n:'Kuponas: kitas išplauna tavo indus',q:2},{n:'Kuponas: tu renkiesi muziką automobilyje savaitę',q:1}];
