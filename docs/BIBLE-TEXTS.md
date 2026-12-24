# The Bible in the Study Room

The Study Room can open the Bible beside a page of notes. The words are in this
repository, as plain files in `public/bible/`, so reading asks no other company
for anything, costs a church nothing, and works with no signal once a book has
been opened.

## What is here, and what its owners ask

| Text | Name to print | Rights | What that asks of a copy |
|---|---|---|---|
| `public/bible/kjv/` | King James Version (KJV) | Public domain, except in the United Kingdom. | In the United Kingdom, printing it needs permission from the holders of the royal patent. |

It is the 66 books, in the standard text of 1769.

**Why only this one?** Whoever opens the Bible here should find the words their
church teaches from. Two free modern translations were tried, and taken out on 24
December 2026:

| | King James Version | What the others had |
|---|---|---|
| Mark 7:19 | "purging all meats" | One adds "(Thus all foods are clean.)", which can be read as ending the difference between clean and unclean food. |
| Daniel 8:14 | "then shall the sanctuary be cleansed" | "properly restored" |
| Revelation 22:14 | "they that do his commandments" | "those who wash their robes" |
| John 21:15 | "I love thee" | "I have affection for you" |

These are choices scholars make for reasons, and the same teaching can be shown
from other verses. But a new member reading alone has nobody beside them to say so.

**Adding another** has to pass the verses in `tests/the-bible-beside-the-notes.mjs`,
be read at those places by a pastor or elder, and be free to give away.

**Related verses** (`public/bible/related/`) are places, not words: which verses
speak of the same thing. They are [OpenBible.info's cross
references](https://www.openbible.info/labs/cross-references/), given under the
Creative Commons Attribution licence (CC BY 4.0), which asks a copy to name
them, link the licence and say what was changed. The app names them under every
list. **What was changed:** only the eight places with the most votes are kept
for a verse, none with fewer than two votes, and the 632 that run into another
chapter are left out, as is one at a verse number our texts do not have. They are readers' votes on an old public list, not a
church's teaching, and the app shows them as places to read, never as an answer.

**Read aloud** (`public/bible/aloud/`) are 35 passages from the King James
Version: seven of John for the guided study (`lib/study/guided.ts`) and 28 for ten
minutes at home (`lib/home-worship.ts`), read by Michael Armenta [for LibriVox](https://archive.org/details/bible_kjv_complete_2001_librivox).
LibriVox recordings are [in the public domain in the United
States](https://librivox.org/pages/public-domain/). In another country, check its
own law.

**What was changed:** cut, made equally loud and saved smaller, with no word
removed, added or moved.

**Before adding a reading:** know who the reader is, and that the recording may be
cut and given away. Free to hear is not enough: one King James recording may
only be passed on whole, and another names no reader. Then listen to all of it with
the text open, and give the time each verse begins, in seconds, in
`lib/study/guided.ts` or `lib/home-worship-text.json`. Two checks refuse times that
no reader could keep: `tests/a-guided-study-is-read-by-a-person.mjs` and
`tests/ten-minutes-at-home.mjs`. Do not use a voice made by a machine.

**Only add a text you may give away.** Most modern translations, including most
in Filipino languages, belong to a publisher who has to agree in writing before
a word goes in a public repository. A church's own licence to use one in
worship does not cover that.

## What we leave out, and what we never touch

The files these are made from hold more than the text: footnotes,
cross-references, word numbers, paragraph signs and headings added by editors.
Those are left out, and so are the italics the King James Version prints on
words its translators supplied. Every
word and every mark of the text stays.

## The files

One file a book, named by its three letter code:

```json
{ "n": "John", "c": [["", "\nIn the beginning was the Word, ..."]] }
```

`c` is the chapters in order. In a chapter, item 0 is the words above verse 1 (a
psalm's title) and item 16 is verse 16. Inside a verse, `\n` starts a new
paragraph and `\t` a new line of poetry. An empty verse is one this translation
does not have. A book can also have `h`,
words that stand above a later verse: `{ "119:9": "BETH" }`.

It is about 4 MB, or 1.3 MB as sent. Nobody downloads them by
opening the app: a book is fetched when it is first read and then stays on the
device, and all 66 come when somebody presses **Keep the whole Bible on this
device** or looks for a word.

## Making them again

1. Download the USFM zip `eng-kjv2006` (King James Version) from
   [ebible.org](https://ebible.org) and unpack it into a folder of its own.
2. Run:

   ```sh
   node scripts/build-bible.mjs kjv=<folder>
   ```

   It stops at any mark it does not know, rather than guess.
3. Read the differences with `git diff --word-diff public/bible`.
4. Run `node tests/the-bible-beside-the-notes.mjs`. It fails and prints the new
   digest. Put that in the test, and raise the number in `KEPT` in
   `lib/study/bible.ts` so devices that kept the old text fetch the new one.

The related places are made by `node scripts/build-related.mjs
<cross_references.txt>`, from the zip on that page; the test pins them the same
way.

The KJV files were made on 22 December 2026 from eBible.org's files dated 15
November 2026.
The related places were made on 24 December 2026 from OpenBible.info's file dated 21
December 2026.
