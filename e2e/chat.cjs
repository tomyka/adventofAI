// Real elf conversation through the AI Gateway: plain answer, then a page in the preview, reload keeps history, hand-in.
const p = require('puppeteer-core'); const fs = require('fs');
const SP = process.env.OUT_DIR || require('os').tmpdir(), C = JSON.parse(fs.readFileSync(process.env.COOKIES));
const fails = []; const ok = (c, m) => { if (!c) { fails.push(m); console.log('ASSERT FAILED:', m); } };
(async () => {
  const b = await p.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' });
  const ctx = await b.createBrowserContext(); const pg = await ctx.newPage(); await pg.setViewport({ width: 1440, height: 900 });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await ctx.setCookie(...C['p@x.lt']); await pg.goto('http://localhost:3100/diena/5', { waitUntil: 'networkidle0' });
  const send = async (t) => {
    await pg.type('.composer textarea', t); await pg.keyboard.press('Enter');
    await pg.waitForFunction(() => document.querySelector('.composer textarea').disabled, { timeout: 10000 });
    await pg.waitForFunction(() => !document.querySelector('.composer textarea').disabled, { timeout: 240000 });
  };
  await send('Labas! Ką šiandien kursim?');
  console.log('ELF 1:', await pg.evaluate(() => [...document.querySelectorAll('.msg.bot')].pop().innerText));
  console.log('NOTE:', await pg.evaluate(() => document.querySelector('.composer .jmsg').innerText));
  await send('Sukurk tinklalapį apie dinozaurus: žalias fonas, dideli užrašai ir mygtukas, kurį paspaudus parodomas įdomus faktas.');
  console.log('ELF 2:', await pg.evaluate(() => [...document.querySelectorAll('.msg.bot')].pop().innerText));
  ok(await pg.$('iframe.pvf'), 'preview shows the page');
  await pg.screenshot({ path: SP + '/shot-chat.png' });
  await pg.reload({ waitUntil: 'networkidle0' });
  ok((await pg.$$('.msg')).length >= 4, 'history kept after reload');
  await pg.evaluate(() => [...document.querySelectorAll('button')].find(x => x.textContent === 'Pateikti šį darbą').click());
  await pg.waitForFunction(() => document.body.innerText.includes('Peržiūrėti darbą'), { timeout: 15000 });
  await pg.screenshot({ path: SP + '/shot-chat-submitted.png' });
  console.log('errors', errs, 'FAILS', fails.length); await b.close(); process.exit(fails.length || errs.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
