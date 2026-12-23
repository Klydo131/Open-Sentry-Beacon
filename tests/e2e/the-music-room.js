// The Music room, walked the way a choir member would.
//
// Asked for on 4 October 2026.. tests/the-music-room.mjs holds the arithmetic and the code's
// promises; this proves the screens do what they say, in a browser:
//
//   - everybody finds Music in their rooms, and My Files points to it
//   - the Tuner hears a 440 Hz tone as A4 in tune, follows a change of
//     concert pitch, and lets the microphone go on Stop, on leaving the
//     folder and when the phone locks; and it says little (15 October 2026.)
//   - concert pitch is heard: a choice plays its A, the starting note and the
//     dial follow it, and Listen for the A takes an instrument's A and offers it
//   - Advanced settings (5 October 2026), off until ticked: Sing the note (a
//     key tapped, a note sung, and Perfect), and under More tools the Tuner's
//     trail, drone and transposing instruments; the Conductor's clicks between beats,
//     silent beats, count-in, speed trainer and saved tempos, counted by the
//     sounds actually made; the score's transpose, loop, sound and silent
//     part; and the Play folder's keyboard, chords and beat maker
//   - the Conductor's baton moves on the beat, follows tapped tempo and a
//     change of time signature, runs silent, and closes its audio on Stop
//   - a score file opens, plays, follows your part and a change of tempo
//     while playing, is kept, and opens again after a reload; a hostile one
//     is refused in words
//   - a photo of a page becomes a clean page, is kept without the photo,
//     and is deleted with two taps
//   - a music PDF (6 October 2026) is read on the phone under the site's own
//     security policy, explains itself, is kept as itself and read again
//
// THE MICROPHONE IS FAKE, AND ONLY ON CHROMIUM: Chromium can be handed a WAV
// file to use as the microphone. WebKit cannot, so on Safari the walk checks
// only that pressing Start either listens or says plainly why it cannot.
//
// The invented sample church only. A phone and a computer.
//
//   node tests/e2e/the-music-room.js [port]
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { browser: engine, engineName, launchOptions, openRoom, pageErrors } = require('./_playwright');
const { signIn, choose } = require('./_looks');

const BASE = `http://localhost:${process.argv[2] || '4415'}`;
const FIXTURE = path.join(__dirname, '..', 'fixtures', 'music', 'four-parts.musicxml');
const HYMN = path.join(__dirname, '..', 'fixtures', 'music', 'hymn-in-g.musicxml');
const HYMN_PDF = path.join(__dirname, '..', 'fixtures', 'music', 'hymn-in-g.pdf');

let bad = 0;
// What the audio clocks were doing at the last count, said under a check that
// fails, so a failure on a machine nobody can watch says what it saw.
let clocksSaw = '';
const ok = (c, m) => {
  if (!c) bad++;
  console.log(`${c ? 'OK ' : 'BAD'} ${m}`);
  if (!c && clocksSaw) console.log(`    audio clocks not closed yet: ${clocksSaw}`);
  clocksSaw = '';
};

/** Two seconds of A 440 Hz, as a 16-bit mono WAV: the fake microphone's sound. */
function toneWav(hz, seconds = 2, rate = 44100) {
  const n = Math.round(seconds * rate);
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i += 1) buf.writeInt16LE(Math.round(Math.sin((2 * Math.PI * hz * i) / rate) * 0.5 * 32767), 44 + i * 2);
  return buf;
}

// Before any page script: count every audio clock and every microphone the
// page opens, so the walk can see that each one was closed again.
const WATCH = () => {
  window.__clocks = [];
  window.__mics = [];
  const Clock = window.AudioContext || window.webkitAudioContext;
  if (Clock) {
    const Watched = class extends Clock {
      constructor(...args) { super(...args); this.__born = performance.now(); window.__clocks.push(this); }
      // When the app asked it to close: the app's part. Closing finishes later.
      close(...args) { if (this.__shut === undefined) this.__shut = performance.now(); return super.close(...args); }
    };
    // Every tone made, so a click can be counted rather than assumed.
    window.__osc = 0;
    const make = Clock.prototype.createOscillator;
    Watched.prototype.createOscillator = function (...args) { window.__osc += 1; return make.apply(this, args); };
    window.AudioContext = Watched;
    if (window.webkitAudioContext) window.webkitAudioContext = Watched;
    // And when each tone is due on the audio clock, so a rate can be measured
    // in the music's own time: a slow machine stretches the walk's waiting,
    // never the clock the clicks are scheduled on.
    window.__oscAt = [];
    if (window.OscillatorNode) {
      const begin = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (when, ...rest) {
        window.__oscAt.push(typeof when === 'number' && when > 0 ? when : this.context.currentTime);
        return begin.call(this, when, ...rest);
      };
    }
  }
  const md = navigator.mediaDevices;
  if (md && md.getUserMedia) {
    const ask = md.getUserMedia.bind(md);
    // window.__micDelay holds the answer back, as a person reading the
    // browser's question does, so the walk can leave before it comes.
    md.getUserMedia = async (c) => {
      if (window.__micDelay) await new Promise((r) => setTimeout(r, window.__micDelay));
      const s = await ask(c); window.__mics.push(s); return s;
    };
  }
  // Refuse a Blob in IndexedDB the way WebKit does, on every engine, so a
  // store that forgets it fails here and not only on Safari (4 October 2026:
  // the room's pieces did exactly that).
  const put = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (value, key) {
    if (value instanceof Blob) throw new DOMException('A Blob cannot be stored here (as on WebKit).', 'DataCloneError');
    return put.call(this, value, key);
  };
  // about:blank has no storage, and this runs there too.
  try { localStorage.setItem('beacon-install-snoozed-until', String(Date.now() + 864000000)); } catch { /* not a page of the app */ }
};
const micsLive = (page) => page.evaluate(() => window.__mics.flatMap((s) => s.getTracks()).filter((t) => t.readyState !== 'ended').length);
// A clock counts as open until the app asks it to close. Asking is the app's
// part; the browser then finishes closing it in its own time. Safari on
// GitHub's Mac machines counted one clock too many on the phone (6 October
// 2026), and this count could not tell an app that forgot a clock from a
// browser still closing one. Now it tells them apart, and a failing check says
// which it was: "never asked to close" is the app's fault.
const clocksOpen = async (page) => {
  const { left, saw } = await page.evaluate(() => {
    const now = performance.now();
    const ago = (t) => `${((now - t) / 1000).toFixed(1)} s ago`;
    // The notification sound's clock (lib/alert-sound.ts) is opened on the
    // first tap of any page and kept, suspended, for the visit. It is not the
    // Music room's, so it is not counted here; a second one would be.
    const alert = window.__clocks.filter((c) => c.beaconAlert);
    const notShut = window.__clocks.filter((c) => c.state !== 'closed' && !c.beaconAlert);
    return {
      left: notShut.filter((c) => c.__shut === undefined).length + Math.max(0, alert.length - 1),
      saw: notShut.map((c) => `${c.state}, opened ${ago(c.__born)}, ${c.__shut === undefined ? 'never asked to close' : `asked to close ${ago(c.__shut)}`}`).join('; '),
    };
  });
  clocksSaw = saw;
  return left;
};
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const say = (page, sel) => page.locator(sel).first().innerText().catch(() => '');

/**
 * How well a drawn thing shows: its colour (`prop`, as the browser resolved it,
 * so currentColor and a look's variables are real colours here), faded by every
 * opacity it sits under, against what is painted behind it, translucent glass
 * included. `self` measures against the element's own background (a canvas).
 */
const shows = (page, sel, prop, self = false) => page.locator(sel).first().evaluate((el, [prop, self]) => {
  const rgba = (v) => {
    const n = v.match(/[\d.]+/g)?.map(Number) ?? [];
    const k = /^color\(srgb\b/.test(v) ? 255 : 1;
    return [(n[0] ?? 0) * k, (n[1] ?? 0) * k, (n[2] ?? 0) * k, n[3] ?? 1];
  };
  const layers = [];
  for (let at = self ? el : el.parentElement; at; at = at.parentElement) layers.unshift(rgba(getComputedStyle(at).backgroundColor));
  let bg = [255, 255, 255];
  for (const c of layers) bg = bg.map((v, i) => c[i] * c[3] + v * (1 - c[3]));
  const c = rgba(getComputedStyle(el)[prop]);
  let opacity = c[3];
  for (let at = el; at && at !== document.body; at = at.parentElement) opacity *= Number(getComputedStyle(at).opacity);
  const fg = bg.map((v, i) => c[i] * opacity + v * (1 - opacity));
  const lum = (x) => x.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const a = lum(fg), b = lum(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}, [prop, self]);

// The Tuner, Conductor and Pieces are fetched when first needed (the audit of
// 4 October 2026), so opening one shows "Opening" for a moment on a slow
// machine. Open the folder, then wait for what it draws, as a person would.
const FOLDER = { Tuner: '[data-music-tuner]', Conductor: '[data-music-conductor]', Pieces: '[data-music-pieces]', Listen: '[data-music-listen]', Play: '[data-music-play]' };
async function openFolder(page, name) {
  await openRoom(page, name);
  await page.locator(FOLDER[name]).first().waitFor({ timeout: 15000 }).catch(() => {});
}

/** A photo of a page lying on a desk, a little crooked, drawn in the page and returned as PNG bytes. */
async function deskPhoto(page) {
  const b64 = await page.evaluate(async () => {
    const c = document.createElement('canvas');
    c.width = 1200; c.height = 900;
    const g = c.getContext('2d');
    g.fillStyle = '#6b5b4b'; g.fillRect(0, 0, 1200, 900);
    // The paper, skewed, and darker on one side as if in shadow.
    const corners = [[260, 90], [930, 130], [960, 840], [220, 800]];
    const grad = g.createLinearGradient(220, 0, 960, 0);
    grad.addColorStop(0, '#f2efe8'); grad.addColorStop(1, '#a9a69f');
    g.fillStyle = grad;
    g.beginPath(); corners.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
    // Staves of five lines, and noteheads.
    g.strokeStyle = '#222'; g.lineWidth = 2;
    for (let s = 0; s < 6; s += 1) {
      for (let l = 0; l < 5; l += 1) {
        const y = 200 + s * 100 + l * 10;
        g.beginPath(); g.moveTo(300, y + (s * 3)); g.lineTo(890, y + 20 + s * 3); g.stroke();
      }
      g.fillStyle = '#111';
      for (let n = 0; n < 8; n += 1) { g.beginPath(); g.ellipse(340 + n * 70, 215 + s * 100 + (n % 5) * 5, 8, 6, -0.3, 0, Math.PI * 2); g.fill(); }
    }
    const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let s = '';
    for (const b of bytes) s += String.fromCharCode(b);
    return btoa(s);
  });
  return Buffer.from(b64, 'base64');
}

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'beacon-music-walk-'));
  const wav = path.join(tmp, 'a440.wav');
  fs.writeFileSync(wav, toneWav(440));
  const fakeMic = engineName === 'chromium';
  const browser = await engine.launch({
    ...launchOptions,
    args: fakeMic
      ? ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${wav}`, '--autoplay-policy=no-user-gesture-required']
      : [],
  });

  try {
    for (const [size, width, height, who] of [['phone', 390, 844, 'John Reyes'], ['computer', 1280, 900, 'Maria Santos']]) {
      const context = await browser.newContext({ viewport: { width, height }, hasTouch: size === 'phone' });
      if (fakeMic) await context.grantPermissions(['microphone'], { origin: BASE });
      await context.addInitScript(WATCH);
      const page = await context.newPage();
      const errors = pageErrors(page);
      await signIn(page, BASE, who);

      // 1. EVERYBODY FINDS IT -------------------------------------------------
      if (size === 'phone') {
        await page.goto(`${BASE}/menu`, { waitUntil: 'networkidle' });
        ok(await page.locator('a[href="/music"]').first().isVisible(), `${size}: an Explorer finds Music in the Menu`);
      } else {
        await page.goto(`${BASE}/church`, { waitUntil: 'networkidle' });
        ok(await page.locator('a[href="/music"]').first().isVisible(), `${size}: a Guide finds Music in the rooms down the left`);
      }
      await page.goto(`${BASE}/music`, { waitUntil: 'networkidle' });
      ok(/Music/.test(await say(page, '[data-music-room] h1')), `${size}: the Music room opens`);
      ok(await page.getByText('Beacon media player').first().isVisible(), `${size}: it opens on Listen, with the media player`);
      ok(await page.getByRole('button', { name: /Add music from this phone/ }).isVisible(), `${size}: music can be added from here`);
      ok((await sideways(page)) <= 1, `${size}: nothing scrolls sideways in Listen`);

      // 2. THE TUNER ----------------------------------------------------------
      await openFolder(page, 'Tuner');
      ok(await page.locator('[data-music-tuner]').isVisible(), `${size}: the Tuner folder opens`);
      ok(/A = 440 Hz/.test(await say(page, '[data-tuner-a4]')), `${size}: concert pitch starts at A 440`);
      //  (15 October 2026). Every word the
      // basic Tuner shows, counted: 245 before that day, 25 after.
      const wordsIn = async (sel) => (await say(page, sel)).split(/\s+/).filter((w) => /[A-Za-z]/.test(w)).length;
      const words = await wordsIn('[data-music-tuner]');
      ok(words <= 30, `${size}: the Tuner says little, and lets the dial speak (${words} words)`);
      await page.getByRole('button', { name: /Start listening/ }).click();
      if (fakeMic) {
        await page.waitForFunction(() => /A\s*4/.test(document.querySelector('[data-tuner-reading] p')?.textContent || ''), null, { timeout: 8000 }).catch(() => {});
        ok(/^A\s*4$/.test((await say(page, '[data-tuner-reading] p')).trim()), `${size}: a 440 Hz tone reads as A4`);
        // Read twenty times over two seconds, as a person watching would: the
        // fake microphone's file starts again every two seconds, and a tuner
        // shows the seam for a moment the way it would show a breath.
        const heard = [];
        for (let i = 0; i < 20; i += 1) { heard.push((await say(page, '[data-tuner-verdict]')).trim()); await page.waitForTimeout(100); }
        const steady = heard.filter((v) => /In tune/.test(v)).length;
        ok(steady >= 15, `${size}: and as in tune (${steady} of 20 readings${steady < 20 ? `; otherwise ${[...new Set(heard.filter((v) => !/In tune/.test(v)))].join(', ')}` : ''})`);
        // Counted, not 'visible': a marker standing upright on the dial has no width.
        ok((await page.locator('[data-tuner-needle]').count()) === 1, `${size}: the marker is drawn on the dial`);
        // A choir tuned to A 445 hears the same tone as flat. Concert pitch is
        // one line until it is opened.
        await page.locator('[data-pitch-toggle]').click();
        for (let i = 0; i < 5; i += 1) await page.getByRole('button', { name: '1 Hz higher' }).click();
        await page.waitForTimeout(600);
        ok(/A = 445 Hz/.test(await say(page, '[data-tuner-a4]')) && /♭ \d+/.test(await say(page, '[data-tuner-verdict]')),
           `${size}: at A 445 the same tone reads flat (${(await say(page, '[data-tuner-verdict]')).trim()})`);
        await page.reload({ waitUntil: 'networkidle' });
        await openFolder(page, 'Tuner');
        ok(/A = 445 Hz/.test(await say(page, '[data-tuner-a4]')), `${size}: the chosen concert pitch is remembered on the phone`);
        await page.locator('[data-pitch-toggle]').click();
        await page.locator('[data-pitch-choice="440"]').click();
        // That choice plays its A; let it finish before counting audio clocks.
        await page.waitForTimeout(1300);
        // Stop lets the microphone go.
        await page.getByRole('button', { name: /Start listening/ }).click();
        await page.waitForTimeout(800);
        ok((await micsLive(page)) === 1, `${size}: listening holds one microphone`);
        await page.getByRole('button', { name: /Stop listening/ }).click();
        await page.waitForTimeout(200);
        ok((await micsLive(page)) === 0 && (await clocksOpen(page)) === 0, `${size}: Stop lets the microphone and its audio go`);
        // Leaving the folder does too.
        await page.getByRole('button', { name: /Start listening/ }).click();
        await page.waitForTimeout(800);
        await openFolder(page, 'Conductor');
        await page.waitForTimeout(200);
        ok((await micsLive(page)) === 0, `${size}: leaving the Tuner lets the microphone go`);
        // And the phone locking.
        await openFolder(page, 'Tuner');
        await page.getByRole('button', { name: /Start listening/ }).click();
        await page.waitForTimeout(800);
        await page.evaluate(() => {
          Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
          document.dispatchEvent(new Event('visibilitychange'));
        });
        await page.waitForTimeout(200);
        ok((await micsLive(page)) === 0, `${size}: the phone locking lets the microphone go`);
        await page.evaluate(() => { delete document.hidden; });
        // Left while the browser was still asking: the answer arrives after,
        // and the microphone must not start listening behind the person's back.
        await page.reload({ waitUntil: 'networkidle' });
        await openFolder(page, 'Tuner');
        await page.evaluate(() => { window.__micDelay = 1200; });
        await page.getByRole('button', { name: /Start listening/ }).click();
        await page.waitForTimeout(150);
        await openFolder(page, 'Conductor');
        await page.waitForTimeout(1700);
        ok((await page.evaluate(() => window.__mics.length)) === 1 && (await micsLive(page)) === 0,
           `${size}: a microphone allowed after leaving the Tuner is let go at once`);
        await page.evaluate(() => { window.__micDelay = 0; });
        await openFolder(page, 'Tuner');
      } else {
        await page.waitForTimeout(1500);
        const listening = await page.getByRole('button', { name: /Stop listening/ }).isVisible();
        const said = await page.locator('[data-music-tuner] [role="alert"]').isVisible();
        ok(listening || said, `${size}: Start either listens or says why it cannot (${engineName} has no fake microphone)`);
        if (listening) await page.getByRole('button', { name: /Stop listening/ }).click();
      }
      // CONCERT PITCH YOU CAN HEAR (asked for on 4 October 2026.).
      if (!(await page.locator('[data-pitch-choice="440"]').isVisible())) await page.locator('[data-pitch-toggle]').click();
      ok(/A = 440 Hz/.test(await say(page, '[data-tuner-a4]')) && (await page.locator('[data-pitch-choice="440"]').getAttribute('aria-pressed')) === 'true',
         `${size}: concert pitch is back at 440, the standard`);
      await page.locator('[data-pitch-choice="442"]').click();
      // Waited for, not looked at once: on Safari on GitHub's Mac machines the
      // status took longer than a fixed 150 ms to appear (run of 5 October 2026).
      const pitchNow = () => page.locator('[data-pitch-now]').first().textContent().then((t) => (t || '').trim()).catch(() => '');
      await page.waitForFunction(() => /A at 442 Hz/.test(document.querySelector('[data-pitch-now]')?.textContent || ''), null, { timeout: 4000 }).catch(() => {});
      ok(/A at 442 Hz/.test(await pitchNow()), `${size}: choosing 442 plays its A (${(await pitchNow()) || 'nothing'})`);
      ok(/A = 442 Hz/.test(await say(page, '[data-tuner-a4]')) && (await page.locator('[data-pitch-choice="442"]').getAttribute('aria-pressed')) === 'true',
         `${size}: and 442 is shown as chosen`);
      ok(/8 cents higher/.test(await say(page, '[data-pitch-words]')), `${size}: and it says what it does, in a line (${(await say(page, '[data-pitch-words]')).trim()})`);
      ok(/262\.8 Hz/.test(await page.locator('[data-pipe-note]').getAttribute('title')),
         `${size}: the starting note follows it (${await page.locator('[data-pipe-note]').getAttribute('title')})`);
      ok(/A = 442/.test(await say(page, '[data-tuner-against]')), `${size}: and the dial says what it measures against`);
      await page.waitForTimeout(1000);
      await page.getByRole('button', { name: /Hear A/ }).click();
      await page.waitForTimeout(400);
      ok(/A at 442 Hz/.test(await pitchNow()), `${size}: Hear A plays your A (${await pitchNow()})`);
      await page.waitForTimeout(1900);
      ok(!(await pitchNow()) && (await clocksOpen(page)) === 0, `${size}: and goes quiet by itself, closing its audio`);
      // Matching an instrument: the fake microphone holds an A at 440.
      if (fakeMic) {
        await page.getByRole('button', { name: /Listen for the A/ }).click();
        await page.waitForFunction(() => /Heard 4/.test(document.querySelector('[data-pitch-heard]')?.textContent || ''), null, { timeout: 9000 }).catch(() => {});
        const heard = (await say(page, '[data-pitch-heard]')).trim();
        ok(/Heard 4(39\.\d|40\.\d) Hz/.test(heard), `${size}: Listen for the A hears the instrument's A (${heard || 'nothing'})`);
        ok((await micsLive(page)) === 0, `${size}: and lets the microphone go once it has heard it`);
        // The pretend microphone's 440 is measured within half a hertz either
        // side, and 440.5 rounds to 441: whichever whole hertz is offered is
        // the one used. (A run on 15 October 2026 heard 440.5 and offered 441.)
        const use = page.getByRole('button', { name: /^Use 4(39|40|41) Hz$/ });
        const offered = ((await use.textContent().catch(() => '')) || '').match(/4\d\d/)?.[0] ?? '440';
        await use.click();
        ok(new RegExp(`A = ${offered} Hz`).test(await say(page, '[data-tuner-a4]')) && new RegExp(`A = ${offered} Hz`).test(await say(page, '[data-pitch-heard]')),
           `${size}: Use ${offered} Hz makes it the concert pitch`);
        if (offered !== '440') { await page.waitForTimeout(900); await page.locator('[data-pitch-choice="440"]').click(); }
        await page.waitForTimeout(1200);
      } else {
        await page.getByRole('button', { name: /Listen for the A/ }).click();
        await page.waitForTimeout(1500);
        const listening = await page.getByRole('button', { name: /Stop listening for the A/ }).isVisible();
        const said = await page.locator('[data-music-tuner] [role="alert"]').isVisible();
        ok(listening || said, `${size}: Listen for the A either listens or says why it cannot (${engineName} has no fake microphone)`);
        if (listening) await page.getByRole('button', { name: /Stop listening for the A/ }).click();
        await page.locator('[data-pitch-choice="440"]').click();
        await page.waitForTimeout(1200);
      }
      // THE TUNER'S ADVANCED SETTINGS: off until ticked.
      ok(!(await page.locator('[data-tuner-trail]').count()) && !(await page.locator('[data-sing]').count()), `${size}: the Tuner is simple until Advanced is ticked`);
      if ((await page.locator('[data-pitch-toggle]').getAttribute('aria-expanded')) === 'true') await page.locator('[data-pitch-toggle]').click();
      await page.locator('#music-advanced-tuner').check();
      //  (15 October 2026).
      const keys = await page.locator('[data-sing-keys] button').count();
      ok(keys === (size === 'phone' ? 12 : 24) && /Tap a note/.test(await say(page, '[data-sing-live]')),
         `${size}: Advanced opens Sing the note, a keyboard of ${keys} keys to tap`);
      // With Advanced open (concert pitch closed): 542 words before 15 October
      // 2026, when every setting was open and explained, and 45 after.
      // The letters on the keys for typing are not words to read.
      const typing = await page.locator('[data-music-tuner] .key-hint').evaluateAll((els) => els
        .filter((e) => getComputedStyle(e).display !== 'none' && /[A-Za-z]/.test(e.textContent || '')).length);
      // Nor is a note saying why the microphone could not open: a browser with
      // no microphone (WebKit here) must say so, and the safari run of 15
      // October 2026 counted it (62). The count is of the Tuner's own words.
      const micRefused = await page.locator('[data-music-tuner] [role="alert"]').evaluateAll((els) => els
        .reduce((n, e) => n + (e.textContent || '').split(/\s+/).filter((w) => /[A-Za-z]/.test(w)).length, 0));
      const advancedWords = (await wordsIn('[data-music-tuner]')) - typing - micRefused;
      ok(advancedWords <= 60, `${size}: and Advanced says little too (${advancedWords} words)`);
      // EVERY DEVICE (15 October 2026.). A phone shows an octave
      // to tap; a computer two, with the letter that plays each key, and a
      // note can be typed: H is A.
      const octaves = await page.locator('[data-sing]').getAttribute('data-sing-octaves');
      const lettersShown = await page.locator('[data-sing-keys] .key-hint').first().evaluate((el) => getComputedStyle(el).display !== 'none');
      if (size === 'phone') {
        ok(octaves === '1' && !lettersShown, `${size}: one octave to tap, and no letters on the keys (a touch screen has nothing to type)`);
      } else {
        ok(octaves === '2' && lettersShown && (await page.locator('[data-sing-keys] button').count()) === 24,
           `${size}: two octaves, each key showing the letter that plays it (octaves ${octaves})`);
        await page.keyboard.press('KeyZ');
        ok(/Octaves 3 and 4/.test(await say(page, '[data-sing-octave]')), `${size}: Z moves the keyboard down an octave (${(await say(page, '[data-sing-octave]')).trim()})`);
        await page.keyboard.press('KeyX');
      }
      if (fakeMic) {
        if (size === 'phone') await page.locator('[data-sing-keys]').getByRole('button', { name: 'A4', exact: true }).click();
        else {
          // Typed straight after ticking Advanced: the tick box still has the focus.
          await page.keyboard.press('KeyH');
          const typedKey = await page.locator('[data-sing-keys] [aria-pressed="true"]').first().getAttribute('aria-label', { timeout: 3000 }).catch(() => 'nothing');
          ok(typedKey === 'A4', `${size}: H typed chooses A4 (${typedKey})`);
        }
        await page.locator('[data-sing-verdict="perfect"],[data-sing-verdict="close"],[data-sing-verdict="off"]').first().waitFor({ timeout: 10000 }).catch(() => {});
        ok((await page.locator('[data-sing-verdict]').getAttribute('data-sing-verdict')) === 'perfect',
           `${size}: A4 tapped and an A at 440 heard: ${(await say(page, '[data-sing-live]')).replace(/\s+/g, ' ').trim()}`);
        // Only there while a note is chosen; a failure above leaves none to press.
        const stopSinging = page.locator('[data-sing]').getByRole('button', { name: 'Stop', exact: true });
        if (await stopSinging.count()) await stopSinging.click();
        await page.waitForTimeout(300);
        ok((await micsLive(page)) === 0, `${size}: Stop lets the microphone go`);
      }
      ok(!(await page.locator('[data-tuner-trail]').count()), `${size}: the trail, drone and instrument wait under More tools`);
      await page.locator('[data-tuner-more]').click();
      ok(await page.locator('[data-tuner-trail]').isVisible() && await page.locator('[data-tuner-drone]').isVisible() && await page.locator('[data-tuner-instrument]').isVisible(),
         `${size}: More tools opens the trail, the drone and the instrument`);
      // "It's too small to see" (14 October 2026): the trail fitted up to three
      // octaves into the chart, and a phone printed the notes' names over each
      // other. One octave now, and every row tall enough for its name.
      const rowPx = Number(await page.locator('[data-tuner-trail] canvas').getAttribute('data-row-px'));
      ok(rowPx >= 18, `${size}: each note on the trail has a row tall enough to read its name (${rowPx}px)`);
      await page.getByRole('button', { name: /Start the drone/ }).click();
      await page.waitForTimeout(300);
      ok((await clocksOpen(page)) === 1 && await page.getByRole('button', { name: /Stop the drone/ }).isVisible(), `${size}: the drone sounds`);
      await page.getByRole('button', { name: /Stop the drone/ }).click();
      await page.waitForTimeout(600);
      ok((await clocksOpen(page)) === 0, `${size}: and stops, closing its audio`);
      if (fakeMic) {
        await page.locator('#tuner-instrument').selectOption('Bb');
        await page.getByRole('button', { name: /Start listening/ }).click();
        await page.waitForFunction(() => /B\s*4/.test(document.querySelector('[data-tuner-reading] p')?.textContent || ''), null, { timeout: 8000 }).catch(() => {});
        ok(/^B\s*4$/.test((await say(page, '[data-tuner-reading] p')).trim()) && /Sounds as A4/.test(await say(page, '[data-tuner-sounds]')),
           `${size}: for a B♭ clarinet, a concert A reads as B (${(await say(page, '[data-tuner-reading] p')).trim()}; ${(await say(page, '[data-tuner-sounds]')).trim()})`);
        await page.waitForTimeout(600);
        const inked = await page.locator('[data-tuner-trail] canvas').evaluate((c) => {
          const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
          let n = 0;
          for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i + 1] > d[i] + 60) n += 1;
          return n;
        });
        ok(inked > 30, `${size}: the trail draws the voice (${inked} pixels of line)`);
        await page.getByRole('button', { name: /Stop listening/ }).click();
        await page.locator('#tuner-instrument').selectOption('C');
      }
      // On a wide screen everything is side by side, so nothing is scrolled to:
      // with Advanced, Sing the note beside the dial; without, the settings.
      const beside = async (a, b) => {
        const x = await page.locator(a).first().boundingBox();
        const y = await page.locator(b).first().boundingBox();
        return x && y && y.x >= x.x + x.width - 2 && Math.abs(y.y - x.y) < 160;
      };
      if (size === 'computer') {
        //  (15 October 2026),
        // on a window the owner's screenshots measure at about 1300 x 615. The
        // sample's banner is 46px the live app does not have: 661 here.
        await page.setViewportSize({ width: 1300, height: 661 });
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(400);
        const deskTab = await page.locator('[data-desk-tab]').isVisible();
        const keys = await page.locator('[data-sing-keys] button').count();
        const now = await page.locator('[data-sing-now]').boundingBox();
        const ends = now ? Math.round(now.y + now.height) : null;
        ok(!deskTab && keys === 24 && await beside('.tuner-main', '[data-sing]') && ends !== null && ends <= 661,
           `${size}, 1300 x 615: the desk is put away, and the dial, both octaves and the grade are on the first screen (desk tab ${deskTab}, ${keys} keys, the grade ends at ${ends}px of 661)`);
        await page.setViewportSize({ width: 1680, height: 1050 });
        await page.waitForTimeout(400);
        ok(await beside('.tuner-main', '[data-sing]'), `${size}, wide: Sing the note sits beside the dial`);
        ok(!(await page.locator('[data-desk-tab]').isVisible()), `${size}, 1680 wide: the room keeps the whole width`);
      }
      await page.locator('#music-advanced-tuner').uncheck();
      if (size === 'computer') {
        await page.waitForTimeout(300);
        const settings = await page.locator('[data-pitch-pipe]').boundingBox();
        ok(settings && settings.y + settings.height <= page.viewportSize().height, `${size}, wide: without Advanced, the dial and its settings are on one screen`);
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(300);
      }
      ok(!(await page.locator('[data-tuner-trail]').count()), `${size}: unticked, the Tuner is simple again`);
      await page.waitForTimeout(300);
      // The pitch pipe sounds and goes quiet by itself.
      await page.getByRole('button', { name: /Play C4/ }).click();
      ok(await page.locator('[data-pitch-pipe]').getByRole('button', { name: 'Stop', exact: true }).isVisible(), `${size}: the starting note sounds`);
      await page.waitForTimeout(2800);
      ok(await page.getByRole('button', { name: /Play C4/ }).isVisible() && (await clocksOpen(page)) === 0,
         `${size}: and stops by itself, closing its audio`);
      ok((await sideways(page)) <= 1, `${size}: nothing scrolls sideways in the Tuner`);

      // 3. THE CONDUCTOR ------------------------------------------------------
      await openFolder(page, 'Conductor');
      const hand = page.locator('[data-baton-hand]');
      ok(/80/.test(await say(page, '[data-tempo]')) && (await page.locator('[data-baton] circle').count()) === 5,
         `${size}: the Conductor starts at 80 in 4/4 (four beats and the hand)`);
      await page.getByRole('button', { name: '▶ Start' }).click();
      await page.waitForTimeout(900);
      const a = await hand.evaluate((el) => `${el.getAttribute('cx')},${el.getAttribute('cy')}`);
      // The baton follows the audio clock, which some machines are slow to start.
      let b = a;
      for (let i = 0; i < 20 && b === a; i++) {
        await page.waitForTimeout(170);
        b = await hand.evaluate((el) => `${el.getAttribute('cx')},${el.getAttribute('cy')}`);
      }
      ok(a !== b, `${size}: the baton moves (${a} then ${b})`);
      // The hand's curves, or straight lines: the dot keeps to whichever is drawn.
      for (const [name, way] of [['Straight', 'straight'], ['Hand', 'hand']]) {
        await page.getByRole('button', { name, exact: true }).click();
        const off = await page.evaluate(async () => {
          let worst = 0;
          for (let i = 0; i < 12; i++) {
            await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 60)));
            const dot = document.querySelector('[data-baton-hand]');
            const at = [Number(dot.getAttribute('cx')), Number(dot.getAttribute('cy'))];
            let near = Infinity;
            for (const p of document.querySelectorAll('[data-hand-path]')) for (let k = 0; k <= 60; k++) { const q = p.getPointAtLength((p.getTotalLength() * k) / 60); near = Math.min(near, Math.hypot(q.x - at[0], q.y - at[1])); }
            worst = Math.max(worst, near);
          }
          return worst;
        });
        ok(off < 1.5 && (await page.locator(`[data-hand-path="${way}"]`).count()) === 4, `${size}: ${name}: the dot keeps to its line (${off.toFixed(2)})`);
      }
      ok(await page.locator('[data-baton] circle[data-lit]').count() === 1, `${size}: the beat it is on is lit`);
      // Tap the beat five times, and check the tempo against when the taps
      // actually landed, not against the half second the walk meant: on a
      // busy CI machine a click can arrive hundreds of milliseconds late
      // (Safari's runner read 63 for taps meant as 120, 4 October 2026).
      // The arithmetic of tap tempo is held by tests/the-music-room.mjs;
      // this holds the wiring.
      await page.evaluate(() => {
        window.__tapsAt = [];
        document.addEventListener('click', (e) => {
          if (e.target instanceof Element && e.target.closest('button')?.textContent?.includes('Tap the beat')) window.__tapsAt.push(performance.now());
        }, true);
      });
      const tempoBefore = Number((await say(page, '[data-tempo]')).trim());
      // The rule in lib/music/beat.ts: a pause over two seconds starts a new
      // count; the last four gaps are averaged; 30 to 240; and a lone tap
      // after a pause leaves the tempo as it was. On a slow runner a tap can
      // land more than two seconds after the one before (Safari's runner did,
      // 6 October 2026), so the walk taps again until two land together.
      const landed = () => page.evaluate((start) => {
        let kept = [];
        let bpm = start;
        let counted = false;
        for (const at of window.__tapsAt) {
          if (kept.length && at - kept[kept.length - 1] > 2000) kept = [];
          kept = [...kept, at].slice(-5);
          if (kept.length < 2) continue;
          const gaps = kept.slice(1).map((t, i) => t - kept[i]);
          bpm = Math.min(240, Math.max(30, Math.round(60000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length))));
          counted = true;
        }
        return { bpm, counted };
      }, tempoBefore);
      let expected = { bpm: tempoBefore, counted: false };
      for (let round = 0; round < 3 && !expected.counted; round += 1) {
        for (let i = 0; i < 5; i += 1) { await page.getByRole('button', { name: /Tap the beat/ }).click(); await page.waitForTimeout(500); }
        expected = await landed();
      }
      const tapped = Number((await say(page, '[data-tempo]')).trim());
      ok(expected.counted && Math.abs(tapped - expected.bpm) <= 1, `${size}: the tempo follows the taps (${tapped}, from taps that landed at ${expected.counted ? expected.bpm : 'no two together'} a minute)`);
      await page.getByRole('button', { name: '3/4' }).click();
      ok((await page.locator('[data-baton] circle').count()) === 4, `${size}: 3/4 draws three beats`);
      await page.locator('#conductor-sound').uncheck();
      await page.waitForTimeout(600);
      const c = await hand.evaluate((el) => `${el.getAttribute('cx')},${el.getAttribute('cy')}`);
      await page.waitForTimeout(170);
      const d = await hand.evaluate((el) => `${el.getAttribute('cx')},${el.getAttribute('cy')}`);
      ok(c !== d, `${size}: silent, the baton still keeps time`);
      await page.getByRole('button', { name: '■ Stop' }).click();
      await page.waitForTimeout(200);
      ok((await clocksOpen(page)) === 0, `${size}: Stop closes the conductor's audio`);
      ok((await sideways(page)) <= 1, `${size}: nothing scrolls sideways in the Conductor`);

      // 3b. THE CONDUCTOR'S ADVANCED SETTINGS, heard: each tone the page makes is counted.
      await page.locator('#conductor-sound').check();
      await page.getByRole('button', { name: '4/4' }).click();
      await page.locator('#conductor-tempo').fill('120');
      await page.locator('#music-advanced-conductor').check();
      ok(await page.locator('[data-conductor-subdivision]').isVisible(), `${size}: Advanced opens the Conductor's extra settings`);
      const tones = async (ms) => {
        await page.evaluate(() => { window.__osc = 0; window.__oscAt = []; });
        await page.getByRole('button', { name: '▶ Start' }).click();
        await page.waitForTimeout(ms);
        await page.getByRole('button', { name: '■ Stop' }).click();
        await page.waitForTimeout(150);
        return page.evaluate(() => window.__osc);
      };
      // Clicks a second, on the audio clock: from the first click due to the
      // last, however long the walk took to press Stop.
      const perSecond = () => page.evaluate(() => {
        const at = [...new Set(window.__oscAt.map((t) => Math.round(t * 1000)))].sort((a, b) => a - b);
        return at.length < 3 ? 0 : Math.round(((at.length - 1) / ((at[at.length - 1] - at[0]) / 1000)) * 100) / 100;
      });
      const plain = await tones(2000);
      const plainRate = await perSecond();
      await page.getByRole('button', { name: '2 to a beat' }).click();
      await tones(2000);
      const halvesRate = await perSecond();
      ok(plain >= 3 && Math.abs(plainRate - 2) <= 0.2 && Math.abs(halvesRate - 4) <= 0.4,
         `${size}: two clicks to a beat doubles the clicks (at 120: ${plainRate} a second, then ${halvesRate})`);
      await page.getByRole('button', { name: 'Beats only' }).click();
      for (const n of [2, 3, 4]) await page.getByRole('button', { name: new RegExp(`^Beat ${n}: Normal`) }).click();
      const firstOnly = await tones(2000);
      ok(firstOnly <= Math.ceil(plain / 4) + 1, `${size}: silent beats make no sound (${firstOnly} clicks where there were ${plain})`);
      for (const n of [2, 3, 4]) {
        await page.getByRole('button', { name: new RegExp(`^Beat ${n}: Silent`) }).click();
        await page.getByRole('button', { name: new RegExp(`^Beat ${n}: Loud`) }).click();
      }
      await page.locator('#conductor-count-in').check();
      const counted = await tones(3200);
      ok(counted >= 3 && counted <= 5, `${size}: count-in sounds one bar, then the hand alone (${counted} clicks in 3.2 seconds at 120)`);
      await page.locator('#conductor-count-in').uncheck();
      await page.locator('#conductor-trainer').check();
      for (let i = 0; i < 3; i += 1) await page.getByRole('button', { name: 'Less: Every' }).click();
      await page.getByRole('button', { name: '▶ Start' }).click();
      await page.waitForTimeout(4400);
      const trained = Number((await say(page, '[data-tempo]')).trim());
      await page.getByRole('button', { name: '■ Stop' }).click();
      ok(trained >= 122, `${size}: the speed trainer gets faster bar by bar (120, then ${trained})`);
      await page.locator('#conductor-trainer').uncheck();
      const keptBpm = (await say(page, '[data-tempo]')).trim();
      await page.locator('#conductor-tempo-name').fill('Hymn 100');
      await page.getByRole('button', { name: /^Save \d+ in/ }).click();
      ok((await page.locator('[data-saved-tempo]').filter({ hasText: 'Hymn 100' }).count()) === 1, `${size}: a tempo is saved with its name`);
      await page.locator('#conductor-tempo').fill('70');
      await page.locator('[data-saved-tempo]').filter({ hasText: 'Hymn 100' }).click();
      ok((await say(page, '[data-tempo]')).trim() === keptBpm, `${size}: and one tap brings it back (${keptBpm})`);
      await page.reload({ waitUntil: 'networkidle' });
      await openFolder(page, 'Conductor');
      ok(await page.locator('#music-advanced-conductor').isChecked() && (await page.locator('[data-saved-tempo]').filter({ hasText: 'Hymn 100' }).count()) === 1,
         `${size}: Advanced and the saved tempo are remembered on the phone`);
      await page.locator('#music-advanced-conductor').uncheck();
      ok(!(await page.locator('[data-conductor-subdivision]').count()), `${size}: unticked, the Conductor is simple again`);
      ok((await clocksOpen(page)) === 0 && (await sideways(page)) <= 1, `${size}: nothing left sounding, nothing sideways`);

      // 4. PIECES: a score file ----------------------------------------------
      await openFolder(page, 'Pieces');
      await page.locator('[data-score-input]').setInputFiles(FIXTURE);
      await page.locator('[data-panel="score-view"]').waitFor({ timeout: 8000 }).catch(() => {});
      const refused = await page.locator('[data-music-pieces] [role="alert"]').innerText().catch(() => '');
      ok(/Sing, my soul/.test(await say(page, '[data-score-title]')), `${size}: a MusicXML score opens with its own title${refused ? ` (it said: ${refused})` : ''}`);
      // It opens on its sheet (22 December 2026; tests/e2e/practice.js walks that). The strip is a tap away.
      await page.getByRole('button', { name: 'Note strip' }).click();
      // The parts to sing and mix; About this piece lists them again, and is not counted.
      const parts = await page.locator('[data-panel="score-view"] li').evaluateAll((els) => els.filter((e) => !e.closest('[data-piece-explained]')).length);
      ok(parts === 4, `${size}: every part is listed (${parts})`);
      ok(/96/.test(await say(page, '[data-score-tempo]')), `${size}: at the tempo the score asks for`);
      await page.getByRole('button', { name: '▶ Play' }).click();
      await page.waitForTimeout(700);
      ok(await page.locator('[data-playhead]').getAttribute('visibility') === 'visible', `${size}: it plays, and the playhead moves`);
      await page.locator('#score-mine').selectOption({ index: 1 });
      const mineId = await page.locator('#score-mine').inputValue();
      ok(await page.locator(`[data-line="${mineId}"][data-mine]`).count() === 1, `${size}: your part is drawn apart from the rest`);
      await page.getByRole('button', { name: '+ 5' }).click();
      await page.waitForTimeout(300);
      ok(/101/.test(await say(page, '[data-score-tempo]')) && await page.locator('[data-panel="score-view"]').getByRole('button', { name: '■ Stop' }).isVisible(),
         `${size}: the tempo changes while it keeps playing`);
      await page.locator('[data-panel="score-view"]').getByRole('button', { name: '■ Stop' }).click();
      await page.waitForTimeout(200);
      ok((await clocksOpen(page)) === 0, `${size}: Stop closes the score's audio`);
      // THE SCORE'S ADVANCED SETTINGS.
      await page.locator('#music-advanced-pieces').check();
      ok(await page.locator('[data-score-advanced]').isVisible(), `${size}: Advanced opens transpose, loop, sound and singing your part`);
      await page.getByRole('button', { name: 'Up a semitone' }).click();
      await page.getByRole('button', { name: 'Up a semitone' }).click();
      ok(/\+2 semitones/.test(await say(page, '[data-score-transpose]')), `${size}: the music moves up two semitones`);
      await page.locator('#score-loop').check();
      await page.locator('#score-loop-from').fill('1');
      await page.locator('#score-loop-to').fill('2');
      ok(/Looping beats 1 to 2, up 2 semitones/.test(await say(page, '[data-score-playing-as]')), `${size}: it says what it will play (${(await say(page, '[data-score-playing-as]')).trim()})`);
      await page.getByRole('button', { name: '▶ Play' }).click();
      await page.waitForTimeout(2600);
      const at = Number(await page.locator('[data-playhead]').getAttribute('x1'));
      ok(at >= 10 && at <= 10 + 2 * 28 + 3, `${size}: the loop keeps playing beats 1 and 2 (the playhead is at ${Math.round(at)})`);
      await page.locator('#score-sound').selectOption('organ');
      ok(await page.locator('[data-panel="score-view"]').getByRole('button', { name: '■ Stop' }).isVisible(), `${size}: a new sound carries on playing`);
      await page.locator('[data-panel="score-view"]').getByRole('button', { name: '■ Stop' }).click();
      await page.locator('#score-sing-mine').check();
      ok((await page.locator(`[data-line="${mineId}"]`).getAttribute('opacity')) === '0.25', `${size}: I sing my part silences it`);
      await page.locator('#score-sing-mine').uncheck();
      await page.locator('#music-advanced-pieces').uncheck();
      await page.locator('#music-advanced-pieces').check();
      ok(/As written/.test(await say(page, '[data-score-transpose]')) && !(await page.locator('#score-loop').isChecked()),
         `${size}: unticking Advanced plays the score as written again`);
      await page.locator('#music-advanced-pieces').uncheck();
      await page.waitForTimeout(200);
      ok((await clocksOpen(page)) === 0, `${size}: and nothing is left sounding`);
      await page.locator('#score-from').fill('3');
      ok(/beat 4/.test(await page.locator('[data-panel="score-view"]').getByRole('button', { name: /Play/ }).innerText()),
         `${size}: the start beat can be chosen without tapping the notes`);
      ok((await sideways(page)) <= 1, `${size}: the score fits; only its strip of notes scrolls`);
      await page.locator('[data-panel="score-view"]').getByRole('button', { name: 'Close' }).click();
      ok(/Sing, my soul/.test(await say(page, '[data-piece-list]')), `${size}: the score is kept in Pieces`);
      await page.reload({ waitUntil: 'networkidle' });
      await openFolder(page, 'Pieces');
      ok(/Sing, my soul/.test(await say(page, '[data-piece-list]')), `${size}: and is still there after a reload`);
      await page.locator('[data-piece-list] li').filter({ hasText: 'Sing, my soul' }).getByRole('button', { name: 'Open' }).click();
      await page.locator('[data-panel="score-view"]').waitFor({ timeout: 5000 }).catch(() => {});
      ok(await page.locator('[data-panel="score-view"]').isVisible(), `${size}: it opens again from the list`);
      await page.locator('[data-panel="score-view"]').getByRole('button', { name: 'Close' }).click();

      // A file built to attack an XML reader is refused in words.
      await page.locator('[data-score-input]').setInputFiles({
        name: 'trap.musicxml',
        mimeType: 'application/xml',
        buffer: Buffer.from('<?xml version="1.0"?><!DOCTYPE s [<!ENTITY a "aaaaaaaa"><!ENTITY b "&a;&a;&a;&a;">]><score-partwise><part-list/></score-partwise>'),
      });
      // Waited for: a fixed 600 ms was not always enough on Safari's runners.
      await page.locator('[data-music-pieces] [role="alert"]').waitFor({ timeout: 6000 }).catch(() => {});
      ok(await page.locator('[data-music-pieces] [role="alert"]').isVisible(), `${size}: a booby-trapped score is refused, and says so`);
      ok((await page.locator('[data-piece-list] li').count()) === 1, `${size}: and nothing is kept from it`);

      // 5. PIECES: a photo of a page ----------------------------------------
      await page.getByRole('button', { name: /Scan a page/ }).click();
      await page.locator('[data-scan-input]').setInputFiles({ name: 'page.png', mimeType: 'image/png', buffer: await deskPhoto(page) });
      await page.locator('[data-corner="0"]').waitFor({ timeout: 8000 }).catch(() => {});
      ok((await page.locator('[data-corner]').count()) === 4, `${size}: the photo opens with four dots to put on the corners`);
      const paper = [[260, 90], [930, 130], [960, 840], [220, 800]];
      const dots = () => page.locator('[data-corner]').evaluateAll((els) => els.map((el) => [Number(el.getAttribute('cx')), Number(el.getAttribute('cy'))]));
      const off = (got) => Math.max(...got.map(([x, y], i) => Math.hypot(x - paper[i][0], y - paper[i][1])));
      const found = await dots();
      ok(off(found) < 14, `${size}: and it found the paper's corners by itself (${found.map((p) => p.map(Math.round).join(',')).join(' ')})`);
      // A dot is a button and the arrows move it, for anybody not dragging.
      if (size === 'computer') {
        // Put back to the edges, then dragged onto the paper's corners.
        await page.getByRole('button', { name: 'Reset the dots' }).click();
        ok(off(await dots()) > 60, `${size}: the dots can be put back to the edges`);
        for (let i = 0; i < 4; i += 1) {
          await page.locator(`[data-corner="${i}"]`).scrollIntoViewIfNeeded();
          const box = await page.locator('[data-panel="page-scanner"] svg').boundingBox();
          const dot = await page.locator(`[data-corner="${i}"]`).boundingBox();
          await page.mouse.move(dot.x + dot.width / 2, dot.y + dot.height / 2);
          await page.mouse.down();
          await page.mouse.move(box.x + (paper[i][0] / 1200) * box.width, box.y + (paper[i][1] / 900) * box.height, { steps: 8 });
          await page.mouse.up();
        }
        const moved = await dots();
        ok(off(moved) < 14,
           `${size}: the dots can be dragged onto the corners (${moved.map((p) => p.map(Math.round).join(',')).join(' ')})`);
      }
      await page.locator('[data-corner="1"]').focus();
      const before = await page.locator('[data-corner="1"]').getAttribute('cx');
      await page.keyboard.press('ArrowLeft');
      ok(Number(await page.locator('[data-corner="1"]').getAttribute('cx')) < Number(before), `${size}: a dot moves with the arrow keys`);
      await page.getByRole('button', { name: /Make a clean page/ }).click();
      await page.locator('[data-clean-page]').waitFor({ timeout: 15000 }).catch(() => {});
      const made = await page.locator('[data-clean-page]').evaluate((img) => new Promise((done) => {
        const measure = () => {
          const c = document.createElement('canvas');
          c.width = img.naturalWidth; c.height = img.naturalHeight;
          const g = c.getContext('2d');
          g.drawImage(img, 0, 0);
          const d = g.getImageData(0, 0, c.width, c.height).data;
          let white = 0; let black = 0;
          for (let i = 0; i < d.length; i += 4) { if (d[i] > 240) white += 1; else if (d[i] < 60) black += 1; }
          const n = d.length / 4;
          done({ w: c.width, h: c.height, white: white / n, black: black / n });
        };
        if (img.complete && img.naturalWidth) measure(); else img.addEventListener('load', measure, { once: true });
      })).catch(() => null);
      ok(made && made.w === 1654 && made.h === 2339, `${size}: the clean page is a page's shape (${made ? `${made.w}×${made.h}` : 'none'})`);
      ok(made && made.white > 0.85 && made.black > 0.002, `${size}: white paper with black ink, the shadow gone (${made ? `${Math.round(made.white * 100)}% white, ${(made.black * 100).toFixed(1)}% ink` : ''})`);
      await page.locator('#scan-title').fill('Hymn 100, page 1');
      await page.getByRole('button', { name: 'Keep this page' }).click();
      await page.locator('[data-panel="piece-page"]').waitFor({ timeout: 8000 }).catch(() => {});
      ok(/Hymn 100, page 1/.test(await say(page, '[data-panel="piece-page"] h2')), `${size}: it is kept, and opens`);
      const kept = await page.evaluate(() => new Promise((done) => {
        const open = indexedDB.open('beacon-music');
        open.onsuccess = () => {
          const t = open.result.transaction('blobs', 'readonly').objectStore('blobs').getAll();
          t.onsuccess = () => { done(t.result.map((b) => (b instanceof Blob ? `blob:${b.type}` : b.mime))); open.result.close(); };
        };
      }));
      ok(kept.length === 2 && kept.includes('image/png') && kept.includes('text/xml'), `${size}: the phone holds the clean page and the score, and not the photo (${kept.join(', ')})`);
      await page.locator('[data-panel="piece-page"]').getByRole('button', { name: 'Close' }).click();
      const row = page.locator('[data-piece-list] li').filter({ hasText: 'Hymn 100' });
      await row.getByRole('button', { name: 'Delete' }).click();
      ok(await row.getByRole('button', { name: 'Tap again to delete' }).isVisible(), `${size}: deleting asks for a second tap`);
      await row.getByRole('button', { name: 'Tap again to delete' }).click();
      await page.waitForTimeout(300);
      ok((await page.locator('[data-piece-list] li').filter({ hasText: 'Hymn 100' }).count()) === 0, `${size}: and then it is gone`);
      ok((await sideways(page)) <= 1, `${size}: nothing scrolls sideways in Pieces`);

      // 5·. FROM PAPER TO A TUNE (23 December 2026): a scan has no notes in it,
      //     only a picture of some, and the phone reads the picture. The page is
      //     one from the shelf: a real hymnal, printed in 1920 and scanned.
      const workerFiles = () => page.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name).filter((u) => /pdf\.worker/.test(u)));
      ok((await page.evaluate(() => typeof globalThis.pdfjsLib)) === 'undefined' && (await workerFiles()).length === 0,
         `${size}: the PDF reader is not downloaded until somebody opens a PDF`);
      await page.locator('.shelf-piece', { hasText: 'Hosanna' }).click();
      await page.locator('[data-panel="piece-reading"]').waitFor({ timeout: 10000 }).catch(() => {});
      const bar = page.locator('[data-panel="piece-reading"] [role="progressbar"]');
      ok(await bar.isVisible().catch(() => false), `${size}: a scan says it is being read, and how far it is`);
      ok((await sideways(page)) <= 1, `${size}: and that screen fits`);
      await page.locator('[data-panel="score-view"]').waitFor({ timeout: 90000 }).catch(() => {});
      ok(/4 parts/.test(await say(page, '[data-panel="score-view"]')) && /Soprano.*Alto.*Tenor.*Bass/s.test(await say(page, '[data-panel="score-view"]')) && /Read from a picture/.test(await say(page, '[data-panel="score-view"]')),
         `${size}: a scanned hymn page opens as soprano, alto, tenor and bass, and says it was read from a picture`);
      await page.locator('[data-panel="score-view"] [data-sheet-ready]').waitFor({ timeout: 15000 }).catch(() => {});
      ok(await page.locator('[data-panel="score-view"] [data-sheet-ready]').count() > 0, `${size}: beside the scanned page itself`);
      await page.locator('[data-panel="score-view"]').getByRole('button', { name: 'Close' }).click();
      const again = Date.now();
      await page.locator('.shelf-piece', { hasText: 'Hosanna' }).click();
      await page.locator('[data-panel="score-view"]').waitFor({ timeout: 20000 }).catch(() => {});
      ok(await page.locator('[data-panel="score-view"]').isVisible() && (await page.evaluate(() => new Promise((done) => {
        const open = indexedDB.open('beacon-music');
        open.onsuccess = () => { const q = open.result.transaction('pieces', 'readonly').objectStore('pieces').getAll(); q.onsuccess = () => { done(q.result.filter((p) => /Hosanna/.test(p.title)).length); open.result.close(); }; };
      }))) === 1, `${size}: the second time it is kept once, and opens without reading again (${Date.now() - again} ms)`);
      await page.locator('[data-panel="score-view"]').getByRole('button', { name: 'Close' }).click();
      const scanned = page.locator('[data-piece-list] li').filter({ hasText: 'Hosanna' });
      await scanned.getByRole('button', { name: 'Delete' }).click();
      await scanned.getByRole('button', { name: 'Tap again to delete' }).click();
      await page.waitForTimeout(300);
      ok(await page.evaluate(() => new Promise((done) => {
        const open = indexedDB.open('beacon-music');
        open.onsuccess = () => { const q = open.result.transaction('blobs', 'readonly').objectStore('blobs').getAllKeys(); q.onsuccess = () => { done(q.result.filter((k) => /:notes$/.test(String(k))).length); open.result.close(); }; };
      })) === 0, `${size}: deleting it deletes what was read from it too`);

      // 5a. A MUSIC PDF (6 October 2026): read on the phone, under the site's
      //     own security policy (this walk runs against `next start`), and
      //     kept as itself. tests/the-music-room.mjs holds what it must read.
      // A refusal by the page's security policy is an event on the document
      // (Chromium does not log it as a console message a walk can read). One
      // inside pdf.js's worker is not seen here at all; tests/the-music-room.mjs
      // reads pdf.js's files for that side instead.
      await page.evaluate(() => {
        window.__refused = [];
        document.addEventListener('securitypolicyviolation', (e) => window.__refused.push(`${e.violatedDirective} ${e.blockedURI}`));
      });
      await page.locator('[data-score-input]').setInputFiles(HYMN_PDF);
      await page.locator('[data-score-note]').waitFor({ timeout: 20000 });
      const fromPdf = await say(page, '[data-piece-summary]');
      ok(/^Unhurried and bright: Andante, 72 a minute, in G major, for two voices\. It begins soft \(p\), grows to loud \(f\) at bar 5/.test(fromPdf)
         && (await say(page, '[data-score-title]')) === 'Praise the Lord (test hymn)',
         `${size}: a music PDF is read on the phone, and explains itself as its MusicXML does (${fromPdf})`);
      ok(/^Read from the PDF’s printed notes, on this phone\. Check it against the page/.test(await say(page, '[data-score-note]')),
         `${size}: and says it was read from the print, to be checked against the page`);
      const workers = await workerFiles();
      const origin = await page.evaluate(() => location.origin);
      ok(workers.length > 0 && workers.every((u) => u.startsWith(`${origin}/_next/static/`)),
         `${size}: pdf.js's worker is a file of this site (${workers.map((u) => new URL(u).pathname).join(', ')})`);
      const csp = await page.evaluate(() => window.__refused);
      ok(csp.length === 0, `${size}: the page's security policy refused nothing while the PDF was read${csp.length ? ` (${csp.join(' | ')})` : ''}`);
      const keptPdf = await page.evaluate(() => new Promise((done) => {
        const open = indexedDB.open('beacon-music');
        open.onsuccess = () => {
          const t = open.result.transaction('blobs', 'readonly').objectStore('blobs').getAll();
          t.onsuccess = () => { done(t.result.map((b) => b.mime)); open.result.close(); };
        };
      }));
      ok(keptPdf.includes('application/pdf'), `${size}: the phone keeps the PDF itself (${keptPdf.join(', ')})`);
      await page.locator('[data-panel="score-view"]').getByRole('button', { name: 'Close' }).click();
      const pdfRow = page.locator('[data-piece-list] li').filter({ hasText: 'Score from a PDF' });
      ok((await pdfRow.count()) === 1 && /Praise the Lord \(test hymn\)/.test(await pdfRow.innerText()), `${size}: the list says it is a score from a PDF`);
      await pdfRow.getByRole('button', { name: 'Open' }).click();
      await page.locator('[data-score-note]').waitFor({ timeout: 20000 });
      ok(/in G major, for two voices/.test(await say(page, '[data-piece-summary]')), `${size}: opened again from the list, it is read again`);
      await page.locator('[data-panel="score-view"]').getByRole('button', { name: 'Close' }).click();
      await pdfRow.getByRole('button', { name: 'Delete' }).click();
      await pdfRow.getByRole('button', { name: 'Tap again to delete' }).click();
      await page.waitForTimeout(300);
      ok((await page.locator('[data-piece-list] li').filter({ hasText: 'Score from a PDF' }).count()) === 0, `${size}: and it deletes like any piece`);

      // 5b. ABOUT THIS PIECE, and conducting it (6 October 2026) ---------------
      await page.locator('[data-score-input]').setInputFiles(HYMN);
      await page.locator('[data-piece-explained]').waitFor({ timeout: 10000 });
      const about = await say(page, '[data-piece-summary]');
      ok(/^Unhurried and bright: Andante, 72 a minute, in G major, for two voices\. It begins soft \(p\), grows to loud \(f\) at bar 5/.test(about),
         `${size}: a score explains itself (${about})`);
      ok(/bar 3: getting louder/.test(await say(page, '[data-piece-journey]')) && /Practise this/.test(await say(page, '[data-piece-parts]'))
         && /Hallelujah! Sing out/.test(await say(page, '[data-piece-words]')),
         `${size}: with its loud and soft, the leap to practise, and its words`);
      await page.getByRole('button', { name: 'Conduct this piece' }).click();
      await page.locator('[data-conductor-preset]').waitFor({ timeout: 10000 });
      ok(/Set for Praise the Lord \(test hymn\): 3 beats at 72/.test(await say(page, '[data-conductor-preset]')) && (await say(page, '[data-tempo]')).trim() === '72',
         `${size}: Conduct this piece opens the Conductor on three beats at 72`);
      ok((await sideways(page)) <= 1, `${size}: nothing scrolls sideways in the Conductor`);

      // 5b. PLAY ----------------------------------------------------------------
      await openFolder(page, 'Play');
      ok(await page.locator('[data-play-keyboard]').isVisible() && !(await page.locator('[data-play-chords]').count()),
         `${size}: Play opens on a keyboard, and nothing more until Advanced`);
      const c4 = page.locator('[data-key="C4"]');
      await c4.dispatchEvent('pointerdown', { pointerId: 7, isPrimary: true, bubbles: true });
      await page.waitForTimeout(150);
      ok((await c4.getAttribute('aria-pressed')) === 'true' && (await say(page, '[data-play-last]')).trim() === 'C4' && (await clocksOpen(page)) === 1,
         `${size}: holding a key sounds it and lights it`);
      await c4.dispatchEvent('pointerup', { pointerId: 7, isPrimary: true, bubbles: true });
      await page.waitForTimeout(100);
      ok((await c4.getAttribute('aria-pressed')) === 'false', `${size}: letting go stops it`);
      if (size === 'computer') {
        // Played from the computer's keys, held as long as the key is down.
        await page.keyboard.down('KeyD');
        await page.waitForTimeout(150);
        const e4 = page.locator('[data-key="E4"]');
        ok((await e4.getAttribute('aria-pressed')) === 'true' && (await say(page, '[data-play-last]')).trim() === 'E4', `${size}: D typed plays E4, held while the key is down`);
        await page.keyboard.up('KeyD');
        await page.waitForTimeout(100);
        ok((await e4.getAttribute('aria-pressed')) === 'false', `${size}: and stops when it is let go`);
      }
      await page.getByRole('button', { name: 'Higher' }).click();
      ok(/From C5/.test(await say(page, '[data-play-octave]')), `${size}: the keyboard moves up an octave`);
      await page.locator('#music-advanced-play').check();
      await page.locator('[data-chord="G"]').click();
      ok(/Playing G/.test(await say(page, '[data-play-chord-now]')), `${size}: a chord plays`);
      await page.locator('#play-key').selectOption('F');
      ok((await page.locator('[data-chord="B♭"]').count()) === 1, `${size}: and the chords follow the key (F has B♭)`);
      const firstKick = page.locator('[data-play-beats] [aria-label="Bass drum, step 2"]');
      const was = await firstKick.getAttribute('aria-pressed');
      await firstKick.click();
      ok((await firstKick.getAttribute('aria-pressed')) !== was, `${size}: a square of the beat turns on and off`);
      await page.getByRole('button', { name: '▶ Play the beat' }).click();
      await page.waitForTimeout(800);
      ok((await page.locator('[data-play-beats] button.outline').count()) >= 1, `${size}: the beat plays, lighting each step`);
      await page.locator('[data-play-beats]').getByRole('button', { name: '+ 5' }).click();
      ok((await say(page, '[data-play-tempo]')).trim() === '95', `${size}: its tempo changes while it plays`);
      await page.locator('#play-pattern-name').fill('Sunday groove');
      await page.getByRole('button', { name: 'Save this beat' }).click();
      await page.getByRole('button', { name: '■ Stop the beat' }).click();
      ok(await page.getByRole('button', { name: '▶ Play the beat' }).isVisible(), `${size}: and stops`);
      await openFolder(page, 'Listen');
      await page.waitForTimeout(300);
      ok((await clocksOpen(page)) === 0, `${size}: leaving Play closes its audio`);
      await page.reload({ waitUntil: 'networkidle' });
      await openFolder(page, 'Play');
      ok(await page.locator('#music-advanced-play').isChecked() && (await page.locator('#play-pattern option', { hasText: 'Sunday groove' }).count()) === 1,
         `${size}: Advanced and the saved beat are remembered on the phone`);
      ok((await sideways(page)) <= 1, `${size}: nothing scrolls sideways in Play`);
      await page.locator('#music-advanced-play').uncheck();
      ok(!(await page.locator('[data-play-chords]').count()), `${size}: unticked, Play is a keyboard again`);

      // 6. MY FILES -----------------------------------------------------------
      await page.goto(`${BASE}/library?room=mine`, { waitUntil: 'networkidle' });
      ok(!(await page.getByText('Beacon media player').count()), `${size}: My Files no longer carries the full player`);
      ok(await page.locator('[data-panel="music-moved"]').isVisible(), `${size}: it says where the player went`);
      await page.locator('[data-panel="music-moved"] a[href="/music"]').click();
      await page.waitForURL(/\/music/);
      ok(/\/music/.test(page.url()), `${size}: and one tap goes there`);

      // 7. SEEN IN EVERY KIND OF LOOK ----------------------------------------
      // Reported 6 October 2026, with a picture: the conductor's hand was navy
      // on Dark Aero's navy panel, so it could not be seen at all, and the
      // score's other parts and lines vanished the same way. Each drawn thing
      // is measured against what is really behind it, in a light look and in
      // both dark ones: 3:1 is what a line or a shape needs to be seen.
      // And the room's folder list, open over the page in Dark Aero, is solid,
      // so the page's words do not show through it.
      if (size === 'phone') {
        for (const look of ['classic', 'focus', 'aero-dark']) {
          await choose(page, BASE, look);
          await page.evaluate(() => { try { localStorage.setItem('beacon:music-advanced:tuner', '1'); } catch { /* */ } });
          await page.goto(`${BASE}/music`, { waitUntil: 'networkidle' });
          if (fakeMic) {
            await openFolder(page, 'Tuner');
            await page.getByRole('button', { name: /Start listening/ }).click();
            await page.waitForTimeout(1500);
            await page.locator('[data-tuner-more]').click();
            const trail = await shows(page, '[data-tuner-trail] canvas', 'borderTopColor', true);
            ok(trail >= 3, `${look}: the trail of your voice shows (${trail.toFixed(1)}:1)`);
            //  (6 October 2026).
            const centre = await shows(page, '[data-tuner-centre]', 'color');
            const needle = await shows(page, '[data-tuner-needle]', 'color');
            const words = await shows(page, '[data-tuner-verdict]', 'color');
            ok(centre >= 3 && needle >= 3 && words >= 4.5 && /In tune/.test(await say(page, '[data-tuner-verdict]')),
               `${look}: the tuner's centre line, its needle and "In tune" all show (${centre.toFixed(1)}, ${needle.toFixed(1)}, ${words.toFixed(1)}:1)`);
            await page.getByRole('button', { name: /Stop listening/ }).click();
          }
          await openFolder(page, 'Conductor');
          await page.getByRole('button', { name: '▶ Start' }).click();
          await page.waitForTimeout(400);
          const hand = await shows(page, '[data-baton-hand]', 'fill');
          ok(hand >= 3, `${look}: the conductor's hand shows (${hand.toFixed(1)}:1)`);
          await page.getByRole('button', { name: '■ Stop' }).click();
          await openFolder(page, 'Pieces');
          await page.locator('[data-score-input]').setInputFiles(FIXTURE);
          await page.getByRole('button', { name: 'Note strip' }).click();
          await page.locator('[data-score-roll]').waitFor({ timeout: 10000 });
          await page.locator('#score-mine').selectOption({ index: 1 });
          const yours = await shows(page, '[data-line][data-mine] rect', 'fill');
          const others = await shows(page, '[data-line]:not([data-mine]) rect', 'fill');
          await page.getByRole('button', { name: /^▶ Play/ }).click();
          await page.waitForTimeout(500);
          const head = await shows(page, '[data-playhead]', 'stroke');
          await page.getByRole('button', { name: /Stop/ }).first().click();
          ok(yours >= 3 && others >= 3 && head >= 3,
             `${look}: on the score, your part, the other parts and the playhead all show (${yours.toFixed(1)}, ${others.toFixed(1)}, ${head.toFixed(1)}:1)`);
          // The way into Music is things on a piano now, so the list of folders is Settings'.
          ok((await page.locator('.music-thing').count()) === 6 && await shows(page, '.music-thing span', 'color') >= 4.5, `${look}: the names under the things on the piano can be read`);
          await page.goto(`${BASE}/settings`, { waitUntil: 'networkidle' });
          await page.locator('[data-subroom-toggle]').first().click();
          const list = page.locator('[data-subroom-menu] [role="listbox"]');
          await list.waitFor();
          const alpha = await list.evaluate((el) => {
            const n = getComputedStyle(el).backgroundColor.match(/[\d.]+/g)?.map(Number) ?? [];
            return n.length > 3 ? n[3] : 1;
          });
          ok(alpha === 1, `${look}: the folder list is solid, so the page does not show through it (alpha ${alpha})`);
          await page.keyboard.press('Escape');
        }
        await choose(page, BASE, 'classic');
      }

      const thrown = errors.list();
      ok(thrown.length === 0, `${size}: nothing threw${thrown.length ? `: ${thrown.join(' | ')}` : ''}`);
      await context.close();
    }
  } finally {
    await browser.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(bad === 0 ? '\nRESULT: ALL OK' : `\nRESULT: ${bad} FAILURE(S)`);
  process.exit(bad === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
