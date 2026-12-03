// Role walkthrough of the Next.js app: screenshots plus asserts per role.
import p from "puppeteer-core";
import fs from "fs";
import os from "os";
const SP = process.env.OUT_DIR || os.tmpdir(),
  BASE = "http://localhost:3100",
  C = JSON.parse(fs.readFileSync(process.env.COOKIES));
const fails = [];
const ok = (c, m) => {
  if (!c) {
    fails.push(m);
    console.log("ASSERT FAILED:", m);
  }
};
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
  const go = async (pg, path) => {
    await pg.goto(BASE + path, { waitUntil: "networkidle0" });
  };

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
    await go(pg, "/diena/1");
    await shot(pg, "kid-day1");
    ok((await text(pg)).includes("Kopijuoti užduotį ir atidaryti Gemini"), "kid sees Gemini button");
    await pg.type("form.box textarea", "Kajus klausimai");
    await pg.click("form.box button[type=submit]");
    await pg.waitForFunction(() => document.body.innerText.includes("Pateikta"), { timeout: 10000 });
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
  // admin scores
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
    await pg.evaluate(() =>
      [...document.querySelectorAll("button")].find((b) => b.textContent === "Išsaugoti laišką").click(),
    );
    await pg.waitForFunction(() => document.body.innerText.includes("Laiškas išsaugotas"), { timeout: 10000 });
    await pg.evaluate(() =>
      [...document.querySelectorAll("button")].find((b) => b.textContent.includes("Paskelbti")).click(),
    );
    await pg.waitForFunction(() => document.body.innerText.includes("Viskas įvertinta"), { timeout: 10000 });
    console.log("admin errors", errs);
  }
  // kid spins
  {
    const { pg, errs } = await as("p@x.lt");
    await go(pg, "/diena/1");
    ok((await text(pg)).includes("Dienos nugalėtojas: Kajus"), "kid sees win");
    await pg.evaluate(() =>
      [...document.querySelectorAll("button")].find((b) => b.textContent.includes("sukti")).click(),
    );
    await pg.waitForFunction(() => /laimėjo: (Šokoladas|Mandarinai)/.test(document.body.innerText), { timeout: 15000 });
    await shot(pg, "kid-won");
    console.log("kid2 errors", errs);
  }
  // Austėja sees work after scoring
  {
    const { pg } = await as("g@x.lt");
    await go(pg, "/diena/1");
    ok((await text(pg)).includes("Kajus klausimai"), "work visible after scoring");
    await go(pg, "/");
    const words = await pg.evaluate(
      () => [...document.querySelectorAll(".lwords span")].filter((s) => s.textContent.trim()).length,
    );
    ok(words === 1, `one scored day: one letter piece with text (got ${words})`);
    await shot(pg, "goda-letter");
  }
  console.log("FAILS", fails.length);
  await b.close();
  process.exit(fails.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
