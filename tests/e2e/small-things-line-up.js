// The small things, measured: a round button is round, a link on its own line
// is a thumb high, the desk's tab covers no words, and nothing says "sample
// church" twice. On every shape of device, for each kind of member.
//
//   npm run build && node scripts/run-next.mjs start -p 4412
//   node tests/e2e/small-things-line-up.js 4412 [phone|tablet|laptop]

const { browser: engine, launchOptions } = require('./_playwright');
const { signIn } = require('./_looks');

const B = `http://localhost:${process.argv[2] || 4412}`;
const SIZES = { phone: [[390, 844], [360, 640], [844, 390]], tablet: [[820, 1180], [1180, 820]], laptop: [[1300, 615], [1920, 1080]] };
const shapes = process.argv[3] ? { [process.argv[3]]: SIZES[process.argv[3]] } : SIZES;
const VISITS = [
  [null, ['/login', '/signup', '/join', '/faq', '/privacy', '/terms', '/policy', '/setup']],
  ['Maria Santos', ['/dm', '/dm/pair-john', '/library', '/settings', '/profile', '/menu', '/office', '/music']],
  ['John Reyes', ['/ds', '/profile']],
  ['Pastor Ramos', ['/church', '/admin']],
];
let bad = 0;
const ok = (c, m) => { if (!c) bad += 1; console.log(`${c ? 'OK ' : 'BAD'} ${m}`); };

function measure() {
  const seen = (e) => {
    const r = e.getBoundingClientRect(); const s = getComputedStyle(e);
    return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && +s.opacity > 0.05 && e.checkVisibility() && !e.closest('.sr-only');
  };
  const says = (e) => (e.getAttribute('aria-label') || e.innerText || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 40);
  const all = [...document.querySelectorAll('button, a[href], summary')].filter(seen);
  const ovals = all.filter((e) => {
    const r = e.getBoundingClientRect(); const s = getComputedStyle(e);
    const words = (e.innerText || '').trim();
    return parseFloat(s.borderTopLeftRadius) >= Math.min(r.width, r.height) / 2 && [...words].length <= 2
      && Math.abs(r.width - r.height) > 2 && r.width / r.height > 0.75 && r.width / r.height < 1.3;
  }).map((e) => `${says(e)} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`);
  // A link inside a sentence is as tall as its line, and is meant to be.
  const thin = all.filter((e) => e.matches('a, summary') && getComputedStyle(e).display !== 'inline' && e.getBoundingClientRect().height < 43.5)
    .map((e) => `${says(e)} ${Math.round(e.getBoundingClientRect().height)}`);
  const tab = document.querySelector('[data-desk-tab]');
  let covered = [];
  if (tab && seen(tab)) {
    const t = tab.getBoundingClientRect();
    const walk = document.createTreeWalker(document.querySelector('main') || document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const n = walk.currentNode;
      if (!n.data.trim() || !n.parentElement || !seen(n.parentElement) || tab.contains(n)) continue;
      const g = document.createRange(); g.selectNodeContents(n);
      if ([...g.getClientRects()].some((r) => r.width > 2 && r.right > t.left + 1 && r.left < t.right && r.top < innerHeight)) {
        // A strip that scrolls sideways runs under the edge of the screen itself.
        let p = n.parentElement; let strip = false;
        while (p) { if (/auto|scroll|hidden/.test(getComputedStyle(p).overflowX) && p !== document.body && p !== document.documentElement) strip = true; p = p.parentElement; }
        if (!strip) covered.push(n.data.trim().slice(0, 30));
      }
    }
  }
  return { ovals, thin, covered: [...new Set(covered)].slice(0, 5), twice: /DEMO · sample data/.test(document.body.innerText) };
}

(async () => {
  const browser = await engine.launch(launchOptions);
  try {
    for (const [shape, sizes] of Object.entries(shapes)) {
      await Promise.all(sizes.map(async ([width, height]) => {
        for (const [who, pages] of VISITS) {
          const context = await browser.newContext({ viewport: { width, height } });
          await context.addInitScript(() => localStorage.setItem('beacon-install-snoozed-until', String(Date.now() + 864e6)));
          const page = await context.newPage();
          if (who) await signIn(page, B, who);
          for (const at of pages) {
            await page.goto(B + at, { waitUntil: 'networkidle' });
            await page.locator('h1:visible, h2:visible').first().waitFor();
            await page.waitForTimeout(300);
            const m = await page.evaluate(measure);
            const where = `${shape} ${width}x${height} ${at}`;
            ok(!m.ovals.length, `${where}: round buttons are round (${m.ovals.join(', ')})`);
            ok(!m.thin.length, `${where}: a link on its own is a thumb high (${m.thin.join(', ')})`);
            ok(!m.twice, `${where}: the sample church is named once`);
            if (width < 1280) ok(!m.covered.length, `${where}: the desk's tab covers no words (${m.covered.join(' | ')})`);
          }
          await context.close();
        }
      }));
    }
  } finally { await browser.close(); }
  console.log(bad === 0 ? '\nRESULT: ALL OK' : `\nRESULT: ${bad} FAILURE(S)`);
  process.exit(bad === 0 ? 0 : 1);
})();
