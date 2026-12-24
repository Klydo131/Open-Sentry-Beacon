// One thing, told to the person you walk with: from the end of a guided study
// into the message box, with the chat above the room and the room still there.
//
//   npm run build && node scripts/run-next.mjs start -p 4416
//   node tests/e2e/one-thing.js 4416 [folder for pictures]

const { browser: engine, launchOptions, pageErrors } = require('./_playwright');
const { openStudyRoom } = require('./_study');
const { signIn, readable } = require('./_looks');

const B = `http://localhost:${process.argv[2] || 4416}`;
const SHOTS = process.argv[3];
const LOOKS = ['classic', 'modern', 'beacon', 'study', 'focus', 'aero-eco', 'aero-dark', 'aero-technozen', 'aero-dorfic', 'aero-colors'];
const DEVICES = [['a phone', 390, 844], ['a phone on its side', 844, 390], ['a tablet', 820, 1180], ['a tablet on its side', 1180, 820], ['a small laptop', 1300, 615], ['a wide screen', 1920, 1080]];
let bad = 0;
const ok = (c, m) => { if (!c) bad += 1; console.log(`${c ? 'OK ' : 'BAD'} ${m}`); };

async function toTheEnd(page, who) {
  await signIn(page, B, who);
  await openStudyRoom(page, B, 'simple');
  await page.locator('[data-study-guided-card]').click();
  await page.locator('[data-guided-open="nicodemus"]').click();
  const next = async () => { await page.locator('[data-guided-next]').click(); await page.waitForTimeout(300); };
  await next(); await next(); await next();
  await page.locator('[data-guided-answer="live"]').fill('Read it to my sister');
  await next();
  await page.locator('[data-guided-answer="ask"]').fill('Why did he come at night?');
  await next();
  await page.locator('[data-guided-done]').waitFor();
}

async function walk(browser, [name, width, height], who) {
  const guide = who === 'Maria Santos';
  const label = `${guide ? 'a Guide' : 'an Explorer'}, ${name}`;
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript(() => localStorage.setItem('beacon-install-snoozed-until', String(Date.now() + 864e6)));
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  const errors = pageErrors(page);
  const shot = async (n) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/one-${guide ? 'g' : 'e'}-${width}-${n}.png` }); };
  try {
    await toTheEnd(page, who);
    const share = page.locator('[data-guided-share]');
    await share.waitFor();
    ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1, `${label}: nothing runs off the side`);
    await share.scrollIntoViewIfNeeded(); await shot('end');
    const tell = page.locator('[data-guided-tell="Tell"]');
    const ask = page.locator('[data-guided-tell="Ask"]');
    if (guide) {
      ok(/Tell somebody/.test(await tell.innerText()), `${label}: with several people, nobody is chosen for them`);
      await tell.locator('button').first().click();
      ok(await tell.locator('li').count() > 1, `${label}: they are named, to choose from`);
      await tell.locator('ul').scrollIntoViewIfNeeded(); await shot('who');
    } else ok(/^Tell Maria my one thing$/.test((await tell.innerText()).trim()), `${label}: with one Guide, the button says who`);
    const buttons = share.locator('button');
    ok(await buttons.evaluateAll((all) => all.every((b) => b.getBoundingClientRect().height >= 43.5)), `${label}: every button is big enough for a thumb`);
    if (width === 390 || width === 1300) {
      for (const look of LOOKS) {
        await page.evaluate((l) => { document.documentElement.dataset.uiTheme = l; }, look);
        await page.waitForTimeout(350);
        for (const [part, at] of [['the button', buttons.first()], ['the line under it', share.locator('p')]]) {
          try { await readable(at, part); } catch (cause) { ok(false, `${label}, ${look}: ${cause.message}`); }
        }
        await shot(look);
      }
      await page.evaluate(() => { document.documentElement.dataset.uiTheme = 'modern'; });
      ok(true, `${label}: read in all ten looks`);
    }

    const send = (part) => (guide ? part.locator('li button').first() : part.locator('button')).click();
    await send(tell);
    const sheet = page.locator('[data-talk-sheet]');
    const box = sheet.locator('textarea');
    await box.waitFor(); await page.waitForTimeout(500);
    const words = await box.inputValue();
    ok(/John 3:1-17[\s\S]*Read it to my sister[\s\S]*how it went when we meet/.test(words), `${label}: the words are in the box`);
    ok(guide === /you would like to try too/.test(words), `${label}: ${guide ? 'and invite the other to choose one too' : 'in an Explorer\'s own voice'}`);
    // What is really on top where the box is: the chat, not the room.
    const top = await box.evaluate((el) => { const r = el.getBoundingClientRect(); return el.closest('[data-talk-sheet]').contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); });
    ok(top, `${label}: the chat is above the room, where it can be used`);
    if (width < 640 || width >= 1280) ok((await box.boundingBox()).width >= 230, `${label}: a longer message has the width to be read in`);
    if (width < 1280) ok((await sheet.boundingBox()).y < 1, `${label}: and it covers the room's own bar`);
    const said = await sheet.locator('[data-live-conversation]').innerText().catch(() => '');
    ok(!said.includes('Read it to my sister'), `${label}: and nothing was sent`);
    await shot('chat');

    if (width < 1280) {
      await page.goBack(); await page.waitForTimeout(700);
      ok(await sheet.count() === 0 && await share.isVisible(), `${label}: Back puts away the chat and stays at the study`);
    } else {
      await page.keyboard.press('Escape'); await page.waitForTimeout(500);
      ok(await sheet.count() === 0 && await share.isVisible(), `${label}: Escape puts away the chat and stays at the study`);
    }
    if (guide) await ask.locator('button').first().click();
    await send(ask);
    await box.waitFor(); await page.waitForTimeout(500);
    const both = await box.inputValue();
    ok(both.includes('Read it to my sister') && both.includes('Why did he come at night?'), `${label}: a second one goes under the first`);
    await sheet.getByRole('button', { name: /^Close/ }).first().click(); await page.waitForTimeout(700);
    ok(await sheet.count() === 0 && await share.isVisible(), `${label}: Close does the same as Back`);
    await page.goBack(); await page.getByLabel('Search your pages').waitFor();
    ok(true, `${label}: and one more Back leaves the study, with none lost on the way`);
  } catch (cause) { ok(false, `${label}: ${String(cause).slice(0, 300)}`); await shot('broke'); }
  ok(errors.list().length === 0, `${label}: no errors (${errors.list().slice(0, 2).join(' | ')})`);
  await context.close();
}

/** A Director has no conversation here, so there is nobody to name. */
async function nobody(browser, who) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  try {
    await toTheEnd(page, who);
    await page.waitForTimeout(400);
    ok(await page.locator('[data-guided-share]').count() === 0, 'a Director: nobody is offered');
    await page.getByRole('button', { name: 'Copy my question' }).click(); await page.waitForTimeout(300);
    ok(/copied/i.test(await page.locator('.sr-guided-take [role="status"]').innerText()), 'a Director: the question can still be copied');
  } catch (cause) { ok(false, `a Director: ${String(cause).slice(0, 300)}`); }
  await context.close();
}

(async () => {
  const browser = await engine.launch(launchOptions);
  const jobs = [...DEVICES.map((d) => () => walk(browser, d, 'John Reyes')), ...[0, 1, 4].map((i) => () => walk(browser, DEVICES[i], 'Maria Santos')), () => nobody(browser, 'Pastor Ramos')];
  await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await jobs.shift()(); }));
  await browser.close();
  console.log(bad ? `\n${bad} bad.` : '\nALL OK');
  process.exit(bad ? 1 : 0);
})();
