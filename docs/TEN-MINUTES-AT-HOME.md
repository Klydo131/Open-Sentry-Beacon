# Research record: ten minutes at home

Why there is a page for worship at home, why it asks for no preparation, and why
it keeps nothing. **(R)** marks a source read in full, **(A)** one of which only
a summary or a search extract was read.

None of these studies were made in this app or with its members. Whether it
helps here has not been measured.

---

## What is known

| What was found | Source |
|---|---|
| In a world survey of Adventists in 2017 and 2018, 37 in 100 had morning or evening worship at home every day, and 52 in 100 had their own devotions daily | [Global Church Member Survey](https://stewardship.adventist.org/global-church-survey—vital-spiritual-practices) (A) |
| A pastor names four things in the way: not being sure what it is for, poor planning, wanting to do it perfectly, and expecting little to come of it | [Barriers to family worship](https://servantsofgrace.org/common-barriers-to-family-worship/) (A) |
| Many parents say they lack the experience and the confidence to begin | [A denomination's toolkit for homes](https://www.crcna.org/FaithFormation/toolkits/family-faith-formation-toolkit/seven-family-faith-formation-challenges) (A) |
| The old counsel is that worship at home be short and spirited, with a few verses, questions, a song and a short prayer | [The Adventist Home](https://media4.egwwritings.org/pdf/en_AH.pdf), [Child Guidance](https://media4.egwwritings.org/pdf/en_CG.pdf) (A) |

**What these cannot show.** The surveys count what people say they do, and do not
show that one thing causes another. So the app promises nothing.

## Worked out from there

Take away everything a home has to have before it can begin, and see what is left:
a leader, a plan, a book for each person, a tune, the right words. Each of those
can be on the page. What is left for the home is being together.

| Decision | Why |
|---|---|
| Sing, Read, Talk, Pray, one at a time in large type | One phone is in the middle of the table, and several people read from it |
| The same reading for every home on the same day | Nobody chooses, nothing has to be remembered, and two homes can talk about it |
| Friday welcomes the Sabbath, and the Sabbath has a reading of its own | It is when many Adventist homes already gather |
| Two questions: one for everybody, one for the youngest. Anybody may pass | The first is about the words, with no wrong answer |
| A prayer to read, offered after "say it in your own words" | It is there for a home that has never prayed aloud |
| Every passage can be heard, read by a person | For small children, tired eyes, and people who read slowly |
| It works for one person | Many people live alone, or are the only believer at home |
| Nothing is due, and any other reading is one tap away | A missed day has to cost nothing |

## Left out, and why

- **A tick, a count, days in a row, or a reminder.** Each turns a missed evening
  into a mark against a home.
- **Telling a Guide or a leader.** What happens in a home is the home's.
- **A place to write.** The phone is for reading from. The Study Room is for
  writing.

## Where it is kept

Nothing is stored, on the device or on the server. A recording that has been heard
stays in the browser's own store of Bible files, as in the Study Room. The page
opens with no signal; a passage not heard before says it needs one to be heard,
and can be read at once.

A church should have its pastor or an elder read the questions and the prayers in
`lib/home-worship.ts` before it relies on them, as with any lesson. The page is
`components/home-worship/HomeWorship.tsx`; `tests/ten-minutes-at-home.mjs` holds
the rules above.
