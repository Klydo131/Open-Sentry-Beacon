// Listen on a lesson, on every size: it reads, pauses, goes on from the same
// place, slows down and stops, never in a voice that is not on the device, and
// falls quiet when the page is left. The voices here are stand-ins: a test
// browser has none.
//
//   node tests/e2e/a-lesson-is-read-aloud.js [port] [folder for pictures]
const { browser: engine, launchOptions, pageErrors } = require('./_playwright');
const { signInAsExplorer } = require('./_study');

const BASE = `http://localhost:${process.argv[2] || '4415'}`;
const SHOTS = process.argv[3];
let bad = 0;
const ok = (c, m) => { if (!c) bad++; console.log(`${c ? 'OK ' : 'BAD'} ${m}`); };
const SIZES = [
  ['phone', { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }],
  ['phone sideways', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }],
  ['tablet', { viewport: { width: 820, height: 1180 }, hasTouch: true }],
  ['tablet sideways', { viewport: { width: 1180, height: 820 }, hasTouch: true }],
  ['small laptop', { viewport: { width: 1300, height: 615 } }],
  ['wide screen', { viewport: { width: 1920, height: 1080 } }],
];

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 Chrome/143 Mobile Safari/537.36';

const standIn = (local) => {
  try { localStorage.setItem('beacon-install-snoozed-until', String(Date.now() + 864e6)); } catch { /* about:blank */ }
  window.said = [];
  let going = null;
  let late = null;
  const voices = [{ name: 'Away', lang: 'en-US', localService: false, default: true }];
  if (local) voices.push({ name: 'Here', lang: 'en-GB', localService: true });
  window.SpeechSynthesisUtterance = function Utterance(text) { this.text = text; };
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
    getVoices: () => voices, addEventListener() {}, removeEventListener() {},
    speak(u) { window.said.push({ text: u.text, voice: u.voice.name, rate: u.rate }); going = u; late = setTimeout(() => { going = null; u.onend?.(); }, 500); },
    // As a browser does it: the one cut short reports an error afterwards.
    cancel() { clearTimeout(late); const u = going; going = null; window.cut = (window.cut || 0) + 1; if (u) setTimeout(() => u.onerror?.({ error: 'interrupted' }), 0); },
  } });
};

async function open(browser, options, local, userAgent = options.hasTouch ? IPHONE : undefined) {
  const context = await browser.newContext({ ...options, userAgent });
  await context.addInitScript(standIn, local);
  const page = await context.newPage();
  const caught = pageErrors(page);
  await signInAsExplorer(page, BASE);
  await page.goto(`${BASE}/ds?room=study`, { waitUntil: 'networkidle' });
  await page.locator(userAgent === ANDROID ? '[data-study-this]' : '[data-listen]').first().waitFor({ timeout: 20_000 });
  return { context, page, caught };
}
const said = (page) => page.evaluate(() => window.said);

async function walk(browser, [label, options]) {
  const { context, page, caught } = await open(browser, options, true);
  const first = page.locator('[data-listen]').first();
  const button = (name) => first.getByRole('button', { name });
  const box = await button(/^Listen to/).boundingBox();
  ok(box.height >= 44 && box.width >= 44, `${label}: Listen is big enough to press`);
  await button(/^Listen to/).click();
  await page.waitForFunction(() => window.said.length >= 2);
  await button('Pause').click();
  const before = await said(page);
  ok(before.every((s) => s.voice === 'Here' && s.rate === 1), `${label}: it reads, in the device's own voice`);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/listen-${label.replace(/ /g, '-')}.png` });
  await page.waitForTimeout(700);
  ok((await said(page)).length === before.length, `${label}: Pause is quiet`);
  await button(/^Go on/).click();
  await page.waitForFunction((n) => window.said.length > n, before.length);
  ok((await said(page))[before.length].text === before.at(-1).text, `${label}: Go on takes up where it stopped`);
  await button('Slower').click();
  await page.waitForFunction(() => window.said.at(-1).rate < 1);
  ok(await page.getByText('This device stopped reading').count() === 0, `${label}: Slower keeps reading, only slower`);
  const second = page.locator('[data-listen]').nth(1);
  if (await second.count()) {
    await second.getByRole('button', { name: /^Listen to/ }).click();
    await page.waitForTimeout(100);
    ok(await page.locator('[data-listen="speaking"]').count() === 1, `${label}: a second lesson quiets the first`);
    await second.getByRole('button', { name: 'Stop' }).click();
  } else await button('Stop').click();
  const stopped = (await said(page)).length;
  await page.waitForTimeout(700);
  ok((await said(page)).length === stopped && await page.locator('[data-listen="still"]').count() > 0, `${label}: Stop is quiet`);
  ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, `${label}: nothing pushes the page sideways`);
  ok((await page.title()).startsWith('My Journey · '), `${label}: the tab names the room`);

  await button(/^Listen to/).click();
  await page.waitForFunction((n) => window.said.length > n, stopped);
  const cut = await page.evaluate(() => window.cut);
  await page.evaluate(() => document.querySelector('a[href="/menu"], a[href="/sabbath"], a[href="/library"]').click());
  await page.waitForURL((u) => !u.pathname.startsWith('/ds'), { timeout: 15_000 });
  await page.waitForTimeout(800);
  const left = (await said(page)).length;
  await page.waitForTimeout(700);
  ok(await page.evaluate(() => window.cut) > cut && (await said(page)).length === left, `${label}: leaving the page stops it`);
  ok(!(await page.title()).startsWith('My Journey'), `${label}: and the tab is renamed`);
  ok(caught.list().length === 0, `${label}: no page errors ${caught.list().join(' | ').slice(0, 200)}`);
  await context.close();
}

(async () => {
  const browser = await engine.launch(launchOptions);
  try {
    for (let i = 0; i < SIZES.length; i += 3) await Promise.all(SIZES.slice(i, i + 3).map((s) => walk(browser, s)));
    const { context, page } = await open(browser, SIZES[0][1], false);
    await page.getByRole('button', { name: /^Listen to/ }).first().click();
    await page.getByText('This device has no voice of its own').waitFor({ timeout: 5000 });
    ok((await said(page)).length === 0, 'with no voice on the device, it says so and sends nothing');
    await context.close();
    const android = await open(browser, SIZES[0][1], true, ANDROID);
    await android.page.waitForTimeout(800);
    ok(await android.page.locator('[data-listen]').count() === 0, 'an Android phone is not offered it');
    await android.context.close();
  } catch (e) { ok(false, String(e).slice(0, 400)); }
  await browser.close();
  console.log(bad ? `\n${bad} failed.` : '\nA lesson is read aloud.');
  process.exit(bad ? 1 : 0);
})();
