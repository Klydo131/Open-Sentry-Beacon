// Signing out takes the Study Room's copy off this device, with the room still
// open in this tab and in another.
//
// In a browser because only a real IndexedDB waits for the connections that
// are open to it. The app's own two files are bundled into a blank page, so
// what is walked is what ships.
//
//   npm run build && node scripts/run-next.mjs start -p 4415
//   node tests/e2e/a-signed-out-room-is-gone.js 4415

const path = require('node:path');
const { buildSync } = require('esbuild');
const { browser: engine, launchOptions } = require('./_playwright');

const root = path.resolve(__dirname, '../..');
const BASE = `http://localhost:${process.argv[2] || '4415'}`;
let bad = 0;
const ok = (c, m) => { if (!c) bad++; console.log(`${c ? 'OK ' : 'BAD'} ${m}`); };

const room = buildSync({
  stdin: { contents: "export * from './lib/study/local-source'; export * from './lib/study/local-names';", resolveDir: root, loader: 'ts' },
  alias: { '@': root }, bundle: true, write: false, format: 'iife', globalName: 'Room', platform: 'browser', target: 'es2020', logLevel: 'silent',
}).outputFiles[0].text;

(async () => {
  const browser = await engine.launch({ ...launchOptions });
  try {
    const context = await browser.newContext();
    const tab = async () => {
      const page = await context.newPage();
      await page.goto(`${BASE}/offline.html`);
      await page.evaluate(`${room}; window.Room = Room;`);
      await page.evaluate(async () => {
        window.source = new Room.LocalDocSource('someone', 'their-room');
        await window.source.push('page', new Uint8Array([0, 0]));
      });
      return page;
    };
    const here = await tab();
    await tab();
    const names = () => here.evaluate(async () => (await indexedDB.databases()).map((d) => d.name).filter((n) => n.startsWith('beacon-study:someone')));
    ok((await names()).length === 1, 'the room is kept on the device while its owner is signed in');

    await here.evaluate(() => Room.forgetEveryLocalRoom());
    ok((await names()).length === 0, 'and gone when signing out has finished, though two tabs had it open');

    const late = await here.evaluate(() => window.source.push('page', new Uint8Array([0, 0])).then(() => 'kept', () => 'refused'));
    ok(late === 'refused' && (await names()).length === 0, `a last change arriving afterwards does not bring it back (${late})`);

    await here.evaluate(async () => { const again = new Room.LocalDocSource('someone', 'their-room'); await again.push('page', new Uint8Array([0, 0])); });
    ok((await names()).length === 1, 'and signing in again keeps a fresh one');

    await here.evaluate(() => Room.forgetOtherPeoplesRooms('somebody-else'));
    ok((await names()).length === 0, 'the next person to use the device does not find it either');
    ok(await here.evaluate(() => localStorage.getItem('beacon.study-local')) === null, 'and nothing is left on the list of rooms');
  } finally {
    await browser.close();
  }
  console.log(bad ? `\n${bad} check(s) failed` : '\nAll checks passed');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
