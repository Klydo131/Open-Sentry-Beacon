// Learning in the Study Room, used the way a person would: a verse kept for
// later, a question asked, both coming back when their day comes, notes
// covered and said from memory, and the Bible made small to write beside it.
//
// What only a browser can say: that a phone still shows the writing with the
// Bible open, that covering a page changes nothing on it, that Back closes
// Review, and that all of it can be read in every look (a light one, a dark
// one and Classic here; the-words-can-be-read-in-every-look.js does the rest).
//
//   npm run build && node scripts/run-next.mjs start -p 4415
//   node tests/e2e/study-review.js 4415 [folder for screenshots]

const fs = require('node:fs');
const { browser: engine, launchOptions, pageErrors } = require('./_playwright');
const { signInAsExplorer, openStudyRoom, newPage, writtenOnPage } = require('./_study');
const { readable } = require('./_looks');

const BASE = `http://localhost:${process.argv[2] || '4415'}`;
const SHOTS = process.argv[3] || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let bad = 0;
const ok = (c, m) => { if (!c) bad++; console.log(`${c ? 'OK ' : 'BAD'} ${m}`); };
const reads = async (locator, m) => { try { await readable(locator, m); ok(true, `${m} can be read`); } catch (e) { ok(false, e.message); } };

async function walk(browser, label, look, options) {
  const phone = options.viewport.width < 600;
  const sheet = options.viewport.width < 1100;
  const context = await browser.newContext(options);
  await context.addInitScript((l) => { try { localStorage.setItem('beacon-install-snoozed-until', String(Date.now() + 864e6)); localStorage.setItem('beacon-ui-theme', l); } catch { /* about:blank */ } }, look);
  const page = await context.newPage();
  const caught = pageErrors(page);
  const shot = async (name) => { if (SHOTS) { await page.waitForTimeout(350); await page.screenshot({ path: `${SHOTS}/${label}-${name}.png` }); } };
  const small = async (scope, what) => {
    const under = await page.locator(`${scope} button:visible`).evaluateAll((els) => els.filter((el) => el.getBoundingClientRect().height < 43.5).map((el) => el.textContent || el.ariaLabel));
    ok(under.length === 0, `${label}: every button ${what} is big enough to tap${under.length ? `, not: ${under.join(' | ')}` : ''}`);
  };

  await signInAsExplorer(page, BASE);
  await openStudyRoom(page, BASE, 'simple');
  const strip = page.locator('[data-study-review-strip]');
  ok(/before you forget/.test(await strip.innerText()), `${label}: the shelf says what Review is for`);
  await reads(strip.locator('.sr-review-about'), `${label}: and it`);
  await shot('0-shelf');

  // --- A page, and room to write on it ----------------------------------------
  await newPage(page);
  await page.locator('affine-paragraph').first().click();
  // "# " makes the line a heading, as it does everywhere in the room.
  await page.keyboard.type('# What grace means');
  await page.keyboard.press('Enter');
  await page.keyboard.type('A gift nobody earned');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Given before we asked');
  await page.waitForTimeout(500);
  if (phone) {
    const at = await page.evaluate(() => { document.querySelector('[data-study-scroll]').scrollTop = 0; return Math.round(document.querySelector('editor-host affine-paragraph').getBoundingClientRect().top); });
    ok(at < 340, `${label}: the writing starts at ${at}px down the page`);
  }
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${label}: and nothing runs off the side`);
  await shot('1-page');
  await small('.sr-paper', 'on the page');

  // --- Cover my notes ---------------------------------------------------------
  const before = await writtenOnPage(page);
  const more = async (name) => {
    const it = page.locator('.sr-formatbar').getByRole('button', { name });
    if (!(await it.isVisible().catch(() => false))) await page.getByRole('button', { name: /^More/ }).first().click();
    await page.getByRole('button', { name }).first().click();
  };
  await more(/^Cover my notes/);
  const bar = page.locator('[data-study-cover]');
  ok(await bar.getAttribute('data-study-cover') === '2', `${label}: covering leaves the heading and covers the two lines under it`);
  const hidden = () => page.locator('editor-host rich-text').evaluateAll((els) => els.map((el) => el.dataset.cover ?? ''));
  ok((await hidden()).join() === ',on,on', `${label}: and those two are the ones (${(await hidden()).join(' ')})`);
  await shot('2-covered');
  await page.locator('[data-cover="on"]').first().click();
  await page.keyboard.type('zzz');
  await page.keyboard.press('Backspace');
  ok((await hidden()).join() === ',seen,on', `${label}: a tap looks under one`);
  await bar.getByRole('button', { name: 'Show the next' }).click();
  ok(/all of it/.test(await bar.innerText()), `${label}: and Show the next brings the last, and says so`);
  await bar.getByRole('button', { name: 'Done' }).click();
  ok(await writtenOnPage(page) === before && (await hidden()).join('') === '', `${label}: nothing written was changed by covering, tapping or typing over it`);

  // --- A question of one's own -------------------------------------------------
  await page.locator('affine-paragraph').nth(1).click();
  await more(/^Ask me later/);
  const ask = page.locator('[data-study-ask]');
  ok(await ask.getByLabel('Question').inputValue() === 'What grace means' && await ask.getByLabel('Answer').inputValue() === 'A gift nobody earned',
    `${label}: the question starts from the heading and the line that was being written`);
  await ask.getByLabel('Question').fill('What does grace mean?');
  await shot('3-ask');
  await ask.getByRole('button', { name: 'Ask me later' }).click();
  ok(await page.getByText('It comes back tomorrow, in Review.').isVisible(), `${label}: it says when it comes back`);

  // --- A verse, with the Bible made small ----------------------------------------
  await page.locator('[data-study-bible-button]').click();
  const bible = page.locator('[data-study-bible]');
  await bible.locator('[data-verse="1"]').waitFor({ timeout: 20_000 });
  await bible.getByLabel('Find a place').fill('John 3:16');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelector('[data-verse="16"]')?.getAttribute('aria-pressed') === 'true', null, { timeout: 10_000 });
  await shot('4-bible-big');
  if (sheet) {
    const tall = (await bible.boundingBox()).height;
    await bible.getByRole('button', { name: /Make the Bible smaller/ }).click();
    await page.waitForTimeout(500);
    const box = await bible.boundingBox();
    ok(box.height < tall * 0.75, `${label}: the Bible can be made smaller (${Math.round(tall)}px to ${Math.round(box.height)}px)`);
    const lines = await page.locator('editor-host affine-paragraph').evaluateAll((els, top) => els.filter((el) => { const r = el.getBoundingClientRect(); return r.top > 60 && r.bottom < top; }).length, box.y);
    ok(lines >= 2, `${label}: and ${lines} lines of the writing are in sight above it`);
    await small('[data-study-bible]', 'of the small Bible');
    await shot('5-bible-small');
    // A finger on the handle does the same, so it has to be there for one.
    const grab = await page.locator('.sr-bible-grab').boundingBox();
    ok(grab.height >= 24, `${label}: the handle is ${Math.round(grab.height)}px tall, enough for a finger`);
    await page.mouse.move(grab.x + grab.width / 2, grab.y + grab.height / 2);
    await page.mouse.down();
    await page.mouse.move(grab.x + grab.width / 2, grab.y - 120, { steps: 5 });
    await page.mouse.up();
    ok(await bible.getAttribute('data-size') === 'big', `${label}: pulling the handle up makes it big again`);
  }
  await bible.getByRole('button', { name: 'Review later' }).click();
  ok(/John 3:16 \(\w+\) comes back tomorrow, in Review\./.test(await bible.innerText()), `${label}: the verse is kept, and it says when it returns`);
  await bible.getByRole('button', { name: 'Close the Bible' }).first().click();

  // --- Tomorrow ----------------------------------------------------------------
  await page.locator('.sr-bar').getByRole('button').first().click();
  await strip.waitFor();
  ok(/next is ready tomorrow/.test(await strip.innerText()), `${label}: today there is nothing to do, and it says when there is`);
  await page.clock.setSystemTime(new Date(Date.now() + 864e5));
  // Leaving the shelf and coming back is when it looks at the day again.
  for (const place of [/^Starred/, /^All pages/]) await page.getByRole('button', { name: place }).locator('visible=true').last().click();
  ok(/2 ready to remember today/.test(await strip.innerText()), `${label}: the next day both are ready (${(await strip.innerText()).replace(/\s+/g, ' ')})`);
  await shot('6-ready');
  await strip.click();
  const card = page.locator('[data-review-card]');
  ok(await card.getAttribute('data-review-card') === 'question' && await page.locator('[data-review-answer]').count() === 0, `${label}: the question comes first, without its answer`);
  await shot('7-question');
  await small('[data-study-review]', 'in Review');
  await card.getByRole('button', { name: 'Show the answer' }).click();
  ok(/A gift nobody earned/.test(await page.locator('[data-review-answer]').innerText()), `${label}: the answer is there when it is asked for`);
  for (const el of await card.locator('.sr-card-way').all()) await reads(el.locator('.sr-card-way-when'), `${label}: "${(await el.innerText()).replace(/\s+/g, ' ')}"`);
  await shot('8-answer');
  await card.getByRole('button', { name: /^Yes/ }).click();
  ok(await card.getAttribute('data-review-card') === 'verse' && /3:16/.test(await card.innerText()), `${label}: then the verse, with words to fill in`);
  ok(await card.locator('.sr-gap').count() > 3, `${label}: and some of it hidden`);
  await page.getByRole('button', { name: 'Go back to the last card' }).click();
  ok(await card.getAttribute('data-review-card') === 'question', `${label}: a wrong tap can be taken back`);
  await card.getByRole('button', { name: 'Show the answer' }).click();
  await card.getByRole('button', { name: /^Yes/ }).click();
  await shot('9-verse');
  await card.getByRole('button', { name: 'Check it' }).click();
  await card.getByRole('button', { name: /^Not yet/ }).click();
  ok(await page.locator('[data-review-done]').isVisible(), `${label}: when both are done it says so, and stops`);
  const box = page.locator('.sr-kept');
  ok(/in 3 days|on \w+day/.test(await box.innerText()) && /tomorrow/.test(await box.innerText()), `${label}: the one remembered waits longer than the one that was not`);
  await shot('10-done');
  await box.getByRole('button', { name: /^Take/ }).first().click();
  ok(await box.locator('li').count() === 1, `${label}: a card can be taken out`);
  await page.getByRole('button', { name: 'Undo' }).click();
  ok(await box.locator('li').count() === 2, `${label}: and put back`);
  await page.goBack();
  await strip.waitFor({ timeout: 5000 }).catch(() => {});
  ok(await strip.isVisible(), `${label}: Back goes to the shelf, not out of the room`);
  ok(caught.list().length === 0, `${label}: nothing went wrong underneath${caught.list().length ? `: ${caught.list().slice(0, 3).join(' | ')}` : ''}`);
  await context.close();
}

(async () => {
  const browser = await engine.launch({ ...launchOptions });
  try {
    const held = { hasTouch: true, isMobile: true };
    await Promise.all([
      walk(browser, 'phone', 'modern', { viewport: { width: 390, height: 844 }, ...held }),
      walk(browser, 'small-phone', 'classic', { viewport: { width: 320, height: 640 }, ...held }),
      walk(browser, 'tablet', 'study', { viewport: { width: 820, height: 1180 }, ...held }),
      walk(browser, 'computer', 'focus', { viewport: { width: 1280, height: 800 } }),
    ].map((w) => w.catch((e) => ok(false, String(e).slice(0, 500)))));
  } finally {
    await browser.close();
  }
  console.log(bad ? `\n${bad} check(s) failed` : '\nAll checks passed');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
