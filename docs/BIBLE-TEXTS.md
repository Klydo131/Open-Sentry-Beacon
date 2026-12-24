# The Bible texts in the Study Room

The Study Room can open the Bible beside a page of notes. The words are in this
repository, as plain files in `public/bible/`, so reading asks no other company
for anything, costs a church nothing, and works with no signal once a book has
been opened.

## What is here, and what its owners ask

| Text | Name to print | Rights | What that asks of a copy |
|---|---|---|---|
| `public/bible/web/` | World English Bible (WEB) | Public domain. The **name** is a trademark of eBible.org. | Change nothing in the words. A changed text may not be called the World English Bible. |
| `public/bible/kjv/` | King James Version (KJV) | Public domain, except in the United Kingdom. | In the United Kingdom, printing it needs permission from the holders of the royal patent. |

Both are the 66 books. The WEB files are eBible.org's updated edition; the KJV
files are the standard text of 1769.

**Related verses** (`public/bible/related/`) are places, not words: which verses
speak of the same thing. They are [OpenBible.info's cross
references](https://www.openbible.info/labs/cross-references/), given under the
Creative Commons Attribution licence (CC BY 4.0), which asks a copy to name
them, link the licence and say what was changed. The app names them under every
list. **What was changed:** only the eight places with the most votes are kept
for a verse, none with fewer than two votes, and the 632 that run into another
chapter are left out, as is one at a verse number our texts do not have. They are readers' votes on an old public list, not a
church's teaching, and the app shows them as places to read, never as an answer.

**Read aloud** (`public/bible/aloud/`) are seven passages of John read by people,
for the guided study (`lib/study/guided.ts`). They are cut from
[LibriVox's New Testament](https://archive.org/details/web_new_testament_0811_librivox1),
whose recordings are [in the public domain in the United
States](https://librivox.org/pages/public-domain/) and may be used without
asking; in another country, check its own law. **What was changed:** cut, made
equally loud and saved smaller, with no word removed, added or moved. The
readers follow an earlier printing (John 3:16 has "one and only Son").

**Before adding a reading:** listen to all of it with the text open. A volunteer
can skip a line, and one passage was left out here because part of a verse
was missing. Then give the time each verse begins, in seconds, in
`lib/study/guided.ts`; `tests/a-guided-study-is-read-by-a-person.mjs` refuses
times that no reader could keep. Do not use a voice made by a machine.

**Only add a text you may give away.** Most modern translations, including most
in Filipino languages, belong to a publisher who has to agree in writing before
a word goes in a public repository. A church's own licence to use one in
worship does not cover that.

## What we leave out, and what we never touch

The files eBible.org publishes hold more than the text: footnotes,
cross-references, word numbers, paragraph signs and headings added by editors.
Those are left out, and so are the italics the King James Version prints on
words its translators supplied. Every word and every mark of the text stays.

A few verses in the King James Version are not in the text the World English
Bible follows: Luke 17:36, Acts 8:37, Acts 15:34 and Acts 24:7. The WEB prints
Romans 16:25-27 at Romans 14:24-26 instead. The app shows those numbers with
**not in this translation**, so nobody thinks a verse was lost.

## The files

One file a book, named by its three letter code:

```json
{ "n": "John", "c": [["", "\nIn the beginning was the Word, ..."]] }
```

`c` is the chapters in order. In a chapter, item 0 is the words above verse 1 (a
psalm's title) and item 16 is verse 16. Inside a verse, `\n` starts a new
paragraph and `\t` a new line of poetry. An empty verse is one this translation
does not have. The WEB's Psalms also have `h`, the Hebrew letter above each part
of Psalm 119: `{ "119:9": "BETH" }`.

Together they are about 8 MB, or 2.5 MB as sent. Nobody downloads them by
opening the app: a book is fetched when it is first read and then stays on the
device, and all 66 come when somebody presses **Keep the whole Bible on this
device** or looks for a word.

## Making them again

1. From [ebible.org](https://ebible.org), download the USFM zips `engwebp`
   (World English Bible Updated, 66 books) and `eng-kjv2006` (King James
   Version). Unpack each into a folder of its own.
2. Run:

   ```sh
   node scripts/build-bible.mjs web=<folder> kjv=<folder>
   ```

   It stops at any mark it does not know, rather than guess.
3. Read the differences with `git diff --word-diff public/bible`.
4. Run `node tests/the-bible-beside-the-notes.mjs`. It fails and prints the new
   digest. Put that in the test, and raise the number in `KEPT` in
   `lib/study/bible.ts` so devices that kept the old text fetch the new one.

The related places are made by `node scripts/build-related.mjs
<cross_references.txt>`, from the zip on that page; the test pins them the same
way.

The files in use now were made on 22 December 2026, from eBible.org's files
dated 21 December 2026 (WEB) and 15 November 2026 (KJV), and on 24 December 2026 from OpenBible.info's file dated
21 December 2026.
