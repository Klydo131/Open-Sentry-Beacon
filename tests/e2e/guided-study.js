// Guided study: a person reads, each verse is lit as it is spoken, and what
// somebody writes becomes a page of their own that goes on where it was left.
//
//   npm run build && node scripts/run-next.mjs start -p 4415
//   node tests/e2e/guided-study.js 4415 [folder for pictures]

const { browser: engine, launchOptions, pageErrors } = require('./_playwright');
const { signInAsExplorer, openStudyRoom, writtenOnPage } = require('./_study');

const BASE = `http://localhost:${process.argv[2] || '4415'}`;
const SHOTS = process.argv[3];
let bad = 0;
const ok = (c, m) => { if (!c) bad++; console.log(`${c ? 'OK ' : 'BAD'} ${m}`); };

async function start(browser, options) {
  const context = await browser.newContext(options);
  await context.addInitScript(() => { try { localStorage.setItem('beacon-install-snoozed-until', String(Date.now() + 864e6)); } catch { /* about:blank */ } });
  const page = await context.newPage();
  const asked = [];
  page.on('request', (r) => asked.push(r.url()));
  const caught = pageErrors(page);
  await signInAsExplorer(page, BASE);
  await openStudyRoom(page, BASE, 'simple');
  return { context, page, asked, caught };
}
const step = (page) => page.locator('[data-guided-step]').getAttribute('data-guided-step');
const kinds = (urls) => [...new Set(urls.filter((u) => u.includes('/bible/aloud/')).map((u) => u.split('/').at(-2)))].join();
const next = async (page) => { await page.locator('[data-guided-next]').click(); await page.waitForTimeout(350); };
const over = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

async function walk(browser, label, options) {
  const { context, page, asked, caught } = await start(browser, options);
  const shot = (n) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${label}-${n}.png` }) : null);
  await page.locator('[data-study-guided-card]').scrollIntoViewIfNeeded();
  await shot('0-shelf');
  await page.locator('[data-study-guided-card]').click();
  // Fetched on the press.
  await page.locator('[data-guided-open]').first().waitFor();
  ok(await page.locator('[data-guided-open]').count() === 7, `${label}: seven meetings to choose from`);
  ok(await over(page) <= 0, `${label}: the list does not run off the side`);
  await shot('1-list');

  await page.locator('[data-guided-open="nicodemus"]').click();
  await page.locator('[data-guided-play]').waitFor();
  ok(!asked.some((u) => u.includes('/bible/aloud/')), `${label}: no sound is fetched until somebody asks to hear it`);
  ok(await page.locator('[data-guided-verse]').count() === 17, `${label}: the whole passage is there to read`);

  // THE BIBLE IS THE READER'S CHOICE: King James first, and each has a reader of its own.
  ok(/^16For God so loved/.test(await page.locator('[data-guided-verse="16"]').innerText()) && /believeth/.test(await page.locator('[data-guided-verse="16"]').innerText()) && /Michael Armenta/.test(await page.locator('.sr-guided-time').innerText()), `${label}: it opens in the King James, with its reader named`);
  await page.locator('[data-guided-bible="bsb"]').click();
  await page.waitForFunction(() => /one and only Son/.test(document.querySelector('[data-guided-verse="16"]')?.textContent ?? ''));
  ok(/Barry Hays/.test(await page.locator('.sr-guided-time').innerText()), `${label}: Today's English changes the words and the reader`);
  await page.locator('[data-guided-bible="kjv"]').click();
  await page.waitForFunction(() => /believeth/.test(document.querySelector('[data-guided-verse="16"]')?.textContent ?? ''));

  // LISTEN, from a verse in the middle, and the light follows the voice.
  await page.locator('[data-guided-verse="16"]').click();
  await page.waitForFunction(() => document.querySelector('[data-lit]')?.getAttribute('data-guided-verse') === '16', null, { timeout: 15000 }).catch(() => {});
  ok(await page.locator('[data-lit]').getAttribute('data-guided-verse').catch(() => '') === '16', `${label}: tapping verse 16 reads from verse 16`);
  ok(kinds(asked) === 'kjv', `${label}: and only the chosen reading was fetched (${kinds(asked)})`);
  await page.waitForTimeout(400);
  await shot('2-listen');
  const looks = await page.evaluate(() => { const p = document.querySelector('.sr-guided-player').getBoundingClientRect(); const v = document.querySelector('[data-lit]').getBoundingClientRect(); return { top: p.top, foot: p.bottom, verse: v.top, down: window.innerHeight }; });
  ok(looks.top >= 0 && looks.foot <= looks.down, `${label}: the player stays on the screen while the words move`);
  await page.waitForFunction(() => document.querySelector('[data-lit]')?.getAttribute('data-guided-verse') === '17', null, { timeout: 20000 }).catch(() => {});
  ok(await page.locator('[data-lit]').getAttribute('data-guided-verse').catch(() => '') === '17', `${label}: and the light moves to 17 when the reader does`);
  await page.locator('[data-guided-play]').click();
  await page.waitForTimeout(200);
  ok(await page.locator('[data-guided-play]').getAttribute('aria-label') === 'Go on listening', `${label}: Pause keeps the place`);

  // LOOK: the passage is still there. SAY IT: it is put away, and can be called back.
  await next(page);
  ok(await step(page) === 'Look' && await page.locator('[data-guided-passage]').count() === 1, `${label}: the passage stays while looking`);
  await page.locator('[data-guided-answer="look"]').fill('He came at night.\nHe was afraid?');
  await next(page);
  ok(await step(page) === 'Say it' && await page.locator('[data-guided-passage]').count() === 0, `${label}: then it is put away for saying it`);
  await shot('3-say');
  await page.getByRole('button', { name: 'Look at the passage again' }).click();
  ok(await page.locator('[data-guided-passage]').count() === 1, `${label}: and it comes back when asked for`);
  await page.locator('[data-guided-answer="say"]').fill('A new start that God gives.');
  await next(page);

  // LEFT HALFWAY with the phone's own Back, and found again.
  await page.goBack();
  await page.getByLabel('Search your pages').waitFor();
  await page.waitForTimeout(700);
  ok(/1 of 7/.test(await page.locator('[data-study-guided-card]').innerText()), `${label}: Back leaves to the shelf, which knows one is begun`);
  await page.locator('[data-study-guided-card]').click();
  await page.locator('[data-guided-open="nicodemus"]').click();
  await page.locator('[data-guided-next]').waitFor();
  await next(page);
  ok(await page.locator('[data-guided-answer="look"]').inputValue() === 'He came at night.\nHe was afraid?', `${label}: what was written is still there`);
  await next(page); await next(page);
  await page.locator('[data-guided-answer="live"]').fill('Read it to my sister');
  await next(page);
  await page.locator('[data-guided-answer="ask"]').fill('Why did he come at night?');
  await shot('4-ask');
  await next(page);
  ok(await page.locator('[data-guided-done] dd').count() === 4, `${label}: the end shows all four`);
  await page.getByRole('button', { name: 'Copy my question' }).click();
  await page.waitForTimeout(300);
  ok(/^Copied\./.test(await page.locator('.sr-guided-take [role="status"]').innerText()), `${label}: the question can be copied for a message`);
  await shot('5-done');
  await page.locator('[data-guided-page]').click();
  await page.waitForSelector('affine-paragraph', { timeout: 60_000 });
  await page.waitForTimeout(900);
  const words = await writtenOnPage(page);
  ok(['What I noticed', 'He came at night.', 'A new start that God gives.', 'Read it to my sister', 'What I want to ask my Guide', 'Why did he come at night?'].every((w) => words.includes(w)), `${label}: and they are on a page of their own`);
  ok((words.match(/What I noticed/g) || []).length === 1, `${label}: once each, however many times it was kept`);
  ok(asked.every((u) => u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:')), `${label}: nothing was asked of anybody else`);
  const errors = caught.list();
  ok(errors.length === 0, `${label}: no page errors${errors.length ? `: ${errors.slice(0, 2).join(' | ')}` : ''}`);
  await context.close();
}

/** With no signal: heard before, it plays; not heard, it says so and can still be read. */
async function noSignal(browser) {
  const { context, page } = await start(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await page.locator('[data-study-guided-card]').click();
  await page.locator('[data-guided-open="peter"]').click();
  await page.locator('[data-guided-play]').click();
  await page.waitForFunction(() => document.querySelector('[data-guided-play]')?.getAttribute('aria-label') === 'Pause');
  await page.locator('.sr-bible-back').click();
  await context.setOffline(true);
  await page.locator('[data-guided-open="peter"]').click();
  await page.locator('[data-guided-play]').click();
  await page.waitForFunction(() => document.querySelector('[data-guided-play]')?.getAttribute('aria-label') === 'Pause', null, { timeout: 8000 }).catch(() => {});
  ok(await page.locator('[data-guided-play]').getAttribute('aria-label') === 'Pause', 'no signal: a reading heard before plays again');
  await page.locator('.sr-bible-back').click();
  await page.locator('[data-guided-open="the-well"]').click();
  await page.locator('[data-guided-play]').click();
  await page.locator('.sr-guided-trouble').waitFor({ timeout: 8000 }).catch(() => {});
  ok(/needs a connection the first time/.test(await page.locator('.sr-guided-trouble').innerText().catch(() => '')) && await page.locator('[data-guided-verse]').count() === 22, 'no signal: one not heard yet says why, and can still be read');
  await context.close();
}

(async () => {
  const browser = await engine.launch(launchOptions);
  try {
    await Promise.all([
      walk(browser, 'phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }),
      walk(browser, 'phone-sideways', { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }),
      walk(browser, 'small-laptop', { viewport: { width: 1300, height: 615 } }),
    ]);
    await Promise.all([walk(browser, 'tablet', { viewport: { width: 820, height: 1180 }, hasTouch: true }), noSignal(browser)]);
  } finally {
    await browser.close();
  }
  console.log(bad ? `RESULT: FAIL (${bad})` : 'RESULT: PASS');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
