// When nothing has passed between a Guide and an Explorer: the reason on the
// list, a first sentence to start from, on every shape of device and in every look.
//
//   npm run build && node scripts/run-next.mjs start -p 4412
//   node tests/e2e/a-guide-says-hello.js 4412 [folder for pictures]

const { browser: engine, launchOptions, pageErrors } = require('./_playwright');
const { signIn, readable } = require('./_looks');

const B = `http://localhost:${process.argv[2] || 4412}`;
const SHOTS = process.argv[3];
const LOOKS = ['classic', 'modern', 'beacon', 'study', 'focus', 'aero-eco', 'aero-dark', 'aero-technozen', 'aero-dorfic', 'aero-colors'];
const DEVICES = [['a phone', 390, 844], ['a phone on its side', 844, 390], ['a tablet', 820, 1180], ['a tablet on its side', 1180, 820], ['a small laptop', 1300, 615], ['a wide screen', 1920, 1080]];
let bad = 0;
const ok = (c, m) => { if (!c) bad += 1; console.log(`${c ? 'OK ' : 'BAD'} ${m}`); };

async function walk(browser, [name, width, height]) {
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript(() => localStorage.setItem('beacon-install-snoozed-until', String(Date.now() + 864e6)));
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  const errors = pageErrors(page);
  const shot = async (n) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/hello-${width}-${n}.png` }); };
  const fits = async (what) => ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1, `${name}: ${what} fits, with nothing off the side`);
  try {
    await signIn(page, B, 'Maria Santos');
    await page.goto(`${B}/dm`, { waitUntil: 'networkidle' });
    const reason = page.locator('[data-turn-why]');
    await reason.first().waitFor();
    // In the sample church both have asked for something, and that comes first.
    ok(!(await reason.allInnerTexts()).some((t) => /no word|not written/i.test(t)), `${name}: what somebody asked comes before a silence`);

    await page.goto(`${B}/dm/pair-john`, { waitUntil: 'networkidle' });
    await page.locator('[data-message-button]').waitFor();
    ok(await page.locator('[data-say-hello]').count() === 0, `${name}: nothing is said where they are in touch`);

    await page.goto(`${B}/dm/pair-grace`, { waitUntil: 'networkidle' });
    const card = page.locator('[data-say-hello]');
    await card.waitFor();
    const starts = card.locator('button:not([data-call-instead])');
    ok((await card.locator('[data-call-instead]').boundingBox()).height >= 43.5, `${name}: or a call instead, big enough for a thumb`);
    ok(await starts.count() === 4 && await starts.evaluateAll((all) => all.every((b) => b.getBoundingClientRect().height >= 43.5)), `${name}: three ways to begin and one to say they were in touch, big enough for a thumb`);
    if (width === 390) ok((await card.boundingBox()).height < 270, `${name}: and short enough to leave room for the page (${Math.round((await card.boundingBox()).height)}px)`);
    await fits('the card'); await shot('card');
    if (width === 390 || width === 1300) {
      for (const look of LOOKS) {
        await page.evaluate((l) => { document.documentElement.dataset.uiTheme = l; }, look);
        await page.waitForTimeout(400);
        for (const [part, at] of [['the reason', card.locator('p').first()], ['the words under it', card.locator('p').nth(1)], ['a button', starts.first()], ['the last line', starts.last()]]) {
          try { await readable(at, part); } catch (cause) { ok(false, `${name}, ${look}: ${cause.message}`); }
        }
        await shot(look);
      }
      await page.evaluate(() => { document.documentElement.dataset.uiTheme = 'modern'; });
      ok(true, `${name}: read in all ten looks`);
    }

    await starts.last().click();
    ok(await card.count() === 0, `${name}: Already in touch puts it away`);
    await page.reload({ waitUntil: 'networkidle' });
    await page.locator('[data-message-button]').waitFor();
    ok(await card.count() === 0, `${name}: and it stays away`);
    await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('hb-touch:')) localStorage.removeItem(k); });
    await page.reload({ waitUntil: 'networkidle' });
    await card.waitFor();

    await starts.nth(1).click();
    const box = page.locator('textarea:visible').last();
    await box.waitFor();
    await page.waitForTimeout(500);
    ok(/^Hi Grace, is there anything I can pray about/.test(await box.inputValue()), `${name}: the words are in the box`);
    ok(await card.count() === 1, `${name}: and nothing was sent`);
    await shot('box');
    // The Explorer signs in on the same device: these are not their words.
    const explorer = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('hb-draft:')));
    ok(explorer.length === 1 && explorer[0].endsWith(':dm-maria'), `${name}: the words are kept for the one who began them`);
    // What they had begun is theirs: another tap does not write over it.
    await box.fill('My own words');
    await page.waitForTimeout(500);
    await page.goto(`${B}/dm/pair-grace`, { waitUntil: 'networkidle' });
    await starts.first().click();
    await box.waitFor(); await page.waitForTimeout(500);
    ok(await box.inputValue() === 'My own words', `${name}: words they had begun are kept`);
    await box.press('Control+Enter'); await page.waitForTimeout(300);
    if (await card.count()) { await page.getByRole('button', { name: /^Send/ }).last().click(); }
    await page.waitForTimeout(500);
    ok(await card.count() === 0, `${name}: once they have written, the card is gone`);
  } catch (cause) { ok(false, `${name}: ${String(cause).slice(0, 300)}`); await shot('broke'); }
  ok(errors.list().length === 0, `${name}: no errors (${errors.list().slice(0, 2).join(' | ')})`);
  await context.close();
}

(async () => {
  const browser = await engine.launch(launchOptions);
  await Promise.all([0, 1, 2].map(async (i) => { for (let j = i; j < DEVICES.length; j += 3) await walk(browser, DEVICES[j]); }));
  await browser.close();
  console.log(bad ? `\n${bad} bad.` : '\nALL OK');
  process.exit(bad ? 1 : 0);
})();
