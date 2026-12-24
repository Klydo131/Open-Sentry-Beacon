// What comes next is what each room opens on, and a conversation says whether the
// other person is there. The sample church, every shape of device, every look.
//
//   npm run build && node scripts/run-next.mjs start -p 4417
//   node tests/e2e/what-comes-next.js 4417 [folder for pictures]

const { browser: engine, launchOptions, pageErrors } = require('./_playwright');
const { signIn, readable } = require('./_looks');

const B = `http://localhost:${process.argv[2] || 4417}`;
const SHOTS = process.argv[3];
const LOOKS = ['classic', 'modern', 'beacon', 'study', 'focus', 'aero-eco', 'aero-dark', 'aero-technozen', 'aero-dorfic', 'aero-colors'];
const DEVICES = [['a phone', 390, 844], ['a phone on its side', 844, 390], ['a tablet', 820, 1180], ['a tablet on its side', 1180, 820], ['a small laptop', 1300, 615], ['a wide screen', 1920, 1080]];
let bad = 0;
const ok = (c, m) => { if (!c) bad += 1; console.log(`${c ? 'OK ' : 'BAD'} ${m}`); };

async function room(page, name) {
  if (await page.locator('[data-subroom-toggle]').first().isVisible()) await page.locator('[data-subroom-toggle]').first().click();
  await page.waitForTimeout(250);
  await page.getByRole('option', { name }).first().click();
  await page.waitForTimeout(500);
}

async function walk(browser, [name, width, height]) {
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript(() => localStorage.setItem('beacon-install-snoozed-until', String(Date.now() + 864e6)));
  const page = await context.newPage();
  page.setDefaultTimeout(12_000);
  const errors = pageErrors(page);
  const shot = async (n) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/next-${width}-${n}.png` }); };
  const fits = async (what) => ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1, `${name}: ${what} fits`);
  const thumbs = async (where, what) => ok(await where.evaluateAll((all) => all.length > 0 && all.every((b) => b.getBoundingClientRect().height >= 43.5)), `${name}: ${what} are big enough for a thumb`);
  const everyLook = async (what, places) => {
    if (width !== 390 && width !== 1300) return;
    for (const look of LOOKS) {
      await page.evaluate((l) => { document.documentElement.dataset.uiTheme = l; }, look);
      // Settled, not after a guess: a colour still fading in reads as unreadable.
      await page.waitForTimeout(100);
      await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity));
      try { for (const p of places) await readable(p, `${name}, ${look}, ${what}`); ok(true, `${name}: ${what} can be read in ${look}`); }
      catch (cause) { ok(false, String(cause.message).split('\n')[0]); }
      if (width === 390) await shot(`${what.replace(/\W+/g, '-')}-${look}`);
    }
    await page.evaluate(() => { document.documentElement.dataset.uiTheme = 'modern'; });
  };
  try {
    await signIn(page, B, 'John Reyes');

    // PRAYER: ask, then say God answered it, then tell the Guide, or not.
    await page.goto(`${B}/ds`, { waitUntil: 'networkidle' });
    await room(page, /Prayer/);
    if (!(await page.locator('[data-ask-for-prayer]').count())) await page.getByRole('button', { name: 'Ask for prayer' }).click();
    await page.getByLabel('What would you like to pray for?').fill('My mother is in hospital');
    await page.locator('[data-ask-for-prayer]').getByRole('button', { name: 'Ask for prayer' }).click();
    const mine = page.locator('[data-my-prayer]', { hasText: 'My mother is in hospital' });
    await mine.waitFor();
    ok(await page.locator('[data-ask-for-prayer]').count() === 0, `${name}: with something asked, the box folds behind one button`);
    ok(!/answered\?/i.test(await page.locator('main').innerText()), `${name}: nobody is asked whether God answered`);
    await thumbs(page.locator('[data-god-answered]'), 'the prayer buttons');
    await mine.scrollIntoViewIfNeeded(); await shot('prayer');
    await everyLook('God answered this', [mine.locator('[data-god-answered]')]);
    await mine.locator('[data-god-answered]').click();
    const fold = page.locator('[data-answered-prayers]');
    await fold.locator('summary').click();
    ok(await fold.locator('[data-my-prayer]', { hasText: 'My mother' }).count() === 1, `${name}: an answered prayer is kept with the others God answered`);
    await fits('the answered prayers');
    await fold.scrollIntoViewIfNeeded(); await shot('answered');
    await everyLook('an answered prayer', [mine.locator('[data-answered] p'), mine.locator('[data-tell-answered]'), mine.getByRole('button', { name: 'Undo' }), fold.locator('summary span').first()]);
    const sent = () => page.evaluate(() => JSON.parse(localStorage.getItem('beacon-demo-v1') ?? '{}').messages?.length ?? 0);
    const before = await sent();
    await mine.locator('[data-tell-answered]').click();
    await page.waitForTimeout(700);
    ok(/^God answered what I asked you to pray for: “My mother is in hospital”$/.test(await page.locator('[data-chat-composer] textarea').inputValue()), `${name}: Tell puts the words in the message box`);
    ok(await sent() === before, `${name}: and sends nothing`);

    // THE CHAT: typing, then here; and the switch hides both ways.
    const line = page.locator('[data-talk-line]');
    ok(await line.getAttribute('data-talk-line') === 'typing', `${name}: the header says they are typing`);
    await shot('typing');
    await page.locator('[data-talk-line="online"]').waitFor();
    ok((await line.innerText()).trim() === 'Online', `${name}: and then that they are online`);
    const title = await page.locator('[data-talk-title]').boundingBox();
    ok(title.width > 60 && await page.locator('[data-talk-title]').evaluate((e) => e.scrollHeight <= e.clientHeight + 1), `${name}: with their whole name still there`);
    await fits('the conversation'); await shot('online');
    await everyLook('the line under the name', [line]);
    await page.goto(`${B}/settings?room=general`, { waitUntil: 'networkidle' });
    const card = page.locator('[data-last-online]');
    await card.scrollIntoViewIfNeeded(); await fits('the switch'); await shot('switch');
    ok(await card.locator('label').evaluate((l) => l.getBoundingClientRect().height >= 43.5), `${name}: the switch is big enough for a thumb`);
    await everyLook('the switch', [card.locator('label span'), card.locator('p').first()]);
    await card.locator('input').uncheck();
    if (await page.locator('[data-talk-bubble]').isVisible()) await page.locator('[data-talk-bubble]').click();
    await page.locator('[data-talk-title]').waitFor();
    await page.waitForTimeout(400);
    ok(await page.locator('.talk-head').evaluate((h) => { const r = h.getBoundingClientRect(); return h.contains(document.elementFromPoint(r.left + r.width / 3, r.top + 3)); }), `${name}: the top of the conversation is not under anything`);
    ok(await line.count() === 0, `${name}: hidden, and theirs is not shown either`);

    // APPOINTMENTS: the next one leads, and planning opens when asked for.
    await page.goto(`${B}/ds`, { waitUntil: 'networkidle' });
    await room(page, /My Guide/);
    const next = page.locator('[data-meeting-next]');
    ok(await next.count() === 1, `${name}: one appointment is the next one`);
    ok(await page.locator('input[type=datetime-local]').count() === 0, `${name}: and no form is open`);
    const where = await next.boundingBox(); const plan = await page.locator('[data-plan-time]').boundingBox();
    ok(where.y < plan.y, `${name}: it is above planning another`);
    await thumbs(page.locator('[data-plan-time] button'), 'the planning buttons');
    await next.scrollIntoViewIfNeeded(); await fits('the next one'); await shot('appointments');
    await everyLook('the next appointment', [next.locator('p').first(), page.getByRole('button', { name: 'Plan a time' }), page.locator('[data-same-time] span')]);
    await page.locator('[data-same-time]').click();
    await page.waitForTimeout(700);
    const form = page.locator('input[type=datetime-local]');
    ok(new Date(await form.inputValue()).getTime() > Date.now(), `${name}: the same time a week on is filled in, for them to send`);
    ok(await form.evaluate((x) => { const r = x.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight; }), `${name}: and is on the screen`);
    await fits('the form'); await shot('plan');
    for (const label of ['What is it about?', 'When']) ok(await page.getByLabel(label, { exact: true }).isVisible(), `${name}: “${label}” is written above its box`);
    await page.getByRole('button', { name: 'Not now' }).click();
    ok(await form.count() === 0, `${name}: Not now closes it`);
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
