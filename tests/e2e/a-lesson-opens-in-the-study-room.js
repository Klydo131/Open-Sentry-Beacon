// "Study this" on a lesson, walked in the sample church on every size: the
// Explorer's page has the lesson and the questions, and takes writing; a Guide gets their own kind.
//
// 23 December 2026. A lesson could be read and ticked, and nothing more.
//
//   node tests/e2e/a-lesson-opens-in-the-study-room.js [port] [folder for pictures]
const { browser: engine, launchOptions, pageErrors } = require('./_playwright');
const { signInAsExplorer, writtenOnPage } = require('./_study');

const BASE = `http://localhost:${process.argv[2] || '4415'}`;
const SHOTS = process.argv[3];
let bad = 0;
const ok = (c, m) => { if (!c) bad++; console.log(`${c ? 'OK ' : 'BAD'} ${m}`); };

const SIZES = [
  ['phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }],
  ['phone sideways', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }],
  ['tablet', { viewport: { width: 820, height: 1180 }, hasTouch: true }],
  ['tablet sideways', { viewport: { width: 1180, height: 820 }, hasTouch: true }],
  ['small laptop', { viewport: { width: 1300, height: 615 } }],
  ['wide screen', { viewport: { width: 1920, height: 1080 } }],
];
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

async function press(page) {
  const button = page.locator('[data-study-this]').first();
  await button.waitFor({ timeout: 20_000 });
  await button.scrollIntoViewIfNeeded();
  const box = await button.boundingBox();
  const name = (await button.getAttribute('aria-label')).replace(/^Study “(.*)” in my.*$/, '$1');
  await button.click();
  await page.waitForSelector('editor-host affine-paragraph', { timeout: 60_000 });
  await page.waitForTimeout(700);
  return { name, box };
}

async function explorer(browser, [label, options]) {
  const context = await browser.newContext(options);
  await context.addInitScript(() => { try { localStorage.setItem('beacon-install-snoozed-until', String(Date.now() + 864e6)); } catch { /* about:blank */ } });
  const page = await context.newPage();
  const caught = pageErrors(page);
  await signInAsExplorer(page, BASE);
  await page.goto(`${BASE}/ds?room=study`, { waitUntil: 'networkidle' });
  await page.locator('[data-study-this]').first().waitFor({ timeout: 15_000 });
  if (SHOTS) { await page.locator('[data-study-this]').first().scrollIntoViewIfNeeded(); await page.screenshot({ path: `${SHOTS}/lesson-${label.replace(/ /g, '-')}.png` }); }
  ok(await sideways(page) <= 0, `${label}: the lessons do not move sideways`);
  const { name, box } = await press(page);
  ok(box.height >= 40, `${label}: Study this is easy to press (${Math.round(box.height)}px)`);
  ok(page.url() === `${BASE}/study`, `${label}: the address says nothing of the lesson`);
  ok(await page.getByLabel('Name this page').inputValue() === name, `${label}: the page is named after the lesson`);
  const wrote = await writtenOnPage(page);
  ok(['The lesson', 'What stood out to me?', 'In my own words', 'One thing I will do this week', 'What I want to ask my Guide'].every((w) => wrote.includes(w)), `${label}: the lesson and the questions are on it`);
  ok(await page.locator('[data-make-lesson]').count() === 0, `${label}: an Explorer is not offered Make it a lesson`);
  ok(await sideways(page) <= 0, `${label}: the page does not move sideways`);
  await page.locator('affine-paragraph').filter({ hasText: 'What stood out to me?' }).first().locator('xpath=following::affine-paragraph[1]').click();
  await page.keyboard.type('He gives rest');
  await page.waitForTimeout(400);
  ok((await writtenOnPage(page)).includes('He gives rest'), `${label}: an answer can be written under a question`);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/page-${label.replace(/ /g, '-')}.png` });
  ok(caught.list().length === 0, `${label}: nothing broke (${caught.list().slice(0, 2).join(' | ')})`);
  await context.close();
}

async function guide(browser) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 860 } });
  await context.addInitScript(() => { try { localStorage.setItem('beacon-install-snoozed-until', String(Date.now() + 864e6)); } catch { /* about:blank */ } });
  const page = await context.newPage();
  await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
  await page.getByText(/Maria Santos/).first().click();
  await page.waitForTimeout(1700);
  await page.goto(`${BASE}/dm/pair-john`, { waitUntil: 'networkidle' });
  // The folders are a list behind one button.
  await page.getByRole('button', { name: /Appointments/ }).first().click();
  await page.getByText('Journey', { exact: true }).last().click();
  const { name } = await press(page);
  const wrote = await writtenOnPage(page);
  ok(wrote.includes('Questions to ask') && !wrote.includes('What I want to ask my Guide'), `a Guide gets a page for preparing “${name}”`);
  await context.close();
}

(async () => {
  const browser = await engine.launch(launchOptions);
  const run = (job) => job().catch((e) => ok(false, String(e).slice(0, 300)));
  for (let i = 0; i < SIZES.length; i += 3) await Promise.all(SIZES.slice(i, i + 3).map((s) => run(() => explorer(browser, s))));
  await run(() => guide(browser));
  await browser.close();
  console.log(bad ? `\n${bad} BAD` : '\nALL OK');
  process.exit(bad ? 1 : 0);
})();
