// "Before you meet", the two questions afterwards, "Call instead?", a voice
// message at another speed and "Not sent. Try again", on every shape of device
// and in every look.
//
//   npm run build && node scripts/run-next.mjs start -p 4412
//   node tests/e2e/before-you-meet.js 4412 [folder for pictures]

const { browser: engine, launchOptions, pageErrors } = require('./_playwright');
const { signIn, readable } = require('./_looks');

const B = `http://localhost:${process.argv[2] || 4412}`;
const SHOTS = process.argv[3];
const LOOKS = ['classic', 'modern', 'beacon', 'study', 'focus', 'aero-eco', 'aero-dark', 'aero-technozen', 'aero-dorfic', 'aero-colors'];
const DEVICES = [['a phone', 390, 844], ['a phone on its side', 844, 390], ['a tablet', 820, 1180], ['a tablet on its side', 1180, 820], ['a small laptop', 1300, 615], ['a wide screen', 1920, 1080], ['a small phone', 360, 640]];
const HOUR = 3_600_000;
let bad = 0;
const ok = (c, m) => { if (!c) bad += 1; console.log(`${c ? 'OK ' : 'BAD'} ${m}`); };

/** One second of quiet, as a recording. */
function wav() {
  const n = 8000; const b = Buffer.alloc(44 + n, 128);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40);
  return b;
}

async function walk(browser, [name, width, height]) {
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript(() => localStorage.setItem('beacon-install-snoozed-until', String(Date.now() + 864e6)));
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  const errors = pageErrors(page);
  const shot = async (n) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/meet-${width}-${n}.png` }); };
  const fits = async (what) => ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1, `${name}: ${what} fits, with nothing off the side`);
  const thumbs = async (what, where) => {
    const small = await where.locator('button:visible, input:visible').evaluateAll((all) => all.filter((b) => b.getBoundingClientRect().height < 43.5).map((b) => b.innerText || b.type));
    ok(small.length === 0, `${name}: ${what} is big enough for a thumb (${small.join(', ')})`);
  };
  const look = async (l) => { await page.evaluate((x) => { document.documentElement.dataset.uiTheme = x; }, l); await page.waitForTimeout(250); };
  const looks = async (what, parts) => {
    if (width !== 390 && width !== 1300) return;
    for (const l of LOOKS) {
      await look(l);
      for (const [part, at] of parts) {
        // A look fades in; on a busy machine that outlasts any fixed wait.
        let why = 'not measured';
        for (let go = 0; why && go < 8; go += 1) { try { await readable(at, part); why = ''; } catch (cause) { why = cause.message; await page.waitForTimeout(250); } }
        if (why) ok(false, `${name}, ${l}: ${why}`);
      }
      await shot(`${what}-${l}`);
    }
    await look('modern');
    ok(true, `${name}: ${what} read in all ten looks`);
  };
  try {
    await signIn(page, B, 'Maria Santos');
    await page.goto(`${B}/dm/pair-john`, { waitUntil: 'networkidle' });
    const card = page.locator('[data-before-you-meet]');
    await card.waitFor();
    const way = card.locator('button').first();
    ok(await way.getAttribute('aria-expanded') === 'false' && (await card.boundingBox()).height < 80, `${name}: one quiet line until it is opened`);
    ok(await page.locator('[data-profile-button]').evaluate((e) => e.getBoundingClientRect().right <= e.parentElement.getBoundingClientRect().right + 1), `${name}: Message and Profile stay inside the card`);
    await shot('closed');
    await way.click();
    const part = (t) => card.locator(`[data-meet-part="${t}"]`);
    await part('Pray').waitFor();
    ok(/Sabbath/.test(await card.locator('[data-meet-note]').innerText()), `${name}: the last private note is there to remember`);
    ok(await card.locator('section').count() === 4 && /\?$/.test((await card.locator('[data-meet-ask]').innerText()).trim()), `${name}: four parts, and one question`);
    await page.waitForTimeout(400);
    await fits('the page'); await thumbs('everything on it', card); await shot('open');
    await looks('open', [['a heading', part('Remember').locator('h3')], ['the note', card.locator('[data-meet-note]')], ['the question', card.locator('[data-meet-ask]')], ['a link', part('Ask').locator('button').first()], ['where the verse is', part('Pray').locator('span.whitespace-nowrap')]]);

    // ---- Afterwards: what is kept is next time's Remember and Ask -------------
    await card.locator('[data-meet-after]').click();
    const after = card.locator('[data-after-you-met]');
    await after.locator('textarea').fill('His mother is home again.');
    await after.locator('input').first().fill('read Psalm 23 with her');
    await after.locator('input[type=date]').fill('2030-01-05');
    await fits('the two questions'); await thumbs('the two questions', after); await shot('after');
    await looks('after', [['a question', after.locator('label').first()], ['the care line', after.locator('p').first()], ['the button', after.locator('button')]]);
    await after.locator('button').click();
    await card.getByText('Kept for next time.').waitFor();
    ok(/home again/.test(await card.locator('[data-meet-note]').innerText()) && /read Psalm 23 with her/.test(await card.locator('[data-meet-ask]').innerText()), `${name}: both are next time's Remember and Ask`);
    await page.goto(`${B}/dm/pair-grace`, { waitUntil: 'networkidle' });
    await card.waitFor(); await way.click(); await part('Ask').waitFor();
    ok(!/Psalm 23|home again/.test(await card.innerText()), `${name}: and never on another Explorer's page`);

    // ---- The question goes in the box ------------------------------------------
    await page.goto(`${B}/dm/pair-john?meet=1`, { waitUntil: 'networkidle' });
    await part('Ask').waitFor();
    ok(true, `${name}: from the list it is already open`);
    await card.getByRole('button', { name: 'Put it in the message box' }).click();
    const box = page.locator('textarea:visible').last();
    await page.locator('[data-live-thread]').waitFor(); await page.waitForTimeout(500);
    ok(/^Hi John, last time you said/.test(await box.inputValue()) && !(await page.locator('[data-live-thread]').innerText()).includes('last time you said'), `${name}: the question is in the box and not sent`);

    // ---- A voice message, faster and slower ---------------------------------------
    await page.locator('input[type=file]').first().setInputFiles({ name: 'voice-message.wav', mimeType: 'audio/wav', buffer: wav() });
    const speed = page.locator('[data-voice-speed]').last();
    await speed.waitFor(); await speed.click();
    ok(await speed.getAttribute('data-voice-speed') === '1.5', `${name}: a tap plays it faster`);
    await page.locator('[data-voice-play]').last().click();
    await page.waitForTimeout(300);
    ok(await page.locator('[data-live-thread] audio').last().evaluate((a) => a.playbackRate) === 1.5, `${name}: and it does play at that speed`);
    await speed.click(); await speed.click();
    ok(await page.locator('[data-live-thread] audio').last().evaluate((a) => a.playbackRate) === 0.75, `${name}: and slower`);
    ok(await page.evaluate(() => { const t = document.querySelector('[data-live-thread]'); return t.scrollWidth - t.clientWidth; }) <= 1, `${name}: the player fits the conversation`);

    // ---- Not sent -------------------------------------------------------------------
    await page.evaluate(() => localStorage.setItem('hb-draft:unsent:pair-john:dm-maria', JSON.stringify([
      { id: '1', body: 'On my way to you', replyTo: null, effect: null, after: '' }, { id: '2', body: 'Never mind', replyTo: null, effect: null, after: '' }])));
    await page.goto(`${B}/dm/pair-john`, { waitUntil: 'networkidle' });
    await page.locator('[data-message-button]').click();
    const unsent = page.locator('[data-unsent]');
    await unsent.first().waitFor(); await page.waitForTimeout(500);
    ok(await unsent.count() === 2, `${name}: what did not go is still there, and says so`);
    const seen = await unsent.last().evaluate((e) => { const t = e.closest('[data-live-thread]').getBoundingClientRect(); return e.getBoundingClientRect().bottom <= t.bottom + 1; });
    ok(seen, `${name}: in front of whoever wrote it`);
    await thumbs('Try again', unsent.first()); await shot('unsent');
    await looks('unsent', [['the words', unsent.last().locator('p')], ['Not sent', unsent.last().locator('span').first()], ['Try again', unsent.last().locator('button').first()], ['Delete', unsent.last().locator('button').last()]]);
    await unsent.last().getByRole('button', { name: 'Delete' }).click();
    await unsent.first().getByRole('button', { name: 'Try again' }).click();
    await page.waitForTimeout(400);
    ok(await unsent.count() === 0 && await page.locator('[data-message-text]', { hasText: 'On my way to you' }).count() === 1, `${name}: one tap sends it, once`);

    // ---- When the time comes ------------------------------------------------------------
    await page.goto(`${B}/dm`, { waitUntil: 'networkidle' });
    const when = await page.evaluate(() => { for (const k of Object.keys(localStorage)) { const m = /"id":"mt1"[^}]*?"when":"([^"]+)"/.exec(localStorage.getItem(k)); if (m) return m[1]; } return ''; });
    await page.clock.setFixedTime(new Date(new Date(when).getTime() - 0.5 * HOUR));
    await page.goto(`${B}/dm/pair-john`, { waitUntil: 'networkidle' });
    const call = page.locator('[data-call-instead]');
    await call.waitFor();
    await call.scrollIntoViewIfNeeded();
    ok((await call.boundingBox()).height >= 43.5, `${name}: half an hour before, a call is offered beside the appointment`);
    await fits('the appointment'); await shot('call');
    await looks('call', [['the call', call]]);
    await call.click();
    await page.getByText('Calling').first().waitFor();
    ok(true, `${name}: and rings from the page`);
    await page.clock.setFixedTime(new Date(new Date(when).getTime() + 2 * HOUR));
    await page.goto(`${B}/dm/pair-john?meet=1`, { waitUntil: 'networkidle' });
    await after.waitFor();
    ok(await call.count() === 0, `${name}: two hours later the two questions are open, and the call is gone`);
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
