# Research record: the Study Room

Why the Study Room's tools are the ones they are: what was read, what was built
because of it, and what was left out. **(R)** marks a source read in full,
**(A)** one of which only the abstract or summary was read.

None of the studies below were made in this app or with its members. They say
what has helped other learners. Whether it helps here has not been measured.

---

## What helps somebody keep what they study

| What was found | Source | What the room does |
|---|---|---|
| Trying to remember, and coming back after some days, are the two best supported of ten common ways to study. Marking and rereading are among the weakest | [Dunlosky, 2013](https://www.aft.org/ae/fall2013/dunlosky) (A); a review of highlighting: [2021](https://link.springer.com/10.1007/s10648-021-09654-1) (A) | **Review** brings a verse or a question back after 1, 3, 7, 14, 30, 60 and 120 days, and asks before it shows. Marking alone is not offered in the reader: a tap on a paragraph asks for something in the person's own words |
| Coming back after a gap helped learners in medicine and health | [2024](https://doi.org/10.1111/tct.70353), [2023](https://doi.org/10.1007/s10459-023-10274-3) (A, found through PubMed) | The same |
| Explaining a text to yourself helps: g = .55 over 64 studies | [Bisra and others, 2018](https://www.gwern.net/doc/psychology/spaced-repetition/2018-bisra.pdf) (R) | Tap a paragraph: **Say what it means** |
| Students who wrote questions remembered more than those who reread (56% against 42%) | [Summary, 2020](https://bps.org.uk/research-digest/these-two-revision-strategies-can-prepare-you-exam-much-better-just-restudying-your) (A) | Tap a paragraph: **Ask me later** |
| A streak can become the point, and losing one a reason to stop | [An essay on streaks](https://thedecisionlab.com/insights/consumer-insights/streak-creep-the-perils-of-too-much-gamification) (A) | Review has no scores and no streaks, and never says a card is late |

How to write a good card, which the wording of the forms follows:
[one idea at a time](https://andymatuschak.org/prompts/) (R).

## Reading a book or a PDF

**People ask for pages that turn.** Studies of turning pages against scrolling
disagree about whether it helps understanding
([a review, 2018](https://www.uv.es/lasalgon/papers/Delgado%202018%20dont%20throw%20away%20your%20printed%20books.pdf) (A),
[2022](https://link.springer.com/10.1007/s11145-022-10328-9) (A),
[2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6384527) (A)). So **Book** is there
because it is pleasant, beside **Scroll**, and nothing says it makes anybody
learn more.

**Words** exists because a PDF is a picture of small print:

- Print must be large enough before a person can read at full speed
  ([a review](https://pmc.ncbi.nlm.nih.gov/articles/PMC3428264/) (R)).
- Text a person enlarges should not have to be pushed sideways to read
  ([WCAG 2.2, Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) (R)).

**Find** puts the contents, the bookmarks and a word to look for in one place,
because an overview helps people find their way in a long text
([2001](https://hjemmesider.diku.dk/~kash/papers/CHI2001_hornbaek.pdf) (A)). Every
jump leaves a way back.

**The note is written over the passage it is about**, so nobody has to hold one
in mind while looking at the other
([on split attention](https://springeropen.altmetric.com/details/34917578) (A)).

### How the page turns

`lib/page-turn.ts` draws the sheet itself, with no library and no 3-D. The held
edge rolls over a bend shaped like a cylinder and lies down on the other side.
Two rules make it look like paper:

1. **Paper does not stretch.** The held point is never farther from either end of
   the spine than it is on the flat page.
2. **The page is held where the finger is.** The bend is worked out from that,
   and not the other way about.

`tests/a-page-turns-like-paper.mjs` tries both over three thousand ways of
holding the page. What was read about it:
[a case study](https://web.dev/case-studies/20things-pageflip) (A) and
[a write-up of the bend](https://dev.to/undolog/mantine-book-grab-any-edge-turn-any-page-n74) (A).

Somebody who has asked their device for less movement sees the next page at
once: a page flip is the example the guidance gives
([WCAG, Animation from Interactions](https://w3.org/WAI/WCAG21/Understanding/animation-from-interactions) (A)).

**Measured** on a processor slowed six times: half of the frames took 16.7
thousandths of a second or less and 95% took under 85. The first frame of a turn
was the slowest, up to 200. A phone found to be slow draws the moving page with
fewer dots. No real phone has been timed.

### What it cannot do

- A PDF does not say where its paragraphs are. **Words** works them out from the
  gaps between lines, and gets some tables and verse wrong. **Picture** is one
  tap away.
- A page that is a photograph has no words to enlarge, find or tap, and the app
  says so.

## A guided study that is read aloud (24 December 2026)

**What was known.** Explaining a thing to yourself helps you learn it (g = .55
over 64 studies: [2018](https://doi.org/10.1007/s10648-018-9434-x) (A)). Hearing
while reading helps most people only a little (g = .18), though it may help
those who find reading hard
([2023](https://files.eric.ed.gov/fulltext/EJ1403866.pdf) (A)). Learners rate a
human voice as more human and more engaging, even where they learn as much from
a good made one
([2025](https://link.springer.com/article/10.1007/s10639-025-13654-x) (A)).

**What was decided from it.** The voice is there to welcome people in, and the
questions do the teaching. Scripture does not change, so one good human reading
can serve everybody, and nothing has to make a voice at all. The passage is put
away for the question that asks for it in one's own words. No study was found of
lighting each verse as it is read; that is a judgement, not a finding.

**Which recording.** Free recordings of two free Bibles were compared for rights,
a named reader, pace and noise. For the King James Version one reader was
chosen out of four: 116 to 142 words a minute, almost no hiss, and in the
public domain. For the Berean Standard Bible one of three was chosen: 139 to 153
words a minute, with the widest rise and fall in the voice of the three.
Measurements do not say whether a voice is pleasant; people have to. **Slower** plays at 85 hundredths of
the pace.

## Left out, and why

| Idea | Why not |
|---|---|
| Words with half their letters in bold | It did not help readers ([2024](https://research.vu.nl/en/publications/no-bionic-reading-does-not-work/) (A)) |
| A special typeface for dyslexia | No gain once spacing was the same ([2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC5934461/) (R)) |
| Speed reading | Understanding falls as speed rises ([2016](https://journals.sagepub.com/doi/pdf/10.1177/1529100615623267) (A)) |
| Answers written by a machine | The studying is the point, and a Guide is there to ask |

## Next, if it is wanted

- **Reading aloud** helps some people who find reading hard
  (d = .35, less after correction: [2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC5494021/) (R))
  and makes little difference to others
  ([g = .06](https://files.eric.ed.gov/fulltext/EJ1403866.pdf) (R)). Some voices
  send the words to a server, so only a voice that says it is
  [on the device](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService)
  could be used.
- **Related verses**: an open list exists
  ([OpenBible.info](https://www.openbible.info/labs/cross-references/), CC BY).
- **The words behind the words**: open Hebrew and Greek data exists
  ([STEPBible](https://github.com/STEPBible/STEPBible-Data), CC BY).
