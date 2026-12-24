// The Bible beside the notes in the Study Room, used the way a person would.
//
// What only a browser can say: that the Bible is not fetched until it is
// opened, that a verse lands on the page where the writing was, that one Undo
// takes it off again and leaves the writing, that the page and the panel fit
// each other on a phone, a tablet and a computer, and that a book once read
// opens with no signal.
//
//   npm run build && node scripts/run-next.mjs start -p 4415
//   node tests/e2e/study-bible.js 4415 [folder for screenshots]

const fs = require('node:fs');
const { browser: engine, launchOptions, pageErrors } = require('./_playwright');
const { signInAsExplorer, openStudyRoom, newPage, writtenOnPage, shelfRows, backToShelf } = require('./_study');

const BASE = `http://localhost:${process.argv[2] || '4415'}`;
const SHOTS = process.argv[3] || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let bad = 0;
const ok = (c, m) => { if (!c) bad++; console.log(`${c ? 'OK ' : 'BAD'} ${m}`); };

/** The blocks on the page, in order: "quote: words", "text: words". */
const blocks = (page) => page.locator('editor-host affine-paragraph').evaluateAll((els) => els.map((el) => {
  const kind = el.querySelector('.affine-paragraph-rich-text-wrapper')?.classList.contains('quote') ? 'quote' : 'text';
  return `${kind}: ${el.innerText.replace(/\u200B/g, '').trim()}`;
}));

async function walk(browser, label, options) {
  const phone = options.viewport.width < 600;
  const beside = options.viewport.width >= 1100;
  const context = await browser.newContext(options);
  await context.addInitScript(() => { try { localStorage.setItem('beacon-install-snoozed-until', String(Date.now() + 864e6)); } catch { /* about:blank */ } });
  const page = await context.newPage();
  const caught = pageErrors(page);
  const asked = [];
  page.on('request', (r) => { const p = new URL(r.url()).pathname; if (p.startsWith('/bible/')) asked.push(p); });
  const shot = async (name) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${label}-${name}.png` }); };

  await signInAsExplorer(page, BASE);
  await openStudyRoom(page, BASE, 'simple');
  await shot('0-room');
  if (phone) {
    const first = await shelfRows(page).first().boundingBox();
    ok(first && first.y + 60 <= options.viewport.height, `${label}: the shelf of pages is on the first screen (first page at ${Math.round(first?.y ?? -1)}px of ${options.viewport.height})`);
    const cards = await page.locator('.sr-start-card').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
    ok(cards.length === 4 && cards.every((h) => h >= 44), `${label}: and the four ways to start are still big enough to tap (${cards.map(Math.round).join(', ')}px)`);
  }

  await newPage(page);
  await page.locator('affine-paragraph').first().click();
  await page.keyboard.type('Before the verse');
  await page.keyboard.press('Enter');
  await page.keyboard.type('After the verse');
  // Back to the first line, which is where the quote belongs.
  await page.locator('affine-paragraph').first().click();
  await page.waitForTimeout(700);
  ok(asked.length === 0, `${label}: nothing of the Bible is fetched before it is opened`);

  // --- Opening it, and getting to a place -----------------------------------
  const button = page.locator('[data-study-bible-button]');
  await button.click();
  const bible = page.locator('[data-study-bible]');
  await bible.locator('[data-verse="1"]').waitFor({ timeout: 20_000 });
  ok(asked.length === 1, `${label}: opening it fetches one book, not the Bible (${asked.join(', ')})`);
  const box = await bible.boundingBox();
  const paper = await page.locator('.sr-paper').boundingBox();
  if (beside) ok(paper.x + paper.width <= box.x + 1, `${label}: it stands beside the page, not over it (page ends ${Math.round(paper.x + paper.width)}, Bible starts ${Math.round(box.x)})`);
  else ok(box.y > 150 && Math.abs(box.y + box.height - options.viewport.height) < 2, `${label}: it lies over the foot of the screen, with the page above it (its top is at ${Math.round(box.y)}px)`);
  await shot('1-open');

  await bible.getByLabel('Find a place').fill('Juan 3:16');
  await page.keyboard.press('Enter');
  const verse = (n) => bible.locator(`[data-verse="${n}"]`);
  await page.waitForFunction(() => document.querySelector('[data-verse="16"]')?.getAttribute('aria-pressed') === 'true', null, { timeout: 10_000 }).catch(() => {});
  ok(await bible.getByLabel('Chapter', { exact: true }).inputValue() === '3' && await verse(16).getAttribute('aria-pressed') === 'true',
     `${label}: "Juan 3:16" opens John 3 with verse 16 chosen`);
  const inView = await verse(16).evaluate((el) => {
    const a = el.getBoundingClientRect(); const b = el.closest('[data-bible-page]').getBoundingClientRect();
    return a.top >= b.top - 1 && a.bottom <= b.bottom + 1;
  });
  ok(inView, `${label}: and in view`);
  await verse(17).click();
  ok(/John 3:16-17/.test(await bible.getByRole('status').last().innerText()), `${label}: tapping the next verse adds it (John 3:16-17)`);
  await shot('2-chosen');

  // THE BUTTON THAT MATTERS CAN BE READ IN EVERY LOOK. White on a dark look's
  // pale blue measured 1.5:1 when this was first drawn.
  if (phone) {
    const faint = await page.evaluate(() => {
      const root = document.documentElement;
      const was = root.dataset.uiTheme;
      const light = (c) => {
        const [r, g, b] = c.match(/[\d.]+/g).map(Number).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const out = [];
      for (const look of ['classic', 'modern', 'beacon', 'study', 'focus', 'aero-dark']) {
        root.dataset.uiTheme = look;
        const s = getComputedStyle(document.querySelector('.sr-bible-button--main'));
        const [a, b] = [light(s.color), light(s.backgroundColor)];
        const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        if (ratio < 4.5) out.push(`${look} ${ratio.toFixed(1)}`);
      }
      if (was === undefined) delete root.dataset.uiTheme; else root.dataset.uiTheme = was;
      return out;
    });
    ok(faint.length === 0, `${label}: "Add to my page" can be read in every look (${faint.join(', ') || 'all 4.5:1 or more'})`);
  }
  const cut = await bible.locator('button:visible').evaluateAll((els) => els.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent.trim()));
  ok(cut.length === 0, `${label}: and no button's words run out of it (${cut.join(', ') || 'none'})`);
  const small = await bible.locator('button:visible, select:visible').evaluateAll((els) => els
    .map((el) => ({ name: el.getAttribute('aria-label') || el.textContent.trim(), h: el.getBoundingClientRect().height, w: el.getBoundingClientRect().width }))
    .filter((b) => b.h < 43.5 || b.w < 43.5).map((b) => `${b.name} ${Math.round(b.w)}x${Math.round(b.h)}`));
  ok(small.length === 0, `${label}: every control is a finger wide (${small.join(', ') || 'all 44px or more'})`);

  if (!phone) {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await bible.getByRole('button', { name: 'Copy' }).click();
    await page.waitForTimeout(300);
    ok(/John 3:16-17 \(WEB\)$/.test(await page.evaluate(() => navigator.clipboard.readText()))
      && /Copied/.test(await bible.getByRole('status').last().innerText()), `${label}: Copy takes the words and their place`);
  }

  // --- Verses that speak of the same thing ---------------------------------------
  await bible.getByRole('button', { name: 'Related verses' }).click();
  const related = bible.locator('[data-bible-related]');
  await related.waitFor({ timeout: 10_000 });
  await page.waitForFunction(() => { const s = [...document.querySelectorAll('[data-bible-related] .sr-bible-snip')]; return s.length > 5 && s.every((e) => e.textContent !== '…'); }, null, { timeout: 20_000 }).catch(() => {});
  const listed = await related.locator('li').allInnerTexts();
  ok(listed.length === 12 && listed.some((t) => /Romans 5:8[\s\S]*God commends his own love/.test(t)) && listed.every((t) => t.split('\n').pop().length > 10),
     `${label}: Related verses lists other places with their words (${listed.length}, Romans 5:8 among them)`);
  await shot('2b-related');
  await related.getByRole('button', { name: /Romans 5:8/ }).click();
  await page.waitForFunction(() => document.querySelector('[data-study-bible] h2')?.textContent === 'Romans 5', null, { timeout: 10_000 }).catch(() => {});
  ok(await verse(8).getAttribute('aria-pressed') === 'true', `${label}: tapping one opens it with the verse chosen`);
  await shot('2c-opened');
  await bible.getByRole('button', { name: 'Back to John 3:16-17' }).click();
  await page.waitForFunction(() => document.querySelector('[data-study-bible] h2')?.textContent === 'John 3', null, { timeout: 10_000 }).catch(() => {});
  ok(await verse(16).getAttribute('aria-pressed') === 'true' && await verse(17).getAttribute('aria-pressed') === 'true', `${label}: and one press goes back to where it began`);

  // --- On to the page ----------------------------------------------------------
  await bible.getByRole('button', { name: 'Add to my page' }).click();
  await page.waitForTimeout(600);
  let on = await blocks(page);
  ok(on.length === 3 && on[0] === 'text: Before the verse' && /^quote: For God so loved the world[\s\S]*saved through him\.\s*John 3:16-17 \(WEB\)$/.test(on[1]) && on[2] === 'text: After the verse',
     `${label}: the quote lands after the line last written on, with its place under it (${on.map((b) => b.slice(0, 28)).join(' | ')})`);
  const seen = await page.evaluate(() => {
    const quote = [...document.querySelectorAll('editor-host affine-paragraph')][1].getBoundingClientRect();
    const sheet = document.querySelector('[data-study-bible]').getBoundingClientRect();
    const bar = document.querySelector('.sr-formatbar').getBoundingClientRect();
    return { from: Math.round(quote.top), bar: Math.round(bar.bottom), until: Math.round(sheet.left > 0 ? innerHeight : sheet.top) };
  });
  ok(seen.from >= seen.bar - 1 && seen.from + 24 <= seen.until, `${label}: and it can be seen landing (it starts at ${seen.from}px, between ${seen.bar} and ${seen.until})`);
  await shot('3-added');

  // A second one goes under the first, not back at the caret.
  await verse(18).click();
  await bible.getByRole('button', { name: 'Add to my page' }).click();
  await page.waitForTimeout(600);
  on = await blocks(page);
  ok(on.length === 4 && /John 3:18/.test(on[2]), `${label}: the next verse goes under the first`);
  await bible.getByRole('button', { name: 'Undo' }).click();
  await page.waitForTimeout(400);
  on = await blocks(page);
  ok(on.length === 3 && !on.join().includes('John 3:18'), `${label}: Undo beside the message takes that one off again`);

  if (beside) {
    // THE KEYBOARD'S UNDO: one press for one quote, and the writing stays.
    await verse(19).click();
    await bible.getByRole('button', { name: 'Add to my page' }).click();
    await page.waitForTimeout(700);
    await page.locator('affine-paragraph').first().click();
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(500);
    on = await blocks(page);
    ok(on.length === 3 && /John 3:16-17/.test(on[1]) && on[2] === 'text: After the verse', `${label}: Ctrl+Z takes one quote off in one step, and nothing else`);
  }

  // --- By keyboard ----------------------------------------------------------------
  await verse(1).focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Space');
  ok(await verse(2).getAttribute('aria-pressed') === 'true' && await bible.locator('.sr-verse[tabindex="0"]').count() === 1,
     `${label}: the arrows move from verse to verse, Space chooses, and a chapter is one stop for Tab`);

  // --- From memory -------------------------------------------------------------------
  await bible.getByRole('button', { name: 'From memory' }).click();
  const memory = bible.locator('[data-bible-memory]');
  const gaps = memory.locator('.sr-gap');
  const some = await gaps.count();
  await shot('4-memory');
  const spill = await memory.locator('.sr-seg > button').evaluateAll((els) => els.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent));
  ok(spill.length === 0, `${label}: the three steps fit their buttons (${spill.join(', ') || 'all of them'})`);
  await memory.getByRole('button', { name: 'First letters' }).click();
  const more = await gaps.count();
  const first = await gaps.first().innerText();
  await gaps.first().click();
  const peeked = await gaps.first().innerText();
  ok(some > 0 && more > some && first.replace(/_/g, '').length < peeked.length && !/_/.test(peeked), `${label}: each step hides more (${some}, then ${more}), and a tapped gap shows its word (${first} is ${peeked})`);
  await memory.getByRole('button', { name: 'All hidden' }).click();
  ok(/^[^A-Za-z]*$/.test(await memory.locator('.sr-bible-text').innerText()), `${label}: the last step hides every word`);
  await shot('5-memory-hidden');
  await memory.getByRole('button', { name: 'Back to the chapter' }).click();

  // --- The other translation, and a verse this one does not have ----------------------
  await bible.getByLabel('Find a place').fill('Acts 8:37');
  await page.keyboard.press('Enter');
  await bible.locator('[data-verse-none="37"]').waitFor({ timeout: 10_000 });
  ok(/not in this translation/.test(await bible.locator('[data-verse-none="37"]').innerText()), `${label}: a verse this translation does not have says so`);
  await bible.getByRole('button', { name: /King James/ }).click();
  await verse(37).waitFor({ timeout: 10_000 });
  ok(/If thou believest/.test(await verse(37).innerText()), `${label}: and the King James Version shows it, at the same place`);
  await bible.getByRole('button', { name: /World English/ }).click();

  // --- Poetry, and the ends of a book ---------------------------------------------------
  await bible.getByLabel('Book', { exact: true }).selectOption('PSA');
  await bible.getByLabel('Chapter', { exact: true }).selectOption('23');
  await page.waitForFunction(() => /Psalm 23/.test(document.querySelector('[data-study-bible] h2')?.textContent ?? ''));
  await page.waitForTimeout(300);
  await shot('6-psalm');
  await bible.getByLabel('Book', { exact: true }).selectOption('MAL');
  await bible.getByLabel('Chapter', { exact: true }).selectOption('4');
  await bible.getByRole('button', { name: 'The next chapter' }).click();
  await page.waitForFunction(() => /Matthew 1/.test(document.querySelector('[data-study-bible] h2')?.textContent ?? ''), null, { timeout: 10_000 }).catch(() => {});
  ok(await bible.locator('h2').innerText() === 'Matthew 1', `${label}: the chapter after Malachi 4 is Matthew 1`);

  // --- Finding words ---------------------------------------------------------------------
  await bible.getByLabel('Find a place').fill('Jesus wept');
  await page.keyboard.press('Enter');
  const found = bible.locator('[data-bible-found]');
  await found.waitFor({ timeout: 60_000 });
  await shot('7-found');
  ok(await found.getByRole('button', { name: /John 11:35/ }).count() === 1, `${label}: "Jesus wept" finds John 11:35`);
  await found.getByRole('button', { name: /John 11:35/ }).click();
  await verse(35).waitFor({ timeout: 10_000 });
  ok(await verse(35).getAttribute('aria-pressed') === 'true', `${label}: and tapping it opens the chapter with the verse chosen`);

  // --- No signal: looking through it kept every book ---------------------------------------
  await context.setOffline(true);
  await bible.getByLabel('Book', { exact: true }).selectOption('OBA');
  await verse(21).waitFor({ timeout: 10_000 }).catch(() => {});
  ok(await verse(21).count() === 1, `${label}: with no signal, a book it has kept still opens`);
  ok(await bible.locator('[data-bible-kept]').count() === 1, `${label}: and it says the whole translation is on this device`);
  await bible.getByRole('button', { name: /King James/ }).click();
  await page.waitForTimeout(600);
  ok(/not on this device yet/.test(await bible.locator('[data-bible-page]').innerText()), `${label}: one it has not says so, in words`);
  await shot('8-no-signal');
  await bible.getByRole('button', { name: /World English/ }).click();
  await context.setOffline(false);

  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  ok(over <= 0, `${label}: nothing runs off the side (${over}px over)`);

  // --- Putting it away -------------------------------------------------------------------------
  if (beside) await page.keyboard.press('Escape');
  else await page.goBack();
  await page.waitForTimeout(500);
  if (beside && await bible.count()) await bible.getByRole('button', { name: 'Close the Bible' }).click();
  ok(await bible.count() === 0 && await page.locator('.sr-paper').count() === 1, `${label}: ${beside ? 'it closes' : 'Back puts the Bible away'}, and the page is still open`);
  await shot('9-after');
  await button.click();
  await bible.locator('[data-verse="1"]').waitFor({ timeout: 10_000 });
  ok(await bible.getByLabel('Book', { exact: true }).inputValue() === 'OBA', `${label}: opened again, it is where it was left`);
  await bible.getByRole('button', { name: 'Close the Bible' }).click();
  ok(await button.evaluate((el) => el === document.activeElement), `${label}: closing it gives the focus back to its button`);
  ok(/John 3:16-17/.test(await writtenOnPage(page)), `${label}: and the verse is still on the page`);
  await backToShelf(page);

  const errors = caught.list();
  ok(errors.length === 0, `${label}: no page errors${errors.length ? `: ${errors.slice(0, 2).join(' | ')}` : ''}`);
  await context.close();
}

(async () => {
  const browser = await engine.launch(launchOptions);
  try {
    await walk(browser, 'phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await walk(browser, 'tablet', { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true });
    await walk(browser, 'computer', { viewport: { width: 1366, height: 768 } });
  } finally {
    await browser.close();
  }
  console.log(bad ? `\n${bad} check(s) failed` : '\nAll checks passed');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
