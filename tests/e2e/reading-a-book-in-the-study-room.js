// Reading a PDF in the Study Room, from choosing it to having something kept:
// pages that turn, the words made large, a word found, a page marked, what a
// paragraph means written down, a question put in Review, and the place kept
// for next time. And that a page which is a photograph says so.
//
// What only a browser can say: that all of it can be reached with a thumb, read
// in a light look, a dark one and Classic, and that nothing runs off a small
// phone's side.
//
//   npm run build && node scripts/run-next.mjs start -p 4415
//   node tests/e2e/reading-a-book-in-the-study-room.js 4415 [folder for screenshots]

const fs = require('node:fs');
const path = require('node:path');
const { browser: engine, launchOptions, pageErrors } = require('./_playwright');
const { signInAsExplorer, openStudyRoom, writtenOnPage } = require('./_study');
const { readable } = require('./_looks');

const BASE = `http://localhost:${process.argv[2] || '4415'}`;
const SHOTS = process.argv[3] || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const BOOK = path.join(__dirname, '../../docs/Hope-Beacon-How-To-Use.pdf');
let bad = 0;
const ok = (c, m) => { if (!c) bad++; console.log(`${c ? 'OK ' : 'BAD'} ${m}`); };
const reads = async (locator, m) => { try { await readable(locator, m); ok(true, `${m} can be read`); } catch (e) { ok(false, e.message); } };

/** One page with a picture on it and no words at all, as a scanned page is. */
function photograph() {
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >>', '<< /Length 38 >>\nstream\n0.4 g 72 400 300 120 re f 72 200 90 90 re f\nendstream'];
  let out = '%PDF-1.4\n'; const at = [];
  objs.forEach((o, i) => { at.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = out.length;
  return Buffer.from(`${out}xref\n0 5\n0000000000 65535 f \n${at.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`, 'latin1');
}

async function walk(browser, label, look, options) {
  const context = await browser.newContext(options);
  await context.addInitScript((l) => { try { localStorage.setItem('beacon-install-snoozed-until', String(Date.now() + 864e6)); localStorage.setItem('beacon-ui-theme', l); } catch { /* about:blank */ } }, look);
  const page = await context.newPage();
  const caught = pageErrors(page);
  const shot = async (name) => { if (SHOTS) { await page.waitForTimeout(350); await page.screenshot({ path: `${SHOTS}/${label}-${name}.png` }); } };
  const reader = page.locator('[data-pdf-reader]');
  const bar = page.locator('[data-pdf-bar]');
  const at = async () => Number(/(\d+)(?:–\d+)? of/.exec(await bar.innerText())?.[1]);
  const small = async (what) => {
    const under = await reader.locator('button:visible').evaluateAll((els) => els.filter((el) => el.getBoundingClientRect().height < 43.5 || el.getBoundingClientRect().width < 40).map((el) => el.textContent || el.ariaLabel));
    ok(under.length === 0, `${label}: every button ${what} is big enough to tap${under.length ? `, not: ${under.slice(0, 4).join(' | ')}` : ''}`);
    const out = await reader.locator('button:visible').evaluateAll((els) => els.filter((el) => el.getBoundingClientRect().right > innerWidth + 1).map((el) => el.textContent || el.ariaLabel));
    ok(out.length === 0, `${label}: and none runs off the side${out.length ? `: ${out.join(' | ')}` : ''}`);
  };

  await signInAsExplorer(page, BASE);
  await openStudyRoom(page, BASE, 'simple');
  const strip = page.locator('[data-study-reading-strip]');
  await reads(strip.locator('.sr-review-about'), `${label}: Read, on the shelf`);
  await shot('0-shelf');
  await strip.click();
  await page.locator('[data-study-reading]').waitFor();
  await shot('1-read');
  await page.locator('[data-pdf-picker]').setInputFiles(BOOK);
  await reader.waitFor({ timeout: 20000 });
  await bar.waitFor({ timeout: 20000 });

  // --- Find: contents, a word, a bookmark -----------------------------------------
  await reader.locator('[data-find-toggle]').click();
  const find = page.locator('[data-pdf-find]');
  await find.waitFor();
  await page.waitForTimeout(600);
  await shot('2-find');
  await reads(find.locator('.pdf-sheet-head').first(), `${label}: Find`);
  if (options.viewport.width >= 700) {
    ok(await page.evaluate(() => document.querySelector('[data-pdf-page]').getBoundingClientRect().right <= document.querySelector('[data-pdf-find]').getBoundingClientRect().left + 1), `${label}: Find stands beside the page and does not cover it`);
  }
  await small('in Find');
  await find.locator('input').fill('Bible');
  await page.keyboard.press('Enter');
  await find.locator('.pdf-row').first().waitFor({ timeout: 20000 });
  await page.waitForFunction(() => /place/.test(document.querySelector('[data-pdf-find] [role=status]')?.textContent ?? ''), null, { timeout: 40000 });
  const rows = await find.locator('.pdf-row').count();
  ok(rows > 3 && /bible/i.test(await find.locator('.pdf-row mark').first().innerText()), `${label}: a word is found (${rows} places)`);
  await reads(find.locator('.pdf-row').first(), `${label}: a place it was found`);
  await shot('3-found');
  const target = Number(await find.locator('.pdf-row .pdf-row-page').nth(3).innerText());
  await find.locator('.pdf-row').nth(3).click();
  await page.waitForTimeout(700);
  ok(await at() === target, `${label}: and gone to (page ${target}, ${await at()})`);
  await page.locator('.pdf-found-spot').first().waitFor({ timeout: 10000 }).catch(() => {});
  ok(await page.locator('.pdf-found-spot').count() > 0, `${label}: with the word marked on the page`);
  await shot('4-marked');
  const back = reader.getByRole('button', { name: 'Back to page 1' });
  await reads(back, `${label}: the way back`);
  await back.click();
  await page.waitForTimeout(500);
  ok(await at() === 1, `${label}: Back goes back`);

  // --- Turned on its side, the place is kept ------------------------------------------
  await reader.locator('[data-find-toggle]').click();
  await find.locator('input').fill('20');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  await page.setViewportSize({ width: options.viewport.height, height: options.viewport.width });
  await page.waitForTimeout(500);
  const turned = await at();
  await page.setViewportSize(options.viewport);
  await page.waitForTimeout(500);
  ok(turned === 20 && await at() === 20, `${label}: turned on its side and back, it is still on page 20 (${turned}, ${await at()})`);
  await reader.locator('[data-find-toggle]').click();
  await find.locator('input').fill('1');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);

  // --- As a book, then as words -----------------------------------------------------
  await reader.locator('[data-book-toggle]').click();
  await page.locator('[data-book] canvas[data-ready]').first().waitFor({ timeout: 20000 });
  await shot('5-book');
  await small('beside the book');
  await reader.locator('[data-find-toggle]').click();
  await find.locator('input').fill('7');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  const seven = await at();
  ok(seven === 7 || seven === 6, `${label}: a number goes to that page (${seven})`);
  await reader.locator('[data-words-toggle]').click();
  const para = page.locator('.pdf-para:not([data-heading])');
  await para.first().waitFor({ timeout: 10000 });
  ok(await para.first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize)) >= 19, `${label}: Words are large`);
  const first = await page.locator('[data-pdf-words]').innerText();
  ok(first.length > 40, `${label}: and there are some (${first.length} letters)`);
  await reads(para.first(), `${label}: a paragraph`);
  await reader.getByRole('button', { name: 'Larger' }).click();
  await reader.getByRole('button', { name: 'Larger' }).click();
  await reader.getByRole('button', { name: 'Larger' }).click();
  ok(await page.locator('[data-pdf-words]').evaluate((el) => el.scrollWidth <= el.clientWidth + 1), `${label}: much larger, and still nothing to push sideways`);
  await small('beside the words');
  await shot('6-words');

  // --- Say what it means --------------------------------------------------------------
  const long = await para.evaluateAll((els) => els.findIndex((e) => e.textContent.length > 40));
  const passage = (await para.nth(long).innerText()).trim();
  await para.nth(long).click();
  const box = page.locator('[data-pdf-passage]');
  await box.getByRole('button', { name: 'Say what it means' }).click();
  await reads(box.locator('.pdf-ask-label').first(), `${label}: the question asked`);
  await page.keyboard.type('We are not left to do this alone.');
  // Where there is width, the answer is written beside the words and not over them.
  const beside = await page.evaluate(() => {
    const a = document.querySelector('[data-pdf-words]').getBoundingClientRect();
    const b = document.querySelector('[data-pdf-passage]').getBoundingClientRect();
    return b.left >= a.right - 1;
  });
  const sideOn = options.viewport.width >= 700 && options.viewport.width > options.viewport.height;
  ok(beside === sideOn, `${label}: the answer is written ${sideOn ? 'beside the words' : 'under the words'}`);
  // Words not kept yet are not thrown away by turning a page or by Escape.
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  ok(await page.getByText('Your words are not kept yet.').count() === 1 && await reader.count() === 1, `${label}: Escape asks before it leaves them`);
  await reader.getByRole('button', { name: 'Next' }).click();
  ok(await box.locator('textarea').inputValue() === 'We are not left to do this alone.', `${label}: turning the page keeps them`);
  await reader.getByRole('button', { name: 'Previous' }).click();
  await page.waitForTimeout(400);
  await shot('7-say');
  await box.getByRole('button', { name: 'Keep in my notes' }).click();
  await page.getByText(/^Kept on your page/).waitFor({ timeout: 10000 });
  ok(await box.count() === 0, `${label}: what it means is kept, and it says where`);
  await para.nth(long).click();
  await box.getByRole('button', { name: 'Ask me later' }).click();
  await page.keyboard.type('Who helps us?');
  await box.locator('textarea').nth(1).fill('Each other');
  await box.getByRole('button', { name: 'Ask me later' }).click();
  await page.getByText(/comes back tomorrow/).first().waitFor({ timeout: 10000 });
  ok(true, `${label}: a question goes to Review`);

  await reader.locator('[data-find-toggle]').click();
  await find.locator('[data-mark-page]').click();
  await page.keyboard.press('Escape');
  ok(await find.count() === 0 && await reader.count() === 1, `${label}: Escape puts Find away and leaves the book open`);
  const left = await at();
  await page.keyboard.press('Escape');
  ok(await reader.count() === 0, `${label}: and again closes the book`);

  // --- Next time -----------------------------------------------------------------------
  await shot('8-list');
  await page.locator('[data-read-book]').first().click();
  await page.getByText(`You were on page ${left}.`).waitFor({ timeout: 20000 }).catch(() => {});
  // Two pages lie open on a wide screen, so page 7 is the second of 6 and 7.
  const span = /(\d+)(?:–(\d+))? of/.exec(await bar.innerText());
  ok(left >= Number(span?.[1]) && left <= Number(span?.[2] ?? span?.[1]), `${label}: it opens where it was left (page ${left}, ${span?.[0]})`);
  await reader.locator('[data-find-toggle]').click();
  ok(await find.getByRole('button', { name: `Go to page ${left}, bookmarked` }).count() === 1, `${label}: with the bookmark`);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /^My notes on/ }).first().click();
  await page.locator('editor-host affine-paragraph').first().waitFor({ timeout: 20000 });
  await page.waitForTimeout(500);
  const notes = await writtenOnPage(page);
  ok(notes.includes('We are not left to do this alone.') && notes.replace(/\s+/g, ' ').includes(passage.replace(/\s+/g, ' ').slice(0, 30)), `${label}: My notes has the passage and the words`);
  ok(new RegExp(`page ${left}`).test(notes), `${label}: and where it is from`);
  await shot('9-notes');

  // --- A photograph of a page -----------------------------------------------------------
  await page.goBack();
  await page.waitForTimeout(600);
  if (!(await page.locator('[data-study-reading]').count())) await strip.click();
  await page.locator('[data-pdf-picker]').setInputFiles({ name: 'scan.pdf', mimeType: 'application/pdf', buffer: photograph() });
  await bar.waitFor({ timeout: 20000 });
  await reader.locator('[data-words-toggle]').click();
  await page.locator('.pdf-words-none').waitFor({ timeout: 10000 }).catch(() => {});
  await reads(page.locator('.pdf-words-none'), `${label}: a page that is a photograph says so, and it`);
  await page.keyboard.press('Escape');

  const errors = caught.list();
  ok(errors.length === 0, `${label}: no script errors${errors.length ? `: ${errors[0]}` : ''}`);
  await context.close();
}

(async () => {
  const browser = await engine.launch(launchOptions);
  await Promise.all([
    ['phone', 'modern', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }],
    ['small', 'classic', { viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true }],
    ['computer', 'focus', { viewport: { width: 1366, height: 860 } }],
    ['sideways', 'study', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }],
    ['tablet', 'beacon', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }],
  ].map(([l, k, o]) => walk(browser, l, k, o).catch((e) => ok(false, `${l}: ${String(e.message).slice(0, 400)}`))));
  await browser.close();
  console.log(bad === 0 ? '\nA book can be read, and studied, in the Study Room.' : `\n${bad} failed.`);
  process.exit(bad === 0 ? 0 : 1);
})();
