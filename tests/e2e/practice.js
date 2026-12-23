// Learning to play, walked the way a beginner would. Asked for on 22 December
// 2026. tests/practice.mjs holds the rules; this proves the screens:
//
//   - a first lesson: real notation, the next key lit, a wrong key red and
//     the music waiting, stars at the end, kept after a reload
//   - Play counts in, moves the line, marks what was missed, and offers the
//     hard bars again
//   - a hymn's parts, bars and speed; the sheet tapped to start there
//   - both games to the end
//   - a score file and a music PDF practised on their own sheets, and a PDF
//     with no notes to read kept as pages
//   - the site's own security policy refuses nothing, no error is thrown, and
//     every sound clock is closed on leaving
//
// The invented sample church only. A phone upright, a phone on its side, and
// a computer, one after another.
//
//   node tests/e2e/practice.js [port] [folder for pictures]
const path = require('node:path');
const { browser: engine, engineName, launchOptions, pageErrors } = require('./_playwright');
const { signIn } = require('./_looks');

const BASE = `http://localhost:${process.argv[2] || '4415'}`;
const SHOTS = process.argv[3];
const fixture = (name) => path.join(__dirname, '..', 'fixtures', 'music', name);
let bad = 0;
const ok = (c, m) => { if (!c) bad++; console.log(`${c ? 'OK ' : 'BAD'} ${m}`); };

const WATCH = () => {
  window.__refused = [];
  document.addEventListener('securitypolicyviolation', (e) => {
    // Trusted Types is reported, not enforced (next.config.mjs); an XML parse is one of its reports.
    if (e.disposition === 'enforce') window.__refused.push(`${e.violatedDirective} ${e.blockedURI}`);
  });
  window.__clocks = [];
  const Real = window.AudioContext;
  if (Real) window.AudioContext = class extends Real { constructor(...a) { super(...a); window.__clocks.push(this); } };
};

(async () => {
  console.log(`engine: ${engineName}`);
  const browser = await engine.launch(launchOptions);
  try {
    for (const [size, width, height] of [['phone', 390, 844], ['phone on its side', 844, 390], ['computer', 1280, 800]]) {
      const small = size !== 'computer';
      const context = await browser.newContext({ viewport: { width, height }, hasTouch: small, isMobile: small });
      await context.addInitScript(WATCH);
      const page = await context.newPage();
      const errors = pageErrors(page);
      let n = 0;
      const shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${size.replace(/ /g, '-')}-${++n}-${name}.png`) }); };
      const box = page.locator('dialog[data-practice]');
      const sheetReady = () => page.locator('dialog [data-sheet-ready]').waitFor({ timeout: 15000 });
      const inside = async (sel) => page.locator(sel).first().evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= -1 && r.left >= -1 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1; });

      await signIn(page, BASE, 'John Reyes');
      await page.goto(`${BASE}/music?room=learn`, { waitUntil: 'networkidle' });

      // THE WAY IN: six bright tiles, one in use
      const things = page.locator('.music-stage [data-room]');
      ok((await things.count()) === 6 && (await things.nth(1).getAttribute('aria-current')) === 'page', `${size}: the way in is six bright tiles, Learn the one in use`);
      ok((await things.evaluateAll((all) => all.every((b) => { const r = b.getBoundingClientRect(); return r.width >= 44 && r.height >= 44 && b.querySelector('span').getBoundingClientRect().width <= r.width; }))), `${size}: each is big enough to touch, its name whole`);
      await shot('room');

      // 1. THE FIRST LESSON
      ok((await page.locator('[data-music-learn] [data-book-id]').count()) === 6 && (await page.locator('[data-music-learn] [data-tune]').count()) === 6, `${size}: Learn is a shelf of six books, open at the first`);
      ok((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 1, `${size}: nothing scrolls sideways`);
      await page.getByRole('button', { name: /Start the first lesson/ }).click();
      await sheetReady();
      ok(await inside('dialog[data-practice]') && await inside('[data-pedal="learn"]') && await inside('[data-practice-sing]'), `${size}: practice fills the screen, and the pedals are on it`);
      ok((await box.locator('svg .vf-stavenote, svg [id^="vf-"]').count()) > 0, `${size}: the lesson is drawn as notation`);
      await shot('lesson');
      await page.locator('[data-practice-fork]').click();
      ok(/Your first note is C/.test(await page.locator('[data-practice-progress]').innerText()), `${size}: the tuning fork gives the first note`);
      await page.locator('[data-pedal="learn"]').click();
      const want = page.locator('[data-want]').first();
      ok((await want.getAttribute('data-pkey')) === '60' && await inside('[data-want]'), `${size}: middle C is lit, and on the screen`);
      await page.locator('[data-pkey="64"]').dispatchEvent('pointerdown', { pointerId: 9, bubbles: true });
      await page.waitForTimeout(80);
      const pressed = await page.locator('[data-pkey="64"]').evaluate((el) => `${getComputedStyle(el).backgroundColor} ${el.innerText}`);
      await page.locator('[data-pkey="64"]').dispatchEvent('pointerup', { pointerId: 9 });
      ok(/^rgb\(179, 38, 30\)[^]*✕/.test(pressed) && /^1 of 10$/.test(await page.locator('[data-practice-progress]').innerText()), `${size}: a wrong key goes red, and the music waits`);
      const line = await page.locator('[data-sheet-line]').boundingBox();
      ok(line && line.width > 8 && line.height > 40, `${size}: the lamp is on the notes to play`);
      if (small) await want.click();
      // On a computer its letters play too: A is C.
      else await page.keyboard.press('KeyA', { delay: 40 });
      ok(/^2 of 10$/.test(await page.locator('[data-practice-progress]').innerText()), `${size}: the right ${small ? 'key' : 'letter'} moves it on`);
      await shot('learning');
      for (let i = 0; i < 20 && await want.count(); i++) await want.click();
      await page.locator('[data-practice-result]').waitFor();
      ok(/90%/.test(await page.locator('[data-practice-result]').innerText()) && (await page.locator('[data-practice-result] [data-stars]').getAttribute('data-stars')) === '2',
        `${size}: one slip in ten is 90%, and two stars`);
      ok((await page.locator('[data-mark="right"]').count()) === 10, `${size}: every note played is marked on the sheet`);
      await page.waitForTimeout(800);
      await shot('result');
      await box.getByRole('button', { name: 'Next lesson' }).click();
      await sheetReady();
      ok((await box.getAttribute('aria-label')) === 'Practise C, D and E', `${size}: Next lesson opens the next`);
      await page.getByRole('button', { name: 'Close practice' }).click();
      await page.reload({ waitUntil: 'networkidle' });
      ok((await page.locator('[data-tune="first-c"] [data-stars]').getAttribute('data-stars')) === '2' && /1 of \d/.test(await page.locator('[data-book-id="first"]').innerText()),
        `${size}: the stars are still there after a reload`);

      // 2. A HYMN IN TIME
      await page.locator('[data-book-id="hymns"]').click();
      ok((await page.locator('[data-music-learn] [data-tune]').count()) === 12, `${size}: the hymnal opens to twelve hymns`);
      await shot('hymnal');
      await page.locator('[data-tune="hymn-amazing-grace"]').click();
      await sheetReady();
      await page.getByRole('button', { name: 'Options' }).click();
      ok((await box.getByRole('button', { name: /Soprano/ }).getAttribute('aria-pressed')) === 'true' && (await box.getByRole('button', { name: /^Bass/ }).getAttribute('aria-pressed')) === 'false',
        `${size}: a hymn begins with its tune, the other parts offered by name`);
      await shot('options');
      await page.getByLabel('Last bar').fill('4');
      await page.getByRole('button', { name: 'Options' }).click();
      if (small) await page.getByRole('button', { name: /^Speed/ }).click();
      const weight = box.getByRole('slider', { name: /Speed/ }).locator('visible=true');
      const wood = await weight.boundingBox();
      await page.mouse.move(wood.x + wood.width / 2, wood.y + wood.height * 0.5);
      await page.mouse.down();
      await page.mouse.move(wood.x + wood.width / 2, wood.y + wood.height * 0.95, { steps: 4 });
      await page.mouse.up();
      ok((await weight.getAttribute('aria-valuenow')) === '120', `${size}: the metronome's weight pulled down is as fast as it goes`);
      await shot('metronome');
      await page.locator('[data-pedal="play"]').click();
      await page.locator('[data-practice-count]').waitFor({ timeout: 3000 });
      ok(/^[123]$/.test(await page.locator('[data-practice-count]').innerText()), `${size}: Play counts in`);
      ok(!(await page.getByRole('button', { name: 'Close practice' }).count()) && await box.getByRole('button', { name: /Stop/ }).locator('visible=true').count() === 1, `${size}: while it plays there is one Stop, and nothing else to press by mistake`);
      await page.locator('[data-practice-count]').waitFor({ state: 'detached', timeout: 5000 });
      const x1 = (await page.locator('[data-sheet-line]').boundingBox()).x;
      await page.waitForTimeout(900);
      const x2 = (await page.locator('[data-sheet-line]').boundingBox()).x;
      ok(x2 > x1 + 5, `${size}: the line moves with the music`);
      await page.locator('[data-pkey="66"]').click();
      ok((await page.locator('[data-mark="wrong"], [data-mark="missed"]').count()) === 0, `${size}: nothing is corrected while it plays`);
      await shot('playing');
      await page.locator('[data-practice-result]').waitFor({ timeout: 15000 });
      const said = await page.locator('[data-practice-result]').innerText();
      ok((await page.locator('[data-mark="wrong"]').count()) === 1 && (await page.locator('[data-mark="missed"]').count()) === 8, `${size}: at the end the missed notes are ringed, and the wrong key crossed where it would have been`);
      await shot('teacher');
      ok(/8 missed, 1 not in the music/.test(said) && /Play the whole piece to keep a score/.test(said), `${size}: it says how it went, and keeps no score for four bars (${said.replace(/\s+/g, ' ').slice(0, 90)})`);
      await page.getByRole('button', { name: /^Learn bars/ }).click();
      ok((await box.getAttribute('data-practice')) === 'running' && (await page.locator('[data-want]').count()) === 1, `${size}: the hard bars are offered again, waiting`);
      await box.getByRole('button', { name: /Stop/ }).locator('visible=true').click();
      const area = await page.locator('dialog [data-sheet-marks]').boundingBox();
      await page.mouse.click(area.x + area.width * 0.6, Math.max(area.y + 40, 120));
      ok(/^Bars [2-9] to/.test(await page.locator('[data-practice-progress]').innerText()), `${size}: a tap on the sheet starts from that bar`);
      await page.getByRole('button', { name: 'Options' }).click();
      await page.getByRole('button', { name: 'Whole piece' }).click();
      await page.getByRole('button', { name: 'Options' }).click();
      await page.locator('[data-pedal="learn"]').click();
      const flames = async () => Number(await box.getAttribute('data-flames'));
      ok((await flames()) === 0, `${size}: no candle is lit before a note is played`);
      for (let i = 0; i < 20; i++) await want.click();
      ok((await flames()) === 4 && (await page.locator('.candle[data-lit]').count()) === 4, `${size}: right notes light the candles`);
      ok(/whole choir is with you/.test(await page.locator('[data-practice-progress]').innerText()), `${size}: and the choir has joined in`);
      await shot('candles');
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');
      await box.waitFor({ state: 'detached' });

      // THE BAND: a player joins, a bell rung comes round again
      await page.goto(`${BASE}/music?room=play`, { waitUntil: 'networkidle' });
      const band = page.locator('[data-music-band]');
      await band.locator('[data-player="drum"]').click();
      ok((await band.getAttribute('data-music-band')) === 'playing' && (await band.locator('[data-player="drum"]').getAttribute('aria-pressed')) === 'true' && (await band.locator('[aria-pressed="true"][data-player]').count()) === 1, `${size}: tapping a player starts the band with just them`);
      for (const p of ['shaker', 'bass', 'organ']) await band.locator(`[data-player="${p}"]`).click();
      await band.locator('[data-bell="4"]').click();
      await band.locator('.bells').evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await page.evaluate(() => { window.__flown = 0; window.__eye = new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((n) => { if (n.className === 'music-spark') window.__flown += 1; }))); window.__eye.observe(document.body, { childList: true, subtree: true }); });
      await band.locator('[data-bell="2"]').click();
      await shot('flying');
      const flown = await page.evaluate(() => window.__flown);
      const landed = await page.waitForFunction(() => !document.querySelector('.music-spark'), undefined, { timeout: 8000, polling: 50 }).then(() => true, () => false);
      ok(flown > 0 && landed, `${size}: a bell throws a note into the air, and it is gone again`);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const before = await page.evaluate(() => window.__flown);
      await band.locator('[data-bell="3"]').click();
      await page.waitForTimeout(200);
      ok((await page.evaluate(() => window.__flown)) === before, `${size}: and none for somebody who asked for less movement`);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      const rung = await band.locator('[data-bell="7"]').boundingBox();
      const next = await band.locator('[data-bell="9"]').boundingBox();
      await page.mouse.move(rung.x + rung.width / 2, rung.y + rung.height / 2);
      await page.mouse.down();
      await page.mouse.move(next.x + next.width / 2, next.y + next.height / 2, { steps: 2 });
      await page.mouse.up();
      const rings = Number(await band.locator('[data-band-tune]').getAttribute('data-band-tune'));
      ok(rings >= 4, `${size}: a finger drawn along the bells rings each one (${rings} in the tune)`);
      ok(await band.locator('[data-band-start]').evaluate((el) => getComputedStyle(el).backgroundColor === 'rgb(255, 210, 63)'), `${size}: Stop is a bright button, plain to see`);
      ok(await band.locator('.band-player span').evaluateAll((all) => all.every((el) => el.getBoundingClientRect().width <= el.parentElement.getBoundingClientRect().width)), `${size}: every player's name is whole`);
      await shot('band');
      await band.locator('[data-bell="4"]').evaluate((el) => el.removeAttribute('data-rung'));
      await band.locator('[data-bell="4"][data-rung]').waitFor({ timeout: 12000 });
      ok(true, `${size}: and the tune comes round again by itself`);
      await page.keyboard.press('Digit1');
      ok(Number(await band.locator('[data-band-tune]').getAttribute('data-band-tune')) === rings + 1, `${size}: 1 to 0 on a computer ring them too`);
      await page.reload({ waitUntil: 'networkidle' });
      ok(Number(await band.locator('[data-band-tune]').getAttribute('data-band-tune')) === rings + 1 && (await band.getAttribute('data-music-band')) === '', `${size}: the tune is still there after coming back, and nothing plays by itself`);
      await band.getByRole('button', { name: 'Rub out my tune' }).click();
      ok((await band.locator('[data-band-tune]').getAttribute('data-band-tune')) === '0', `${size}: and can be rubbed out`);
      await page.goto(`${BASE}/music?room=learn`, { waitUntil: 'networkidle' });

      // 3. THE GAMES
      const games = page.locator('[data-music-games]');
      await games.getByRole('button', { name: 'Play' }).nth(0).click();
      await page.getByRole('button', { name: 'Middle C to G' }).click();
      for (let i = 0; i < 10; i++) {
        const note = page.locator('[data-read-note]');
        await page.locator('[data-read-note] svg').first().waitFor();
        if (i === 0) await shot('read');
        await page.locator(`[data-pkey="${await note.getAttribute('data-read-note')}"]`).click();
      }
      ok(/10 of 10 at first look/.test(await page.locator('dialog[data-game]').innerText()), `${size}: Read the note, ten of ten`);
      await page.getByRole('button', { name: 'Close the game' }).click();
      await games.getByRole('button', { name: 'Play' }).nth(1).click();
      await page.getByRole('button', { name: 'Show me the keys' }).click();
      for (let round = 0; round < 2; round++) {
        const answer = page.locator('[data-echo="answer"]');
        await answer.waitFor({ timeout: 8000 });
        const tune = (await answer.getAttribute('data-echo-tune')).split(' ');
        ok(tune.length === round + 2, `${size}: Echo plays ${round + 2} notes`);
        if (round === 0) await shot('echo');
        for (const m of tune) await page.locator(`[data-pkey="${m}"]`).click();
      }
      await page.getByText(/Yes! 3 notes/).waitFor();
      await page.getByRole('button', { name: 'Close the game' }).click();

      // 3b. TODAY'S MIX: a part is ticked when it was played to its end, and only then
      await page.getByRole('button', { name: /Today.s mix/ }).click();
      await page.locator('dialog[data-game]').waitFor();
      const parts = page.locator('[data-mix] li');
      await page.getByRole('button', { name: 'Close the game' }).click();
      ok((await parts.count()) === 3 && !(await page.locator('[data-mix] [data-done]').count()), `${size}: today's mix has three parts, and one closed unplayed is not ticked`);
      await page.getByRole('button', { name: /Go on/ }).click();
      await page.locator('dialog[data-game]').waitFor();
      await page.evaluate(() => {
        const all = JSON.parse(localStorage.getItem('beacon:music-practice'));
        for (const id of ['game-read-five', 'game-echo']) all[id] = { best: 90, last: 90, times: (all[id]?.times ?? 0) + 1 };
        localStorage.setItem('beacon:music-practice', JSON.stringify(all));
      });
      await page.getByRole('button', { name: 'Close the game' }).click();
      await page.locator('[data-mix] li[data-done]').first().waitFor({ timeout: 3000 }).catch(() => {});
      ok((await parts.nth(0).getAttribute('data-done')) !== null && (await parts.nth(1).getAttribute('aria-current')) === 'step', `${size}: played, it is ticked, and the next part is up`);
      await page.locator('[data-mix]').scrollIntoViewIfNeeded();
      await shot('mix');
      await page.getByRole('button', { name: /Go on/ }).click();
      await sheetReady();
      ok((await box.getAttribute('aria-label')).startsWith('Practise '), `${size}: and it opens on its sheet`);
      await page.keyboard.press('Escape');
      await box.waitFor({ state: 'detached' });

      // 4. SOMEBODY'S OWN MUSIC
      await page.goto(`${BASE}/music?room=pieces`, { waitUntil: 'networkidle' });
      for (const [name, kind] of [['four-parts.musicxml', 'xml'], ['hymn-in-g.pdf', 'pdf']]) {
        await page.locator('[data-score-input]').setInputFiles(fixture(name));
        await page.locator(`[data-panel="score-view"] [data-sheet="${kind}"][data-sheet-ready]`).waitFor({ timeout: 20000 });
        await page.getByRole('button', { name: '▶ Play', exact: true }).click();
        await page.waitForTimeout(700);
        ok((await page.locator('[data-panel="score-view"] [data-sheet-line]').evaluate((el) => getComputedStyle(el).visibility)) === 'visible', `${size}: ${name} opens on its sheet, and the line follows it`);
        await page.locator('[data-panel="score-view"]').scrollIntoViewIfNeeded();
        await shot(`score-${kind}`);
        await page.getByRole('button', { name: /Practise$/ }).click();
        await sheetReady();
        // Listening: the printed notes light as they sound, and the same keys go down, in the same colours.
        await page.locator('[data-pedal="listen"]').click();
        const seen = await page.evaluate(async () => {
          let lit = 0; let agreed = 0; let most = 0;
          const start = performance.now();
          while (performance.now() - start < 7000 && agreed < 12) {
            await new Promise((r) => setTimeout(r, 60));
            const lamps = [...document.querySelectorAll('dialog [data-sheet-lights] ellipse')].filter((e) => e.style.display !== 'none').map((e) => e.getAttribute('fill').toLowerCase());
            const down = [...document.querySelectorAll('dialog [data-pkey][data-press="good"]')].map((k) => k.style.getPropertyValue('--note').trim().toLowerCase());
            if (lamps.length) lit += 1;
            most = Math.max(most, down.length);
            if (down.length && down.every((c) => lamps.includes(c))) agreed += 1;
          }
          const keys = document.querySelector('dialog [data-practice-keys] [role="group"]');
          return { lit, agreed, most, whole: keys.scrollWidth <= keys.clientWidth + 2 };
        });
        ok(seen.agreed >= 12 && seen.most >= 2 && seen.whole, `${size}: ${name}: listening, the notes light on the sheet and the same keys go down on a whole piano (${JSON.stringify(seen)})`);
        // Upright: the sheet is not wider than the phone, its rows have ink on them, and the keys keep a piano's shape.
        if (size === 'phone') {
          const up = await page.evaluate(() => {
            const paper = document.querySelector('dialog .sheet-paper');
            const box = document.querySelector('dialog [data-practice-keys]').getBoundingClientRect();
            const rows = [...document.querySelectorAll('dialog [data-sheet-rows] canvas')];
            const inked = rows.filter((c) => { const d = c.width && c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; d && i < d.length; i += 4) if (d[i] > 128 && d[i - 1] < 128) return true; return false; }).length;
            return { over: paper.scrollWidth - paper.clientWidth, keys: Math.round(box.height), rows: rows.length, inked, stop: [...document.querySelectorAll('dialog [data-pedal]')].length, candles: document.querySelectorAll('dialog .candle').length };
          });
          ok(up.over <= 2 && up.keys <= 160 && up.stop === 1 && up.candles === 0 && (kind === 'xml' || (up.rows > 1 && up.inked === up.rows)), `${size}: ${name}: upright, the whole width of the music is on the screen (${JSON.stringify(up)})`);
        }
        await shot(`listen-${kind}`);
        await page.locator('dialog button:visible', { hasText: 'Stop' }).first().click();
        await page.locator('[data-pedal="learn"]').click();
        const count = async () => page.locator('[data-mark="right"]').count();
        for (let i = 0; i < 4; i++) await want.click();
        ok((await count()) >= 3, `${size}: and it is practised on that sheet, the notes played marked on it`);
        await page.waitForTimeout(400);
        await shot(`practise-${kind}`);
        await page.keyboard.press('Escape');
        ok((await box.getAttribute('data-practice')) === 'ready', `${size}: Escape stops the music first`);
        await page.keyboard.press('Escape');
        await box.waitFor({ state: 'detached' });
        await page.locator('[data-panel="score-view"]').getByRole('button', { name: 'Close' }).click();
      }
      if (engineName === 'chromium') {
        const words = await context.newPage();
        await words.setContent('<h1>Order of service</h1>');
        const buffer = await words.pdf();
        await words.close();
        await page.locator('[data-score-input]').setInputFiles({ name: 'Bulletin.pdf', mimeType: 'application/pdf', buffer });
        await page.locator('[data-pdf-reader] canvas').first().waitFor({ timeout: 30000 });
        ok(/do not play\. No lines of music were found/.test(await page.locator('[data-pdf-note]').innerText()), `${size}: a PDF with no music in it opens as pages, and says why it does not play`);
        await page.getByRole('button', { name: 'Close the reader' }).click();
        ok(await page.locator('[data-piece-list] li').filter({ hasText: 'Bulletin' }).count() === 1, `${size}: and it is kept`);
      }

      const refused = await page.evaluate(() => window.__refused);
      ok(refused.length === 0, `${size}: the security policy refused nothing${refused.length ? ` (${refused.join(' | ')})` : ''}`);
      await page.waitForTimeout(300);
      ok((await page.evaluate(() => window.__clocks.filter((c) => c.state !== 'closed' && !c.beaconAlert).length)) === 0, `${size}: every sound clock of the room is closed`);
      ok(errors.list().length === 0, `${size}: no errors${errors.list().length ? ` (${errors.list().join(' | ').slice(0, 300)})` : ''}`);
      await context.close();
    }
  } finally {
    await browser.close();
  }
  console.log(bad ? `\nRESULT: ${bad} FAILURE(S)` : '\nRESULT: PASS');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
