// The Music room on a phone, a pad and a computer, and the Tuner's strings.
//
// The room is a place of its own, like the Study Room: the app's bars are away
// and there is a way out. Upright, the six parts are across the top; sideways,
// they stand down the left and the instrument has the rest. A phone held upright
// is offered "Turn sideways", and one on its side a small button to stand it up: each really turns
// it, or says to turn it by hand. A pad and a computer are offered neither.
//
//   node tests/e2e/the-music-room-sideways.js [port] [folder for pictures]

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { browser: engine, launchOptions, pageErrors } = require('./_playwright');
const { signIn } = require('./_looks');

const BASE = `http://localhost:${process.argv[2] || 4415}`;
const SHOTS = process.argv[3];
let failed = 0;
const ok = (good, what) => { console.log(`${good ? '  ok  ' : '  FAIL'} ${what}`); if (!good) failed += 1; };

/** Two seconds of a D string a little flat: 145.8 Hz, 12 cents under its note. */
function flatD() {
  const rate = 48000;
  const count = rate * 2;
  const b = Buffer.alloc(44 + count * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + count * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(count * 2, 40);
  for (let i = 0; i < count; i += 1) {
    const t = (2 * Math.PI * 145.8 * i) / rate;
    b.writeInt16LE(Math.round(9000 * (Math.sin(t) + 0.4 * Math.sin(2 * t))), 44 + i * 2);
  }
  return b;
}

// What does not fit. Run once in the machine's own font and once in a wide one:
// this passed here in a narrow font and spilled on GitHub's machine, and a
// phone's font is nobody's to choose.
const measure = () => {
  const wide = document.documentElement.scrollWidth - window.innerWidth;
  const tiles = [...document.querySelectorAll('.music-thing, .music-bar > button')].filter((b) => b.offsetParent !== null || getComputedStyle(b).display !== 'none').map((b) => ({ rail: Boolean(b.closest('.music-stage')), r: b.getBoundingClientRect(), over: b.scrollWidth - b.clientWidth, t: b.textContent.trim() })).filter((b) => b.r.height);
  const tight = [...document.querySelectorAll('.stage button')].filter((b) => {
    const words = document.createRange();
    words.selectNodeContents(b);
    const w = words.getBoundingClientRect();
    const r = b.getBoundingClientRect();
    return r.width && b.textContent.trim() && (w.left < r.left - 1 || w.right > r.right + 1) && getComputedStyle(b).overflow === 'visible';
  }).map((b) => b.textContent.trim());
  const out = [...document.querySelectorAll('.stage :is(button, input)')].filter((b) => {
    const r = b.getBoundingClientRect();
    const s = b.closest('.stage').getBoundingClientRect();
    return r.width > 1 && !b.closest('[style*="overflow"], .overflow-x-auto') && (r.left < s.left - 1 || r.right > s.right + 1);
  }).map((b) => b.getAttribute('aria-label') || b.textContent.trim() || b.type);
  const rail = document.querySelector('.music-stage').getBoundingClientRect();
  out.push(...tiles.filter((b) => b.rail && (b.r.left < rail.left - 1 || b.r.right > rail.right + 1)).map((b) => `${b.t} past the rail`));
  return { wide, out, tight, small: tiles.filter((b) => b.r.height < 43.5 || b.over > 1).map((b) => b.t), below: tiles.filter((b) => b.r.bottom > window.innerHeight + 1).map((b) => b.t) };
};
const WIDE_FONT = "*, *::before, *::after { font-family: 'DejaVu Sans', Verdana, sans-serif !important; }";

const DEVICES = [
  ['a phone, upright', 390, 844, true, 'phone'],
  ['a small phone on its side', 667, 331, true, 'side'],
  ['a phone on its side', 844, 390, true, 'side'],
  ['a pad, upright', 820, 1180, true, 'wide'],
  ['a pad on its side', 1180, 820, true, 'side'],
  ['a computer', 1440, 900, false, 'side'],
  ['a computer in a short window', 1100, 480, false, 'side'],
];

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'beacon-sideways-'));
  const wav = path.join(tmp, 'd.wav');
  fs.writeFileSync(wav, flatD());
  const fakeMic = engine.name() === 'chromium';
  const browser = await engine.launch({
    ...launchOptions,
    args: fakeMic ? ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${wav}`, '--autoplay-policy=no-user-gesture-required'] : [],
  });
  const walk = async ([name, width, height, touch, kind]) => {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch && engine.name() !== 'firefox' });
    if (fakeMic) await context.grantPermissions(['microphone'], { origin: BASE });
    const page = await context.newPage();
    const watch = pageErrors(page);
    await signIn(page, BASE, 'John Reyes');
    await page.goto(`${BASE}/music`, { waitUntil: 'networkidle' });
    const shown = (sel) => page.locator(sel).first().isVisible();
    ok(!(await shown('[data-app-header]')) && !(await shown('.tab-bar')) && !(await shown('[data-desktop-nav]')), `${name}: the app's bars are away`);
    ok(await shown('[data-music-leave]'), `${name}: the room has its own way out`);
    const [stand, stage] = await Promise.all(['.music-stage', '[data-music-listen]'].map((x) => page.locator(x).first().boundingBox()));
    ok(kind === 'side' ? stand.x === 0 && stage.x >= stand.width : stage.y >= stand.y + stand.height, `${name}: the parts are ${kind === 'side' ? 'down the left' : 'across the top'}, clear of the instrument`);
    ok((await shown('[data-music-turn]')) === (kind === 'phone'), `${name}: "Turn sideways" is ${kind === 'phone' ? 'offered' : 'not offered'}`);
    const onSide = touch && height <= 500;
    ok((await shown('[data-music-upright]')) === onSide, `${name}: turning upright is ${onSide ? 'offered' : 'not offered'}, though nobody pressed anything to turn it`);
    if (kind === 'phone' || onSide) {
      const [press, way, other] = onSide ? ['[data-music-upright]', 'portrait', 'landscape'] : ['[data-music-turn]', 'landscape', 'portrait'];
      const lock = (yes) => page.evaluate((can) => {
        window.turnedTo = [];
        screen.orientation.lock = (to) => { window.turnedTo.push(to); return can ? Promise.resolve() : Promise.reject(new Error('no')); };
      }, yes);
      await lock(false);
      await page.locator(press).click();
      await page.locator('.music-turn-say').waitFor({ timeout: 4000 }).catch(() => {});
      const said = page.locator('.music-turn-say');
      ok(await said.isVisible().catch(() => false) && (onSide ? /phone upright/ : /on its side/).test(await said.innerText()), `${name}: a phone that will not turn is told how to do it by hand`);
      const r = await said.boundingBox();
      ok(r && r.x >= 0 && r.y >= 0 && r.x + r.width <= width && r.y + r.height <= height, `${name}: and the words are on the screen`);
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `turn-${width}.png`) });
      await page.setViewportSize({ width: height, height: width });
      await page.waitForTimeout(300);
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(300);
      ok(!(await said.count()), `${name}: and turned by hand, the words are gone`);
      await lock(true);
      await page.locator(press).click();
      await said.waitFor({ state: 'detached', timeout: 4000 }).catch(() => {});
      const asked = await page.evaluate(() => window.turnedTo);
      ok(asked[0] === way && !asked.includes(other) && !(await said.count()), `${name}: one that will is turned ${way === 'portrait' ? 'upright' : 'on its side'} and held there (${asked})`);
    }
    ok((await page.locator('[data-music-room] h1').count()) === 1, `${name}: the page still has its heading for a screen reader`);
    for (const id of ['listen', 'learn', 'conductor', 'pieces', 'play', 'tuner']) {
      await page.locator(`[data-room="${id}"]`).click();
      await page.locator(`[data-room="${id}"][aria-current="page"]`).waitFor();
      await page.waitForTimeout(500);
      const bad = await page.evaluate(measure);
      const wideFont = await page.addStyleTag({ content: WIDE_FONT });
      await page.waitForTimeout(100);
      const wider = await page.evaluate(measure);
      await wideFont.evaluate((el) => el.remove());
      const spills = [...new Set([...wider.tight, ...wider.small, ...wider.out])];
      ok(!spills.length && wider.wide <= 1, `${name}: ${id}: and in a phone's wider font${spills.length || wider.wide > 1 ? ` (${spills}${wider.wide > 1 ? ` page ${wider.wide}px wide` : ''})` : ''}`);
      ok(!bad.tight.length, `${name}: ${id}: every button's words are inside it${bad.tight.length ? ` (${bad.tight})` : ''}`);
      ok(!bad.out.length, `${name}: ${id}: every control is inside its panel${bad.out.length ? ` (${bad.out})` : ''}`);
      ok(bad.wide <= 1 && !bad.small.length && (kind !== 'side' || !bad.below.length),
         `${name}: ${id}: nothing spills, every tile fits its name and a finger${bad.wide > 1 ? ` (${bad.wide}px wide)` : ''}${bad.small.length ? ` (${bad.small})` : ''}${bad.below.length && kind === 'side' ? ` (below: ${bad.below})` : ''}`);
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `side-${width}-${id}.png`) });
    }
    // The strings.
    await page.locator('[data-tuning="guitar"]').click();
    ok((await page.locator('[data-tuner-strings] button').count()) === 6, `${name}: a guitar has six strings to tune`);
    if (fakeMic) {
      await page.getByRole('button', { name: 'Start listening' }).click();
      await page.locator('[data-tuner-strings] [data-sounding]').waitFor({ timeout: 8000 }).catch(() => {});
      ok((await page.locator('[data-tuner-strings] [data-sounding]').getAttribute('aria-label').catch(() => '')) === 'D3 string', `${name}: the D string is known by its sound`);
      await page.waitForFunction(() => /Tighten a (hair|little)/.test(document.querySelector('[data-tuner-verdict]')?.textContent || ''), null, { timeout: 4000 }).catch(() => {});
      ok(/Tighten a (hair|little)/.test(await page.locator('[data-tuner-verdict]').innerText()), `${name}: and being flat, it is to be tightened`);
      const at = () => page.locator('[data-tuner-stripes] > div').evaluate((e) => e.style.transform);
      const a = await at(); await page.waitForTimeout(200);
      ok(a !== (await at()), `${name}: the stripes crawl while it is out`);
      ok(!(await page.locator('[data-done]').count()), `${name}: it is not ticked`);
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `side-${width}-zstrings.png`) });
      await page.getByRole('button', { name: 'Stop listening' }).click();
    }
    await page.reload({ waitUntil: 'networkidle' });
    ok((await page.locator('[data-tuning="guitar"]').getAttribute('aria-pressed')) === 'true', `${name}: the instrument is remembered`);
    {
      await page.locator('[data-music-leave]').click();
      await page.waitForFunction(() => !document.querySelector('[data-music-room]'), null, { timeout: 8000 }).catch(() => {});
      ok(!(await page.locator('[data-music-room]').count()) && (await shown('[data-app-header]')), `${name}: Leave goes back to the app, bars and all`);
    }
    { const errors = watch.list(); ok(errors.length === 0, `${name}: no errors${errors.length ? `: ${errors.slice(0, 2).join('; ')}` : ''}`); }
    await context.close();
  };
  try {
    for (let i = 0; i < DEVICES.length; i += 2) await Promise.all(DEVICES.slice(i, i + 2).map(walk));
  } finally {
    await browser.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(failed ? `\n${failed} FAILED` : '\nRESULT: PASS');
  process.exit(failed ? 1 : 0);
})();
