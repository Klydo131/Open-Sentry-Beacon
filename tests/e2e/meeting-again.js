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
  // Google is never really asked: the address it would have been given is kept.
  const asked = [];
  await context.route('https://calendar.google.com/**', (r) => { asked.push(r.request().url()); return r.fulfill({ status: 200, contentType: 'text/html', body: 'ok' }); });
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

    // The calendar: beside the page on a computer, one tap away below that.
    const edge = page.locator('[data-desk-tab]');
    const drawer = await edge.isVisible();
    ok(drawer === (width < 1280), `${name}: the side panel is ${width < 1280 ? 'one tap away' : 'beside the page'}`);
    if (drawer) { await edge.click(); await page.waitForTimeout(500); }
    const panel = page.locator('[data-calendar-card]');
    await panel.locator('[data-calendar-row]').first().waitFor();
    const top = await panel.boundingBox();
    ok(top.y >= 0 && top.y < height - 80 && top.x >= 0 && top.x + top.width <= width, `${name}: the calendar is the first thing in it`);
    const cells = panel.locator('[data-month] button');
    ok(await cells.evaluateAll((all) => all.length >= 28 && all.every((b) => { const r = b.getBoundingClientRect(); return r.height >= 39.5 && r.width >= 32; })), `${name}: every day is big enough to press`);
    await fits('the calendar'); await shot('month');
    const busy = panel.locator('[data-month] button[aria-label*="appointment"]').first();
    const said = await busy.getAttribute('aria-label');
    await busy.click();
    ok(await panel.locator('[data-calendar-row]').count() === Number(/(\d+) appointment/.exec(said)[1]), `${name}: a day shows its own (${said})`);
    await panel.getByRole('button', { name: 'The month after' }).click();
    await panel.getByRole('button', { name: 'Back to today' }).click();
    ok(await panel.locator('[data-month] [aria-current="date"]').count() === 1, `${name}: Back to today comes back to today`);
    await panel.locator('[data-calendar-where] summary').click();
    ok(await panel.getByRole('checkbox').count() === 3, `${name}: and it asks where else they should go`);
    await panel.locator('[data-calendar-where]').scrollIntoViewIfNeeded(); await shot('where');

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
    await cal.getByRole('checkbox', { name: /Google Calendar/ }).check();
    ok(await cal.getByRole('checkbox', { name: /This phone or computer/ }).isChecked(), `${name}: it asks where, and either, both or neither can be ticked`);
    await fits('the calendar choice'); await cal.scrollIntoViewIfNeeded(); await shot('calendar');
    const both = (press) => Promise.all([page.waitForEvent('download'), context.waitForEvent('page'), press()]);
    const [file, tab] = await both(() => cal.getByRole('button', { name: 'Remember, and add it' }).click());
    ok(file.suggestedFilename() === 'appointment.ics', `${name}: a calendar file is saved`);
    ok(asked.length === 1 && !/Reyes|Santos/.test(asked[0]), `${name}: and Google Calendar opens with it filled in, and no name in it`);
    await tab.close();
    const [, again] = await both(() => cal.getByRole('button', { name: 'Added. Add again' }).click());
    ok(asked.length === 2, `${name}: after that, one press does what they chose`);
    await again.close();
    await cal.getByRole('button', { name: 'Choose where' }).click();
    for (const box of [/Google Calendar/, /This phone or computer/]) await cal.getByRole('checkbox', { name: box }).uncheck();
    await cal.getByRole('button', { name: 'Keep it in this app only' }).click();
    ok(await cal.getByRole('button', { name: 'See my calendar' }).count() === 1, `${name}: and it can stay in the app alone`);
    await cal.getByRole('button', { name: 'See my calendar' }).click(); await page.waitForTimeout(500);
    const seen = await page.locator('[data-calendar-card]').boundingBox();
    ok(seen.x < width - 100 && seen.y > -seen.height / 2 && seen.y < height, `${name}: See my calendar shows it`);
    if (width < 1280) await page.locator('[data-desk-close]').click();
    await page.waitForTimeout(400);

    // The room they used before is one tap, and never offered as a place.
    // Planning one, and what was used before, open when they are asked for.
    await page.getByRole('button', { name: 'Plan a time' }).click();
    const folded = page.locator('[data-used-before] [aria-expanded]');
    ok(await folded.getAttribute('aria-expanded') === 'false', `${name}: what was used before is folded until asked for`);
    await folded.click();
    const used = page.locator('[data-used-pick]');
    ok(await page.locator('[data-used-forget]').evaluateAll((all) => all.every((b) => { const r = b.getBoundingClientRect(); return r.height >= 43.5 && r.width >= 43.5; })), `${name}: each can be deleted, with a thumb`);
    await used.first().click();
    ok(/calls\.example\.org/.test(await page.getByLabel('Link to join the call').inputValue()), `${name}: the link used before is filled in with one tap`);
    ok(await used.evaluateAll((all) => all.every((b) => b.getBoundingClientRect().height >= 43.5)), `${name}: and big enough for a thumb`);
    await fits('the links used before'); await used.first().scrollIntoViewIfNeeded(); await shot('used');
    await page.getByRole('button', { name: /In person/ }).click();
    ok(!/example\.org/.test(await page.locator('[data-used-before]').innerText()), `${name}: in person offers places and not links`);

    // DELETED IS DELETED: from the buttons and from the suggestions, and still after
    // a reload; the appointments it came from stay.
    await page.getByRole('button', { name: /Online$/ }).click();
    const records = () => page.evaluate(() => Object.keys(localStorage).reduce((n, k) => { try { return n + (JSON.parse(localStorage.getItem(k))?.meetings?.length ?? 0); } catch { return n; } }, 0));
    const had = await records();
    const many = await used.count();
    await page.locator('[data-used-forget]').first().click();
    ok(await used.count() === many - 1, `${name}: one press deletes one`);
    if (await page.locator('[data-used-forget-all]').count()) await page.locator('[data-used-forget-all]').click();
    else if (many > 1) await page.locator('[data-used-forget]').first().click();
    ok(await page.locator('[data-used-before]').count() === 0, `${name}: and all of them can go`);
    ok(had > 0 && await records() === had, `${name}: and no appointment went with them`);
    ok(!(await page.evaluate(() => localStorage.getItem('beacon-places-forgotten'))).includes('example'), `${name}: and what was deleted is not written down`);
    await page.getByRole('button', { name: 'Not now' }).click();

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
