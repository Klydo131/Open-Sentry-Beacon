// Makes one of the setup videos from its script, with its captions and poster.
//
//   npm run build
//   PIPER=<path to piper> VOICE=<path to en_US-ljspeech-high.onnx> node docs/video/make.mjs build-your-own
//
// The app's screens are photographed from the real app with its sample people.
// Terminal lines are drawn, not recorded, so no real address or key can appear.
// docs/video/README.md says where the two tools come from.

import { execFile, execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const { chromium, launchOptions } = createRequire(import.meta.url)('../../tests/e2e/_playwright.js');
const film = process.argv[2] ?? '';
if (!/^build-[a-z-]+$/.test(film)) { console.error('Which one? node docs/video/make.mjs build-your-own (or build-with-ai)'); process.exit(1); }
const { scenes } = await import(`./${film}.mjs`);
const { PIPER, VOICE } = process.env;
if (!PIPER || !VOICE) { console.error('Set PIPER and VOICE first: docs/video/README.md'); process.exit(1); }

const FPS = 30;
const GAP = 0.6;    // between sentences
const LEAD = 0.5;   // before a scene's first sentence
const TAIL = 0.9;   // after its last
const WORKERS = 3;
const work = mkdtempSync(join(tmpdir(), 'beacon-video-'));
// Never the Sync one: it would stop the other scenes' browser calls too, and
// they time out waiting.
const ff = (...args) => promisify(execFile)('ffmpeg', ['-v', 'error', '-y', ...args]);

// 1. The voice, one file a sentence, which is what times everything else.
// Kept between runs by what is said: speaking is slow, and most edits change
// a sentence or two.
const PACE = '1.1';
const spoken = join(root, 'node_modules', '.cache', 'setup-video');
mkdirSync(spoken, { recursive: true });
const voiced = (line) => join(spoken, `${createHash('sha256').update(`${basename(VOICE)} ${PACE} ${line.say}`).digest('hex').slice(0, 24)}.wav`);
const voices = scenes.flatMap((scene) => scene.lines.map((line) => ({ say: line.say.replace(/’/g, "'"), wav: voiced(line) }))).filter((v) => !existsSync(v.wav));
await Promise.all(Array.from({ length: 2 }, async () => {
  for (let v = voices.shift(); v; v = voices.shift()) {
    const speaking = promisify(execFile)(PIPER, ['-m', VOICE, '-f', `${v.wav}.part`, '--length-scale', PACE]);
    speaking.child.stdin.end(v.say);
    await speaking;
    renameSync(`${v.wav}.part`, v.wav);
  }
}));
const plan = scenes.map((scene) => {
  let t = LEAD;
  const at = [], wavs = [];
  scene.lines.forEach((line) => {
    const wav = voiced(line);
    const long = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav]));
    at.push(t); wavs.push({ wav, t, long });
    t += long + GAP;
  });
  return { scene, at, wavs, frames: Math.ceil((t - GAP + TAIL) * FPS) };
});
let start = 0;
for (const p of plan) { p.start = start; start += p.frames / FPS; }
console.log(`${Math.floor(start / 60)} min ${Math.round(start % 60)} s of video`);

// 2. The real app's screens.
const port = await new Promise((ok) => { const s = createServer().listen(0, () => { const { port: p } = s.address(); s.close(() => ok(p)); }); });
const app = spawn(process.execPath, ['scripts/run-next.mjs', 'start', '-p', String(port)], { cwd: root, stdio: 'ignore' });
const browser = await chromium.launch(launchOptions);
try {
  const base = `http://localhost:${port}`;
  for (let i = 0; i < 40; i++) { try { await fetch(base); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }
  const view = { width: 1180, height: 624 };
  const context = await browser.newContext({ viewport: view, deviceScaleFactor: 2 });
  await context.addInitScript(() => { try { localStorage.setItem('beacon-install-snoozed-until', String(Date.now() + 864e5)); } catch { /* shown is fine */ } });
  const page = await context.newPage();
  const shots = scenes.flatMap((x) => x.shots ?? []);
  const snap = async (file, next) => {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: join(work, `${file}.png`) });
    const box = next && await next.boundingBox();
    const shot = shots.find((x) => x.file === file);
    if (box && shot) shot.click = [(box.x + box.width / 2) / view.width, (box.y + box.height / 2) / view.height];
  };
  await page.goto(`${base}/?tutorial=1`, { waitUntil: 'networkidle' });
  await snap('door');
  await page.goto(`${base}/login`, { waitUntil: 'networkidle' });
  const maria = page.getByText(/Maria Santos/i).first();
  await maria.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await snap('pick', maria);
  await maria.click();
  await page.waitForTimeout(1500);
  // By name: the list puts whoever needs their Guide first, so the first
  // person on it is not always the one whose conversation is filmed.
  const john = () => page.locator('[data-quest="seeker-card"]').filter({ hasText: 'John Reyes' }).first();
  await john().waitFor();
  // Just far enough that the card is clear of the bar at the bottom.
  await john().evaluate((el) => { el.scrollIntoView({ block: 'end' }); window.scrollBy(0, 90); });
  await snap('desk', john());
  await page.goto(`${base}/dm`, { waitUntil: 'networkidle' });
  await john().click();
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: /Message John/ }).first().click().catch(() => page.getByText(/Message John/).first().click());
  await page.waitForTimeout(1500);
  await snap('talk');
  await page.goto(`${base}/setup`, { waitUntil: 'networkidle' });
  await page.evaluate(() => window.scrollTo(0, 230));
  await snap('setup');
  await context.close();

  // 3. Every frame, drawn by page.html at its own second. A stretch where
  // nothing moves is one picture held, which is most of the film.
  copyFileSync(join(here, 'page.html'), join(work, 'page.html'));
  copyFileSync(join(root, 'public/icons/icon-512.png'), join(work, 'icon.png'));
  const total = Math.max(...scenes.map((x) => x.step ?? 0));
  const queue = plan.map((p, i) => ({ ...p, i }));
  await Promise.all(Array.from({ length: WORKERS }, async () => {
    const tab = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    await tab.goto(pathToFileURL(join(work, 'page.html')).href);
    for (let p = queue.shift(); p; p = queue.shift()) {
      let last = '', held = 0, name = '', n = 0;
      const list = [];
      const flush = () => { if (name) list.push(`file '${name}'\nduration ${(held / FPS).toFixed(5)}`); };
      for (let f = 0; f < p.frames; f++) {
        const drawn = await tab.evaluate(([s, a, t, k]) => window.draw(s, a, t, k), [p.scene, p.at, f / FPS, total]);
        if (drawn === last) { held++; continue; }
        flush();
        await tab.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
        name = `s${p.i}-${n++}.jpg`; held = 1; last = drawn;
        await tab.screenshot({ path: join(work, name), type: 'jpeg', quality: 95 });
      }
      flush();
      list.push(`file '${name}'`);
      writeFileSync(join(work, `s${p.i}.txt`), list.join('\n'));
      await ff('-f', 'concat', '-safe', '0', '-i', join(work, `s${p.i}.txt`), '-vf', `fps=${FPS},format=yuv420p`, '-frames:v', String(p.frames),
        '-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-tune', 'animation', '-threads', '1', join(work, `s${p.i}.mp4`));
      if (p.i === 0) copyFileSync(join(work, name), join(here, `${film}.jpg`));
      console.log(`  scene ${p.i}: ${n} pictures for ${p.frames} frames`);
    }
  }));
} finally {
  await browser.close();
  app.kill();
}

// 4. The sound on one track, then the film. moov at the front, so it plays
// before it has all arrived.
const said = plan.flatMap((p) => p.wavs.map((w) => ({ ...w, when: p.start + w.t })));
await ff(...said.flatMap((w) => ['-i', w.wav]), '-filter_complex',
  `${said.map((w, i) => `[${i}]aresample=44100,adelay=${Math.round(w.when * 1000)}[a${i}]`).join(';')};${said.map((_, i) => `[a${i}]`).join('')}amix=inputs=${said.length}:normalize=0,apad=whole_dur=${start.toFixed(3)},loudnorm=I=-16:TP=-1.5:LRA=11`,
  '-ar', '44100', '-ac', '1', join(work, 'voice.wav'));
writeFileSync(join(work, 'all.txt'), plan.map((_, i) => `file 's${i}.mp4'`).join('\n'));
await ff('-f', 'concat', '-safe', '0', '-i', join(work, 'all.txt'), '-i', join(work, 'voice.wav'), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '80k',
  '-shortest', '-movflags', '+faststart', '-map_metadata', '-1', join(here, `${film}.mp4`));

const stamp = (x) => new Date(Math.round(x * 1000)).toISOString().slice(11, 23).replace('.', ',');
const caps = plan.flatMap((p) => p.wavs.map((w, i) => ({ from: p.start + w.t, to: p.start + w.t + w.long, cap: p.scene.lines[i].cap })));
writeFileSync(join(here, `${film}.srt`), caps.map((c, i) => `${i + 1}\n${stamp(c.from)} --> ${stamp(c.to)}\n${c.cap}\n`).join('\n'));
rmSync(work, { recursive: true, force: true });
console.log(`docs/video/${film}.mp4`);
