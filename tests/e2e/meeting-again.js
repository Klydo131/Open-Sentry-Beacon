// "Did you meet?", "Same time next week?" and the reasons on a Guide's list, in
// the sample church, on every shape of device.
//
//   npm run build && node scripts/run-next.mjs start -p 4412
//   node tests/e2e/meeting-again.js 4412 [folder for pictures]

const { browser: engine, launchOptions, pageErrors } = require('./_playwright');
const { signIn } = require('./_looks');

const B = `http://localhost:${process.argv[2] || 4412}`;
const SHOTS = process.argv[3];
const DEVICES = [['a phone', 390, 844], ['a phone on its side', 844, 390], ['a tablet', 820, 1180], ['a tablet on its side', 1180, 820], ['a small laptop', 1300, 615], ['a wide screen', 1920, 1080]];
let bad = 0;
const ok = (c, m) => { if (!c) bad += 1; console.log(`${c ? 'OK ' : 'BAD'} ${m}`); };

async function walk(browser, [name, width, height]) {
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript(() => localStorage.setItem('beacon-install-snoozed-until', String(Date.now() + 864e6)));
  const page = await context.newPage();
  const errors = pageErrors(page);
  const shot = async (n) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/again-${width}-${n}.png` }); };
  const fits = async (what) => ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1, `${name}: ${what} fits, with nothing off the side`);
  try {
    await signIn(page, B, 'Maria Santos');
    await page.goto(`${B}/dm`, { waitUntil: 'networkidle' });
    const reason = page.locator('[data-turn-why]').first();
    await reason.waitFor();
    const words = (await reason.innerText()).trim();
    ok(words.length > 6 && (await reason.boundingBox()).width > 150, `${name}: the first person has a reason, with room to read it (${words})`);
    await fits('the list');
    await reason.scrollIntoViewIfNeeded(); await shot('list');

    await page.goto(`${B}/dm/pair-john`, { waitUntil: 'networkidle' });
    const card = page.locator('[data-after-meeting]');
    await card.waitFor();
    ok(await card.getAttribute('data-after-meeting') === 'did-you-meet', `${name}: an agreed time that passed is asked about`);
    const small = await card.locator('button').evaluateAll((all) => all.filter((b) => b.getBoundingClientRect().height < 43.5).length);
    ok(small === 0, `${name}: the buttons are big enough for a thumb`);
    await fits('the question'); await card.scrollIntoViewIfNeeded(); await shot('asked');

    // An agreed one goes on a calendar: a file from this device, or Google's page.
    const cal = page.locator('[data-add-to-calendar]').first();
    await cal.getByRole('button', { name: 'Add to calendar' }).click();
    const google = await cal.getByRole('link', { name: 'Google Calendar' }).getAttribute('href');
    ok(new URL(google).hostname === 'calendar.google.com' && !/Reyes|Santos/.test(google), `${name}: Google Calendar opens with it filled in, and no name in it`);
    await fits('the calendar choice'); await cal.scrollIntoViewIfNeeded(); await shot('calendar');
    const [file] = await Promise.all([page.waitForEvent('download'), cal.getByRole('button', { name: 'This phone or computer' }).click()]);
    ok(file.suggestedFilename() === 'appointment.ics', `${name}: and a calendar file is saved`);
    ok(await cal.getByRole('button', { name: 'On your calendar' }).count() === 1, `${name}: the card remembers it`);

    // The room they used before is one tap, and never offered as a place.
    const used = page.locator('[data-used-before] button');
    await used.first().click();
    ok(/calls\.example\.org/.test(await page.getByLabel('Link to join the call').inputValue()), `${name}: the link used before is filled in with one tap`);
    ok(await used.evaluateAll((all) => all.every((b) => b.getBoundingClientRect().height >= 43.5)), `${name}: and big enough for a thumb`);
    await fits('the links used before'); await used.first().scrollIntoViewIfNeeded(); await shot('used');
    await page.getByRole('button', { name: /In person/ }).click();
    ok(!/example\.org/.test(await page.locator('[data-used-before]').innerText()), `${name}: in person offers places and not links`);

    // The coming one is called off first: nothing is offered while one is arranged.
    for (let i = 0; i < 6 && await page.locator('[data-after-meeting="did-you-meet"]').count(); i += 1) await card.getByRole('button', { name: 'Yes, we met' }).click();
    ok(await card.count() === 0, `${name}: with one already arranged, nothing more is offered`);
    const cancel = page.getByRole('button', { name: 'Cancel', exact: true });
    while (await cancel.count()) await cancel.first().click();
    await page.locator('[data-after-meeting="next-time"]').waitFor();
    const count = () => page.evaluate(() => Object.keys(localStorage).map((k) => { try { return JSON.parse(localStorage.getItem(k))?.meetings?.length ?? 0; } catch { return 0; } }).reduce((a, b) => Math.max(a, b), 0));
    const before = await count();
    await card.scrollIntoViewIfNeeded(); await shot('again');
    await card.getByRole('button', { name: 'Fill it in for me' }).click();
    const when = page.locator('input[type=datetime-local]');
    const at = new Date(await when.inputValue());
    ok(at.getTime() > Date.now() && at.getTime() < Date.now() + 8 * 864e5, `${name}: the form has a time within the week`);
    ok(before > 0 && await count() === before, `${name}: and nothing was sent`);
    await page.waitForTimeout(700);
    ok(await when.evaluate((x) => { const r = x.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), `${name}: the filled form is on the screen`);
    await fits('the filled form'); await shot('filled');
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
