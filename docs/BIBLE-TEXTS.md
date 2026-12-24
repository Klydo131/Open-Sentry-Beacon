# The Bible texts in the Study Room

The Study Room can open the Bible beside a page of notes. The words are in this
repository, as plain files in `public/bible/`, so reading asks no other company
for anything, costs a church nothing, and works with no signal once a book has
been opened.

## What is here, and what its owners ask

| Text | Name to print | Rights | What that asks of a copy |
|---|---|---|---|
| `public/bible/kjv/` | King James Version (KJV) | Public domain, except in the United Kingdom. | In the United Kingdom, printing it needs permission from the holders of the royal patent. |
| `public/bible/bsb/` | Berean Standard Bible (BSB) | [Public domain since 30 April 2023](https://berean.bible/licensing.htm). | Nothing. |

Both are the 66 books. The KJV is the standard text of 1769, and it opens first.
The BSB is in today's English and reads much like the modern Bibles sold in
shops, which belong to publishers and cannot be given away here.

**Why not the World English Bible?** It was here for two days. In John 21 it has
Peter answer Jesus with "I have affection for you", where the familiar English
Bibles say "I love you". It was taken out on 24 December 2026.

**Words a teacher should know about.** The two follow different Greek copies in
places, so they differ at Revelation 22:14 (KJV "do his commandments", BSB "wash
their robes") and in the sixteen verses listed below. At Daniel 8:14 the KJV has
"cleansed" and the BSB "properly restored". At Hebrews 9:12 the KJV has "the holy
place" and the BSB "the Most Holy Place". For a study that rests on the exact words of
one of these, open the King James Version, or read both.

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
for the guided study (`lib/study/guided.ts`), once in each Bible:

- **KJV:** Michael Armenta, [for LibriVox](https://archive.org/details/bible_kjv_complete_2001_librivox),
  whose recordings are [in the public domain in the United
  States](https://librivox.org/pages/public-domain/). In another country, check
  its own law.
- **BSB:** Barry Hays. The recordings are [dedicated to the public
  domain](https://bereanbible.com/audio/) (CC0 1.0).

**What was changed:** cut, made equally loud and saved smaller, with no word
removed, added or moved.

**Before adding a reading:** know who the reader is, and that the recording may be
cut and given away. Free to hear is not enough: one King James recording may
only be passed on whole, and another names no reader. Then listen to all of it with
the text open, and give the time each verse begins, in seconds, in
`lib/study/guided.ts`; `tests/a-guided-study-is-read-by-a-person.mjs` refuses
times that no reader could keep. Do not use a voice made by a machine.

**Only add a text you may give away.** Most modern translations, including most
in Filipino languages, belong to a publisher who has to agree in writing before
a word goes in a public repository. A church's own licence to use one in
worship does not cover that.

## What we leave out, and what we never touch

The files these are made from hold more than the text: footnotes,
cross-references, word numbers, paragraph signs and headings added by editors.
Those are left out, and so are the italics the King James Version prints on
words its translators supplied, and the marks the Berean puts round them. Every
word and every mark of the text stays.

Sixteen verses of the King James Version are not in the Berean, as in most modern
translations, because the oldest copies do not have them: Matthew 17:21, 18:11
and 23:14; Mark 7:16, 9:44, 9:46, 11:26 and 15:28; Luke 17:36 and 23:17; John
5:4; Acts 8:37, 15:34, 24:7 and 28:29; Romans 16:24. The app shows those numbers with
**not in this translation**, so nobody thinks a verse was lost.

## The files

One file a book, named by its three letter code:

```json
{ "n": "John", "c": [["", "\nIn the beginning was the Word, ..."]] }
```

`c` is the chapters in order. In a chapter, item 0 is the words above verse 1 (a
psalm's title) and item 16 is verse 16. Inside a verse, `\n` starts a new
paragraph and `\t` a new line of poetry. An empty verse is one this translation
does not have. The BSB's Psalms also have `h`, the Hebrew letter above each part
of Psalm 119: `{ "119:9": "BETH" }`.

Together they are about 8 MB, or 2.5 MB as sent. Nobody downloads them by
opening the app: a book is fetched when it is first read and then stays on the
device, and all 66 come when somebody presses **Keep the whole Bible on this
device** or looks for a word.

## Making them again

1. Download the USFM zips: `eng-kjv2006` (King James Version) from
   [ebible.org](https://ebible.org), and `bsb_usfm.zip` (Berean Standard Bible)
   from [bereanbible.com](https://bereanbible.com). Unpack each into a folder of
   its own.
2. Run:

   ```sh
   node scripts/build-bible.mjs kjv=<folder> bsb=<folder>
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
November 2026. The BSB files were made on 24 December 2026 from files dated 19
November 2026, and compared word for word with the plain text on the same site.
The related places were made the same day from OpenBible.info's file dated 21
December 2026.
