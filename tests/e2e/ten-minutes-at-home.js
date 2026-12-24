// Ten minutes at home, from the card on Home to the blessing: on six screens, in
// ten looks, with the reader's voice, and with no signal at all.
//
//   npm run build && node scripts/run-next.mjs start -p 4416
//   node tests/e2e/ten-minutes-at-home.js 4416 [folder for pictures]

const { browser: engine, launchOptions, pageErrors } = require('./_playwright');
const { signIn, readable } = require('./_looks');

const B = `http://localhost:${process.argv[2] || 4416}`;
const SHOTS = process.argv[3];
const LOOKS = ['classic', 'modern', 'beacon', 'study', 'focus', 'aero-eco', 'aero-dark', 'aero-technozen', 'aero-dorfic', 'aero-colors'];
const DEVICES = [['a phone', 390, 844], ['a phone on its side', 844, 390], ['a tablet', 820, 1180], ['a tablet on its side', 1180, 820], ['a small laptop', 1300, 615], ['a wide screen', 1920, 1080]];
let bad = 0;
const ok = (c, m) => { if (!c) bad += 1; console.log(`${c ? 'OK ' : 'BAD'} ${m}`); };

async function begin(browser, width, height, who) {
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript(() => {
    localStorage.setItem('beacon-install-snoozed-until', String(Date.now() + 864e6));
    window.lit = 0;
    const lock = { request: async () => { window.lit += 1; return { release: async () => { window.lit -= 1; } }; } };
    Object.defineProperty(navigator, 'wakeLock', { value: lock, configurable: true });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  const errors = pageErrors(page);
  await signIn(page, B, who);
  await page.goto(`${B}/church`, { waitUntil: 'networkidle' });
  return { context, page, errors };
}
const step = (page) => page.locator('[data-together]').getAttribute('data-together');
const next = async (page) => { await page.locator('[data-together]').getByRole('button', { name: /^(Next|Amen)$/ }).click(); await page.waitForTimeout(250); };

async function walk(browser, [name, width, height], who) {
  const { context, page, errors } = await begin(browser, width, height, who);
  const label = `${who.split(' ')[0]}, ${name}`;
  const shot = async (n) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/home-${width}-${n}.png` }); };
  const fits = async (part) => {
    ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1, `${label}: ${part} does not run off the side`);
    const small = await page.locator('[data-together] button, [data-together] a, [data-together] summary').evaluateAll((all) => all
      .filter((b) => b.getClientRects().length && b.getBoundingClientRect().height < 43.5).map((b) => b.textContent));
    ok(!small.length, `${label}: ${part}, everything is big enough for a thumb${small.length ? `: ${small}` : ''}`);
  };
  const looks = async (part, places) => {
    if (width !== 390 && width !== 1300) return;
    for (const look of LOOKS) {
      await page.evaluate((l) => { document.documentElement.dataset.uiTheme = l; }, look);
      await page.waitForTimeout(350);
      if (await page.locator('[role="dialog"][data-together]').count()) {
        const back = await page.locator('[role="dialog"][data-together]').evaluate((el) => getComputedStyle(el).backgroundColor);
        const see = /^rgba|\/ /.test(back) ? Number(back.match(/[\d.]+(?=\)$)/)[0]) : 1;
        if (see < 1) ok(false, `${label}, ${look}: ${part} can be seen through (${back})`);
      }
      for (const at of places) {
        const all = page.locator(at);
        for (let i = 0; i < Math.min(await all.count(), 4); i += 1) {
          try { await readable(all.nth(i), `${part}, ${at}`); } catch (cause) { ok(false, `${label}, ${look}: ${cause.message}`); }
        }
      }
      await shot(`${part}-${look}`);
    }
    await page.evaluate(() => { document.documentElement.dataset.uiTheme = 'modern'; });
    ok(true, `${label}: ${part} read in all ten looks`);
  };
  try {
    const card = page.locator('[data-home-together]');
    await card.scrollIntoViewIfNeeded(); await shot('card');
    await looks('card', ['[data-home-together] span.text-lg', '[data-home-together] span.text-base']);
    const before = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
    await card.click();
    await page.waitForURL('**/together');
    await page.locator('[data-together=""]').waitFor();
    await fits('the first page'); await shot('first');
    await looks('first', ['[data-together] h1', '[data-together] h1 + p', '[data-together] h2', '[data-together] h2 ~ p', '[data-together-others] summary']);
    await page.locator('[data-together-others] summary').click();
    ok(await page.locator('[data-together-open]').count() === 28, `${label}: any other day can be chosen`);
    await fits('the list'); await shot('list');
    await page.getByRole('button', { name: 'Begin' }).click();

    ok(await step(page) === 'Sing', `${label}: it begins with a song`);
    await page.locator('[data-together-hymn]').waitFor();
    ok(await page.evaluate(() => window.lit) === 1, `${label}: the screen is kept lit`);
    const forward = await page.locator('[data-together]').getByRole('button', { name: 'Next', exact: true }).boundingBox();
    ok(forward && forward.y + forward.height <= height, `${label}: Next is on the screen without scrolling`);
    ok(await page.evaluate(() => [...document.querySelectorAll('[data-talk-bubble], nav, header, [data-together-leave], [data-together] ol button')].every((el) => {
      const r = el.getBoundingClientRect(); if (!r.width) return true;
      return !!document.elementFromPoint(Math.min(innerWidth - 2, Math.max(1, r.x + r.width / 2)), Math.min(innerHeight - 2, Math.max(1, r.y + r.height / 2)))?.closest('[data-together]');
    })), `${label}: messages and files are covered while the phone is passed round, and nothing covers the way out or the steps`);
    await fits('Sing'); await shot('sing');
    await looks('sing', ['[data-together-hymn] p', '[data-together] ol button']);
    await page.locator('[data-together-tune]').click();
    ok(/Stop/.test(await page.locator('[data-together-tune]').innerText()), `${label}: the tune plays`);
    await page.locator('[data-together-tune]').click();
    await next(page);

    ok(await step(page) === 'Read' && await page.locator('[data-together-verse]').count() >= 2, `${label}: then the reading`);
    ok(await page.evaluate(() => document.activeElement?.tagName) === 'H1', `${label}: a screen reader is told where it is`);
    await page.locator('[data-together-listen]').click();
    await page.waitForFunction(() => /Pause/.test(document.querySelector('[data-together-listen]')?.textContent ?? ''));
    await page.locator('[data-together-verse]').nth(1).click();
    await page.waitForTimeout(500);
    ok(await page.locator('[data-together-verse]').nth(1).getAttribute('aria-current') === 'true', `${label}: a tap on a verse hears it from there, and it is lit`);
    await page.locator('[data-together-sheet]').evaluate((el) => el.scrollTo(0, 0)); await fits('Read'); await shot('read');
    await looks('read', ['[data-together-verse][aria-current]', '[data-together-verse]:not([aria-current])', '[data-together-passage] > p', '[data-together-listen]']);
    await next(page);
    ok(await page.locator('[data-together-sheet]').evaluate((el) => el.scrollTop) === 0, `${label}: the next step opens at its top`);

    ok(await step(page) === 'Talk' && await page.locator('[data-together-talk] h2').count() === 2, `${label}: a question for everybody and one for the youngest`);
    await fits('Talk'); await shot('talk');
    await looks('talk', ['[data-together-talk] p', '[data-together-talk] h2']);
    await page.locator('[data-together] ol button').nth(1).click();
    ok(/Go on listening/.test(await page.locator('[data-together-listen]').innerText()), `${label}: back at the reading, the voice had stopped and kept its place`);
    await next(page); await next(page);
    ok(await step(page) === 'Pray' && /amen\.$/i.test((await page.locator('[data-together-pray]').innerText()).trim()), `${label}: and a prayer`);
    await fits('Pray'); await shot('pray');
    await next(page);
    ok(/The LORD bless thee/.test(await page.locator('[data-together-done]').innerText()), `${label}: it ends with the blessing`);
    ok(await page.evaluate(() => window.lit) === 0, `${label}: and the screen may sleep again`);
    await fits('the end'); await shot('end');
    await looks('end', ['[data-together-done] p']);
    ok(await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort())) === before, `${label}: nothing about it was kept on the device`);
    await page.getByRole('button', { name: 'Close' }).click();
    await page.locator('[data-together=""]').waitFor();
    await page.getByRole('button', { name: 'Begin' }).click();
    await page.locator('[data-together="Sing"]').waitFor();
    await page.goBack();
    await page.locator('[data-together=""]').waitFor();
    ok(page.url().endsWith('/together') && await page.locator('[data-together="Sing"]').count() === 0, `${label}: the phone's own Back leaves it`);
    ok(!errors.list().length, `${label}: no page errors${errors.list().length ? `: ${errors.list()[0]}` : ''}`);
  } catch (cause) { ok(false, `${label}: ${cause.message.split('\n')[0]}`); await shot('trouble'); }
  await context.close();
}

/** The kitchen table with no signal: it opens cold, heard readings play, others can be read. */
async function noSignal(browser) {
  const { context, page } = await begin(browser, 390, 844, 'John Reyes');
  try {
    await page.evaluate(async () => { const r = await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise((d) => { navigator.serviceWorker.addEventListener('controllerchange', d, { once: true }); r.active?.postMessage('claim'); setTimeout(d, 4000); }); });
    await page.goto(`${B}/together`, { waitUntil: 'networkidle' });
    const open = async (id) => {
      await page.locator('[data-together-others] summary').click();
      await page.locator(`[data-together-open="${id}"]`).click();
      await page.locator('[data-together-hymn]').waitFor();
      await next(page);
      await page.locator('[data-together-listen]').click();
    };
    const playing = () => page.waitForFunction(() => /Pause/.test(document.querySelector('[data-together-listen]')?.textContent ?? ''), null, { timeout: 8000 }).then(() => true, () => false);
    await open('the-first-sabbath');
    ok(await playing(), 'with a signal: a reading is heard');
    await page.waitForTimeout(4000);
    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('[data-together=""]').waitFor();
    ok(true, 'no signal: the page opens from nothing');
    await open('the-first-sabbath');
    ok(await playing(), 'no signal: one heard before is heard again');
    await page.getByRole('button', { name: 'Leave ten minutes at home' }).click();
    await open('the-shepherd');
    await page.locator('[data-together-passage] [role="status"]').waitFor({ timeout: 8000 });
    ok(/needs a connection the first time/.test(await page.locator('[data-together-passage] [role="status"]').innerText()) && await page.locator('[data-together-verse]').count() === 6, 'no signal: one not heard says why, and can be read');
  } catch (cause) { ok(false, `no signal: ${cause.message.split('\n')[0]}`); if (SHOTS) await page.screenshot({ path: `${SHOTS}/home-offline-trouble.png` }); }
  await context.close();
}

(async () => {
  const browser = await engine.launch(launchOptions);
  for (let i = 0; i < DEVICES.length; i += 3) await Promise.all(DEVICES.slice(i, i + 3).map((d, n) => walk(browser, d, (i + n) % 2 ? 'Maria Santos' : 'John Reyes')));
  await noSignal(browser);
  await browser.close();
  console.log(bad ? `RESULT: FAIL (${bad})` : 'RESULT: PASS');
  process.exit(bad ? 1 : 0);
})();
