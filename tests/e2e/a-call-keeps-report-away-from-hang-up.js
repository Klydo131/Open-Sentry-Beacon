// A call keeps Report away from hang-up, and the call engine connects.
//
// Two halves, both on the real build. The tutorial's call is the real call
// screen with nobody on the other end: a Guide presses Video call in the
// conversation and gets a modal call screen, Report at the top in words and
// hang-up at the bottom, Esc does not end the call, and Hang up does.
// Then lib/talk/call-engine.ts runs between two connections in this browser
// with a fake camera: they connect, pictures and sound arrive both ways, the
// "camera off" message reaches the other side, and hanging up stops every
// track. No backend is involved in either half.
//
//   npm run build && node scripts/run-next.mjs start -p 4361
//   node tests/e2e/a-call-keeps-report-away-from-hang-up.js 4361

const fs = require('fs');
const path = require('path');
const ts = require('typescript');
const { chromium, launchOptions, openChat, engineName } = require('./_playwright');

const PORT = process.argv[2] || '4361';
const BASE = `http://localhost:${PORT}`;
let bad = 0;
const ok = (c, m) => { if (!c) bad++; console.log(`${c ? 'OK ' : 'BAD'} ${m}`); };

async function guideConversation(page) {
  await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1100);
  const maria = page.getByText(/Maria Santos/i).first();
  if (await maria.count()) await maria.click();
  await page.waitForTimeout(1400);
  const consent = page.getByRole('button', { name: /I understand|Continue|Got it/i });
  if (await consent.count()) await consent.first().click().catch(() => {});
  await page.goto(`${BASE}/dm`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1600);
  const card = page.locator('[data-quest="seeker-card"]').first();
  if (await card.count()) { await card.click(); await page.waitForTimeout(1600); }
  await openChat(page);
}

/** The whole name is drawn, as it is and in a font a fifth wider: phones do not share a font. */
async function nameIsWhole(page) {
  return page.locator('[data-talk-title]').first().evaluate((el) => {
    const whole = () => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1;
    const asItIs = whole();
    el.style.letterSpacing = '0.12em';
    const wider = whole();
    el.style.letterSpacing = '';
    return asItIs && wider;
  }).catch(() => false);
}

async function theTutorialCall(browser) {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 780 } })).newPage();
  await guideConversation(page);

  const menu = page.locator('[data-talk-call-menu]').first();
  ok(await menu.count() === 1, 'the conversation offers one Call button');
  if (!(await menu.count())) return;
  ok(await nameIsWhole(page), 'and the name beside it is not cut short on a phone, in its own font or a wider one');
  await menu.click();
  const video = page.locator('[data-talk-call="video"]').first();
  ok(await video.isVisible(), 'which offers a video call');
  await video.click();
  const screen = page.locator('dialog[data-call-screen]');
  await screen.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
  ok(await screen.evaluate((d) => d.open && d.matches(':modal')).catch(() => false),
     'pressing it opens the call screen as a modal dialog, so the page behind is inert');

  const report = await page.locator('[data-call-report]').boundingBox();
  const hangUp = await page.locator('[data-call-hang-up]').boundingBox();
  ok(Boolean(report && hangUp) && report.y + report.height < hangUp.y - 200,
     `Report is at the top and hang-up at the bottom, far apart (${report && hangUp ? Math.round(hangUp.y - report.y) : '?'} px)`);
  ok(/Report/.test(await page.locator('[data-call-report]').innerText()), 'Report is written in words');
  ok(/Nothing is recorded/.test(await page.locator('[data-call-kept]').innerText()), 'the screen says nothing is recorded');

  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  ok(await screen.evaluate((d) => d.open).catch(() => false), 'Esc, pressed twice, does not end the call');

  await page.locator('[data-call-report]').click();
  ok(await page.getByText('Back to the call').count() > 0, 'Report opens over the call without ending it');
  await page.locator('[data-call-report]').click();

  await page.locator('[data-call-hang-up]').click();
  await page.waitForTimeout(400);
  ok(await page.locator('dialog[data-call-screen]').count() === 0, 'Hang up closes the call screen');
}

async function theNameStaysReadableOnAComputer(browser) {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await guideConversation(page);
  const menu = page.locator('[data-talk-call-menu]').first();
  ok(await menu.count() === 1, 'on a computer the bubble offers the Call button too');
  ok(await nameIsWhole(page), 'and the person\'s name in the bubble is not cut short by it');
}

async function theEngineConnects() {
  const source = fs.readFileSync(path.join(__dirname, '../../lib/talk/call-engine.ts'), 'utf8');
  const cjs = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const js = `(() => { const exports = {}; ${cjs}; window.Engine = exports; })();`;
  const browser = await chromium.launch({
    ...launchOptions,
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
  });
  try {
    const page = await browser.newPage();
    // A blank page on localhost: secure, which the camera needs, and without
    // the app's own policy, which rightly refuses an injected script.
    await page.route(`${BASE}/call-engine-check`, (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>engine</title>' }));
    await page.goto(`${BASE}/call-engine-check`);
    await page.addScriptTag({ content: js });
    const result = await page.evaluate(async () => {
      const E = window.Engine;
      const heardByB = [];
      const a = E.newConnection([], () => {});
      const b = E.newConnection([], (s) => heardByB.push(s));
      const ma = await E.openMedia(true);
      const mb = await E.openMedia(true);
      E.addMedia(a.pc, ma); E.addMedia(b.pc, mb);
      const got = { a: null, b: null };
      a.pc.ontrack = (e) => { got.a = e.streams[0]; };
      b.pc.ontrack = (e) => { got.b = e.streams[0]; };
      await E.takeAnswer(a.pc, await E.makeAnswer(b.pc, await E.makeOffer(a.pc, true)));
      for (let i = 0; i < 150 && (a.pc.connectionState !== 'connected' || b.pc.connectionState !== 'connected'); i++) {
        await new Promise((r) => setTimeout(r, 100));
      }
      const connected = a.pc.connectionState === 'connected' && b.pc.connectionState === 'connected';
      await new Promise((r) => setTimeout(r, 1500));
      let videoBytes = 0;
      (await b.pc.getStats()).forEach((s) => { if (s.type === 'inbound-rtp' && s.kind === 'video') videoBytes += s.bytesReceived; });
      E.setSending(ma, 'video', false);
      a.tell({ camera: false, mic: true });
      await new Promise((r) => setTimeout(r, 500));
      E.stopMedia(ma); E.stopMedia(mb);
      a.pc.close(); b.pc.close();
      return {
        connected,
        kinds: [got.a, got.b].map((s) => (s ? s.getTracks().map((t) => t.kind).sort().join(',') : '')),
        videoBytes,
        cameraOffHeard: heardByB.some((s) => s.camera === false),
        stopped: [...ma.getTracks(), ...mb.getTracks()].every((t) => t.readyState === 'ended'),
      };
    });
    ok(result.connected, 'two phones connect with one offer and one answer');
    ok(result.kinds.every((k) => k === 'audio,video'), `picture and sound arrive both ways (${result.kinds.join(' / ')})`);
    ok(result.videoBytes > 10_000, `video really flows (${result.videoBytes} bytes in a second and a half)`);
    ok(result.cameraOffHeard, 'turning the camera off is told to the other phone, so it shows a face, not black');
    ok(result.stopped, 'hanging up stops every camera and microphone track');
  } finally {
    await browser.close();
  }
}

(async () => {
  const browser = await chromium.launch(launchOptions);
  try {
    await theTutorialCall(browser);
    await theNameStaysReadableOnAComputer(browser);
  } finally {
    await browser.close();
  }
  // Fake camera flags exist only in Chromium; WebKit runs the screen half.
  if (engineName === 'chromium') await theEngineConnects();
  else console.log(`(the engine half needs Chromium's fake camera; skipped on ${engineName})`);
  console.log(bad ? `\n${bad} failed.` : '\nA call keeps Report away from hang-up, and the engine connects.');
  process.exit(bad ? 1 : 0);
})();
