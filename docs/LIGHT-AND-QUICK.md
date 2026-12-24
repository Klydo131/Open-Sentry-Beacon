# Research record: light, quick and safe to install

What was measured, what was taken away, and what keeps the weight from coming
back. **(R)** marks a source read in full, **(A)** one of which only a summary or
a search extract was read.

---

## What is known

| What was found | Source |
|---|---|
| A page should answer a tap within 200 milliseconds for three visits in four, on a phone as on a computer | [Core Web Vitals thresholds](https://web.dev/defining-core-web-vitals-thresholds/) (A) |
| An average phone takes two to five times as long as a fast one to read the same JavaScript; what is not needed yet should wait | [JavaScript start-up](https://web.dev/articles/optimizing-content-efficiency-javascript-startup-optimization?hl=en) (A) |
| A page that is ready in three seconds on an ordinary phone and network has room for roughly 365 kB of JavaScript | [The performance inequality gap](https://infrequently.org/2025/11/performance-inequality-gap-2026) (A) |
| In some countries a data plan costs a tenth of a month's income | [Building for billions](https://developer.android.com/docs/quality-guidelines/build-for-billions/data-cost?hl=ja) (A) |
| The install window shows pictures when the app offers at least one for that kind of screen | [Richer install window](https://developer.chrome.com/blog/richer-pwa-installation) (A) |
| A package can run a program of its own while it is being installed; the advice is to switch that off and install exact versions | [npm security cheat sheet](https://cheatsheetseries.owasp.org/cheatsheets/NPM_Security_Cheat_Sheet.html) (A) |

## What changed

| | Before | After |
|---|---|---|
| Heaviest page behind the door, compressed JavaScript | 428 kB | 391 kB |
| Sign-in page | 311 kB | 297 kB |
| A recording for Ten minutes at home, one minute | about 480 kB | about 240 kB |

Measured on a production build, not on members' phones. How long a page takes on
a real phone has not been measured.

**The question asked of each thing on a page was: what would break if this came a
moment later?** For the conversation and the list of changes the answer was
nothing. Both are fetched when the phone has nothing better to do, so the first
tap still opens at once, and both are kept for use with no signal.

## Left alone, and why

- **The sample church and the words of the entry pages.** Taking them apart would
  save more, and risks the pages everybody passes through. Next, and by itself.
- **The Study Room's editor.** It is the largest part and is already fetched only
  by whoever opens it. Data saver stops it being kept beforehand.
- **Shrinking finished PDFs with a general tool.** It made them smaller and threw
  away the headings a screen reader needs. The pictures are made smaller instead.

`tests/the-door-is-light.mjs` holds the limit for every page, and
`tests/the-november-2026-patches-hold.mjs` the rules about installing.
