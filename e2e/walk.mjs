// Role walkthrough of the Next.js app: screenshots plus asserts per role.
import p from "puppeteer-core";
import fs from "fs";
import os from "os";
const SP = process.env.OUT_DIR || os.tmpdir(),
  BASE = "http://localhost:3100",
  API = process.env.API_URL,
  PK = process.env.PK,
  C = JSON.parse(fs.readFileSync(process.env.COOKIES));
if (!API || !PK) throw new Error("API_URL and PK are required");
const fails = [];
let passed = 0;
const ok = (c, m) => {
  if (c) passed++;
  else {
    fails.push(m);
    console.log("ASSERT FAILED:", m);
  }
};

/* the access token inside the Supabase session cookie (possibly split into .0, .1 chunks) */
const tokenOf = (email) => {
  const raw = C[email]
    .filter((c) => /^sb-.*-auth-token(\.\d+)?$/.test(c.name))
    .sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }))
    .map((c) => c.value)
    .join("");
  const json = raw.startsWith("base64-") ? Buffer.from(raw.slice(7), "base64url").toString() : raw;
  return JSON.parse(json).access_token;
};
const rest = (email, path) =>
  fetch(`${API}/rest/v1/${path}`, { headers: { apikey: PK, Authorization: `Bearer ${tokenOf(email)}` } });

(async () => {
  const b = await p.launch({
    executablePath: process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    headless: "new",
  });
  const as = async (who) => {
    const ctx = await b.createBrowserContext();
    const pg = await ctx.newPage();
    await pg.setViewport({ width: 1440, height: 900 });
    const errs = [];
    pg.on("pageerror", (e) => errs.push(e.message));
    pg.on("console", (m) => {
      if (m.type() === "error") errs.push(m.text());
    });
    if (who) await ctx.setCookie(...C[who].map((c) => ({ ...c, domain: "localhost" })));
    return { pg, errs, ctx };
  };
  const text = (pg) => pg.evaluate(() => document.body.innerText);
  const shot = (pg, n) => pg.screenshot({ path: `${SP}/shot-${n}.png` });
  const go = (pg, path) => pg.goto(BASE + path, { waitUntil: "networkidle0" });
  const waitText = (pg, s, timeout = 10000) =>
    pg.waitForFunction((s) => document.body.innerText.includes(s), { timeout }, s);
  /* clicks the first button (inside scope, if given) whose label starts with the text */
  const click = (pg, label, scope = "body") =>
    pg.evaluate(
      (l, sc) => {
        const el = [...document.querySelector(sc).querySelectorAll("button")].find((x) =>
          x.textContent.trim().startsWith(l),
        );
        if (!el) throw new Error("no button " + l);
        el.click();
      },
      label,
      scope,
    );
  const hasButton = (pg, part) =>
    pg.evaluate((s) => [...document.querySelectorAll("button")].some((x) => x.textContent.includes(s)), part);
  /* React controlled selects need the native value setter plus a change event */
  const setScores = (pg, sel, values) =>
    pg.$$eval(
      sel,
      (ss, vs) => {
        const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set;
        ss.forEach((s, i) => {
          set.call(s, String(vs[i]));
          s.dispatchEvent(new Event("change", { bubbles: true }));
        });
      },
      values,
    );
  const handIn = async (pg, what) => {
    await pg.type("form.own textarea", what);
    await click(pg, "Pateikti vertinimui", "form.own");
    await waitText(pg, "Puiku, tavo darbas pateiktas");
  };
  const ownHandedIn = (pg) => pg.$eval(".box.own p.ok:not(.handin-done)", (e) => e.textContent);

  // anonymous: the welcome page at / is the sign-in page
  {
    const { pg } = await as(null);
    await go(pg, "/");
    const t = await text(pg);
    ok(t.includes("Sveiki atvykę") && t.includes("Prisijungti su Google"), "anon sees welcome page");
    ok(!t.includes("Admin"), "welcome has no Admin");
    await shot(pg, "anon");
    await go(pg, "/admin");
    ok(new URL(pg.url()).pathname === "/", "anon cannot open admin");
    await go(pg, "/prisijungti");
    ok(new URL(pg.url()).pathname === "/", "anon sign-in goes to welcome");
  }
  // stranger
  {
    const { pg } = await as("svetimas@x.lt");
    await go(pg, "/");
    ok(pg.url().includes("nepriskirta"), "stranger sees not-added page");
    await shot(pg, "stranger");
  }
  // a participant reads member names over REST, but never anyone's email
  {
    const names = await rest("p@x.lt", "members?select=name");
    ok(names.ok, `kid REST: member names readable (HTTP ${names.status})`);
    const emails = await rest("p@x.lt", "members?select=email");
    const body = await emails.text();
    ok(!emails.ok && !body.includes("@x.lt"), `kid REST: members email refused (HTTP ${emails.status})`);
  }
  // kid
  {
    const { pg, errs } = await as("p@x.lt");
    await go(pg, "/");
    const t = await text(pg);
    ok(!t.includes("Admin"), "kid has no Admin link");
    ok(t.includes("Kajus") && t.includes("Austėja"), "kid sees family");
    ok(t.includes("Grįžo 0 iš 24 skiaučių"), "no scored day: no letter piece");
    await shot(pg, "kid-home");
    await go(pg, "/admin");
    ok(!pg.url().includes("/admin"), "kid bounced from admin");
    await go(pg, "/diena/abc");
    ok((await text(pg)).includes("Tokio puslapio nėra"), "Lithuanian 404 on /diena/abc");
    await shot(pg, "kid-404");
    await go(pg, "/diena/1");
    await shot(pg, "kid-day1");
    ok((await text(pg)).includes("Kopijuoti užduotį ir atidaryti Gemini"), "kid sees Gemini button");
    ok(
      (await pg.$eval("form.own textarea", (t) => t.closest("label").textContent)).startsWith(
        "Ką sukūrei? Trumpai aprašyk",
      ),
      "first textarea is the description",
    );
    await handIn(pg, "Kajus klausimai");
    await shot(pg, "kid-submitted");
    console.log("kid errors", errs);
  }
  // Austėja cannot see Kajus work before scoring
  {
    const { pg, errs } = await as("g@x.lt");
    await go(pg, "/diena/1");
    const t = await text(pg);
    ok(t.includes("Darbas paslėptas iki vertinimo") && !t.includes("Kajus klausimai"), "other kid work hidden");
    await shot(pg, "goda-day1");
    console.log("goda errors", errs);
  }
  // admin scores day 1: empty scores are refused, then a second step names who has not handed in
  {
    const { pg, errs } = await as("tata@x.lt");
    await go(pg, "/");
    ok((await text(pg)).includes("Admin"), "admin sees Admin link");
    await go(pg, "/admin");
    await shot(pg, "admin");
    ok((await text(pg)).includes("Kajus klausimai"), "admin sees work");
    // the secret letter (#14): written once, torn into 24 pieces
    await pg.type(
      "textarea[maxlength='480']",
      "Mielas Kalėdų Seneli, šiais metais mes visi kartu mokėmės kurti su dirbtiniu intelektu. " +
        "Didžioji šeimos dovana paslėpta ten, kur žiemą miega dviračiai. Ieškokite po mėlynu apklotu, bet tik po Kūčių.",
    );
    await click(pg, "Išsaugoti laišką");
    await waitText(pg, "Laiškas išsaugotas");
    const empty = await pg.$$eval("#d1 select", (ss) => ss.map((s) => s.value));
    ok(empty.length === 4 && empty.every((v) => v === ""), `scores start empty (${JSON.stringify(empty)})`);
    await click(pg, "Paskelbti dienos rezultatą", "#d1");
    await waitText(pg, "Trūksta balų: Kajus");
    ok(!(await hasButton(pg, "Taip, paskelbti")), "publish with a missing score is refused");
    await setScores(pg, "#d1 select", [4, 4, 4, 4]);
    await click(pg, "Paskelbti dienos rezultatą", "#d1");
    await waitText(pg, "Taip, paskelbti");
    const conf = await pg.$eval("#d1 .confirm", (e) => e.textContent);
    ok(
      conf.includes("Dar nepateikė: Austėja") && conf.includes("nebebus galima"),
      "publish confirm names who has not handed in",
    );
    await shot(pg, "admin-publish-confirm");
    await click(pg, "Taip, paskelbti", "#d1");
    await waitText(pg, "Viskas įvertinta");
    ok((await text(pg)).includes("Dienos laimėjo: Kajus"), "admin sees day 1 winner after publish");
    console.log("admin errors", errs);
  }
  // kid spins
  {
    const { pg, errs } = await as("p@x.lt");
    await go(pg, "/diena/1");
    ok((await text(pg)).includes("Dienos laimėjo: Kajus"), "kid sees win");
    await click(pg, "Kajus: sukti");
    await pg.waitForFunction(() => /gavo skanėstą: (Šokoladas|Mandarinai)/.test(document.body.innerText), {
      timeout: 15000,
    });
    await shot(pg, "kid-won");
    console.log("kid2 errors", errs);
  }
  // Austėja sees work after scoring
  {
    const { pg } = await as("g@x.lt");
    await go(pg, "/diena/1");
    const t = await text(pg);
    ok(t.includes("Kajus klausimai"), "work visible after scoring");
    ok(t.includes("Šios dienos nepateikei") && !(await pg.$("form.own")), "published day takes no late hand-in");
    await go(pg, "/");
    const words = await pg.evaluate(
      () => [...document.querySelectorAll(".lwords span")].filter((s) => s.textContent.trim()).length,
    );
    ok(words === 1, `one scored day: one letter piece with text (got ${words})`);
    await shot(pg, "goda-letter");
  }
  // day 2: Kajus hands in and edits (R-16), Austėja hands in
  {
    const { pg, errs } = await as("p@x.lt");
    await go(pg, "/diena/2");
    await handIn(pg, "Kajus eilėraštis");
    await go(pg, "/diena/2");
    const first = await ownHandedIn(pg);
    await click(pg, "Taisyti");
    await pg.waitForSelector("form.own textarea");
    /* type after the text already there, not before it */
    await pg.$eval("form.own textarea", (t) => {
      t.focus();
      t.setSelectionRange(t.value.length, t.value.length);
    });
    await pg.keyboard.type(" Pataisyta.");
    await click(pg, "Išsaugoti pataisymą", "form.own");
    await waitText(pg, "pataisyta");
    await go(pg, "/diena/2");
    const after = await ownHandedIn(pg);
    ok(/ · pataisyta /.test(after), `edit shows pataisyta (${after})`);
    ok(
      after.startsWith(first.split(" · ")[0] + " · pataisyta"),
      `edit keeps first hand-in time (${first} -> ${after})`,
    );
    ok((await text(pg)).includes("Kajus eilėraštis Pataisyta."), "edit saved");
    await shot(pg, "kid-day2-edited");
    console.log("kid3 errors", errs);
  }
  {
    const { pg } = await as("g@x.lt");
    await go(pg, "/diena/2");
    await handIn(pg, "Austėjos eilėraštis");
  }
  // admin publishes day 2 (Austėja wins) and is asked first before spinning for her
  {
    const { pg, errs } = await as("tata@x.lt");
    await go(pg, "/admin");
    await setScores(pg, "#d2 select", [3, 3, 3, 3, 5, 5, 5, 5]);
    await click(pg, "Paskelbti dienos rezultatą", "#d2");
    await waitText(pg, "Taip, paskelbti");
    ok((await pg.$eval("#d2 .confirm", (e) => e.textContent)).includes("Visi pateikė."), "confirm: all handed in");
    await click(pg, "Taip, paskelbti", "#d2");
    await waitText(pg, "Dienos laimėjo: Austėja");
    await go(pg, "/diena/2");
    ok(await hasButton(pg, "Sukti ratą už dalyvį: Austėja"), "admin sees spin-for-other button");
    await click(pg, "Sukti ratą už dalyvį");
    await waitText(pg, "tai sunaudos šio dalyvio sukimą");
    ok(await hasButton(pg, "Vis tiek sukti"), "admin spin for someone else asks a second step");
    await shot(pg, "admin-spin-confirm");
    await click(pg, "Atšaukti", ".confirm");
    await go(pg, "/diena/2");
    ok(!(await text(pg)).includes("gavo skanėstą"), "cancelled admin spin gave no treat");
    console.log("admin2 errors", errs);
  }
  {
    const { pg } = await as("g@x.lt");
    await go(pg, "/diena/2");
    await click(pg, "Austėja: sukti");
    await waitText(pg, "Austėja gavo skanėstą", 15000);
  }
  // R-14: a re-score after the spin closes the wheel; the treat given stays
  {
    const { pg, errs } = await as("tata@x.lt");
    await go(pg, "/admin?d=2#d2");
    await setScores(pg, "#d2 select", [5, 5, 5, 5, 1, 1, 1, 1]);
    await click(pg, "Išsaugoti naują vertinimą", "#d2");
    await waitText(pg, "ratas šiai dienai uždarytas");
    ok((await text(pg)).includes("Dienos laimėjo: Kajus."), "admin sees the re-scored winner");
    await shot(pg, "admin-rescore-closed");
    console.log("admin3 errors", errs);
  }
  {
    const { pg } = await as("p@x.lt");
    await go(pg, "/diena/2");
    const t = await text(pg);
    ok(t.includes("Dienos laimėjo: Kajus"), "re-score moved the win to Kajus");
    ok(
      t.includes("Kajus: po naujo vertinimo šią dieną ratas nebesukamas") && !(await hasButton(pg, "sukti")),
      "re-score after a spin: no spin button, Lithuanian note",
    );
    ok(t.includes("Austėja gavo skanėstą"), "re-score keeps the treat already given");
    await shot(pg, "kid-day2-closed");
  }
  // renaming a won treat keeps its "Liko"; then a locked day says when it opens
  {
    const { pg, errs } = await as("tata@x.lt");
    await go(pg, "/admin");
    const liko = () => pg.$$eval(".tr-row", (rs) => rs.map((r) => r.querySelector("span").textContent));
    const before = await liko();
    ok(before.join() !== "2,3", `two treats already won (Liko ${before.join()})`);
    await pg.$$eval(".tr-row input[aria-label='Skanėstas']", (is) => {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
      is.forEach((i) => {
        set.call(i, i.value + " X");
        i.dispatchEvent(new Event("input", { bubbles: true }));
      });
    });
    await click(pg, "Išsaugoti sąrašą");
    await pg.waitForFunction(
      () => [...document.querySelectorAll(".jmsg")].some((x) => x.textContent === "Išsaugota."),
      {
        timeout: 10000,
      },
    );
    await go(pg, "/admin");
    const after = await liko();
    ok(before.join() === after.join(), `renaming won treats keeps Liko (${before.join()} -> ${after.join()})`);
    // the seed sets next year's season, so with unlock_all off every day is still locked
    await pg.evaluate(() =>
      [...document.querySelectorAll("label.chk")]
        .find((l) => l.textContent.includes("Atrakinti visas 24 dienas"))
        .querySelector("input")
        .click(),
    );
    await click(pg, "Išsaugoti nustatymus");
    await pg.waitForFunction(
      () => [...document.querySelectorAll(".jmsg")].some((x) => x.textContent === "Išsaugota."),
      {
        timeout: 10000,
      },
    );
    console.log("admin4 errors", errs);
  }
  {
    const { pg } = await as("p@x.lt");
    await go(pg, "/diena/5");
    const t = await text(pg);
    ok(t.includes("Ši diena atsidarys gruodžio 5 d.") && !(await pg.$("form.own")), "future day says when it opens");
    await shot(pg, "kid-day5-locked");
  }
  console.log("PASSED", passed, "FAILS", fails.length);
  await b.close();
  process.exit(fails.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
