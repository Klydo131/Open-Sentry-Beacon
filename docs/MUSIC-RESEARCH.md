# The Music room: what was looked at, and what was built

Asked for on 4 October 2026:

> Can we create another room for music for music lovers and choir, Put the main
> Audio tools to it, take out the audio tools from the library ... I want a
> tuner, a piece scanner, and beat maker (where you can track the beat like a
> conductor). Research all of this, make sure to see open source to use if
> possible and make your own in Hope Beacon, make sure the features are Stable
> to use too, less bugs, organized, easy to understand for developers, and it's
> safe and not exploitable.

This file records what open-source work was considered for each tool, what was
used, what was written here instead, and why. It is for the next developer, so
they know which doors were already tried.

## The rules every choice had to meet

These come from the app as it already was, not from the Music room:

- **The security policy stays as it is.** `next.config.mjs` allows scripts only
  from this site and does not allow WebAssembly to be compiled
  (`wasm-unsafe-eval`) or code to be evaluated (`unsafe-eval`). Anything that
  needs either is out unless the founder decides the policy should change.
- **The Music room never uses the camera.** `Permissions-Policy` allows the
  camera and the microphone for this site only (`camera=(self)`,
  `microphone=(self)`), which calls and voice messages need; no embedded frame
  can ask for either.
- **Nothing is sent anywhere.** The room never talks to the church's database or
  any other server. Everything is worked out on the phone.
- **Every dependency is pinned, MIT or similar, runs nothing on install, and is
  locked by hash.** `tests/dependency-licences.mjs` and
  `tests/the-music-room.mjs` hold this.

## What was used

| Tool | Open-source used | Licence | Why |
|---|---|---|---|
| Tuner, finding the pitch | **pitchy 4.1.0** (with fft.js 4.0.4) | MIT | Implements the McLeod pitch method, which is accurate on a held voice and fast enough for every frame. Small, plain JavaScript, no WebAssembly, no install script. |
| Opening a music PDF (6 October 2026) | **pdf.js 6.4.299** (`pdfjs-dist`, Mozilla) | Apache-2.0 | The PDF reader inside Firefox. It reads the file in a worker and hands back every character and line it draws; nothing else does that safely in a browser. No WebAssembly once told so, no code built from strings in version 6, no install script. Downloaded only by somebody who opens a PDF (see below). |

pdf.js lists one optional package, `@napi-rs/canvas` (MIT, about 34 MB, no
install script), which it loads only when it runs under Node. npm installs it
on developers' machines and in CI; it is never part of the app a phone
downloads. Everything else below was written for this project, in
`lib/music/`, with no dependencies.

## What was considered and not used

"Measured here" means it was installed or read in this repository on
4 October 2026. "From its documentation" means it was not installed, and the
reason comes from what the project says about itself.

| For | Project | Licence | Why not | Measured here? |
|---|---|---|---|---|
| Showing a score | OpenSheetMusicDisplay | BSD-3 | *Version 1, in October. Version 3 is used since 22 December 2026: see [Sheet music and practice](#sheet-music-and-practice-22-december-2026).* Installing it brought 82 packages, including an optional one (`gl`) with a native install script; about 1.3 MB of code; and code paths that use `eval`/`new Function`, which the security policy forbids. | Measured here |
| Showing a score | Verovio | LGPL-3.0 | C++ compiled to WebAssembly, so it needs `wasm-unsafe-eval` in the security policy. | From its documentation |
| Showing a score | VexFlow | MIT | Draws notation, but does not read MusicXML on its own; reading and laying out a score on top of it is the large part of the work. | From its documentation |
| Pitch | aubio | GPL-3.0 | A C library; in a browser it means WebAssembly. | From its documentation |
| Pitch | CREPE (and ml5.js's pitch detection) | MIT | A trained model that has to be downloaded and run, which is far more than a tuner needs and is a network fetch the room otherwise never makes. | From its documentation |
| Metronome | Tone.js | MIT | A whole audio framework for one job the browser's own audio clock already does well. | From its documentation |
| Page scanner | jscanify | MIT | Built on OpenCV.js, which is WebAssembly of several megabytes. | From its documentation |
| Notes from a photo (OMR) | An open-source desktop reader | AGPL-3.0 | It runs on a computer or a server; it cannot run on a phone, so a photo would have to be sent to a server. | From its documentation |
| Notes from a photo (OMR) | An open-source deep-learning reader | MIT | It needs Python and models far too large for a phone: the same problem. | From its documentation |
| Notes from a PDF | A reader on a server, or a hosted reading service | AGPL-3.0 / paid | The PDF would leave the phone. Offered to the founder on 6 October 2026 with reading on the phone; the founder chose the phone. | From their documentation |

## What was written here, and how it stays safe

| File | What it does | What keeps it safe |
|---|---|---|
| `lib/music/notes.ts` | Frequency to note name and cents, concert pitch 400–480 Hz | Pure arithmetic; refuses anything that is not a real frequency |
| `lib/music/tuner.ts` | Opens the microphone, measures, smooths, lets go | Asks only after Start; sound only, no video; never connected to the speaker or recorded; every track stopped on Stop, on leaving, and when the phone locks or switches app |
| `lib/music/pitch-tracker.ts` | The tuner's ear: McLeod's curve from pitchy's autocorrelation, read to half the window; overtones, vibrato and octave slips handled (see How exact the tuner is) | Pure arithmetic on the samples it is handed; keeps no sound, only the last 130 ms of numbers |
| `lib/music/sing-the-note.ts`, `components/music/SingTheNote.tsx` | Sing the note: judges each note held, names what was sung, Perfect pitch | Judges the tuner's readings only; never judges while the app plays a note; remembers the chosen notes on the phone, nothing else |
| `lib/music/beat.ts` | Tempo, tap tempo, the baton patterns for 2, 3, 4 and 6 | Pure arithmetic; tempo clamped to 30–240 |
| `lib/music/audio.ts`, `metronome.ts` | Clicks scheduled on the audio clock ("A tale of two clocks", web.dev) | Audio opened on a tap, closed on Stop; silent when the page is hidden |
| `lib/music/musicxml.ts`, `score-file.ts` | Reads a MusicXML score into parts and notes | Refuses any file that declares its own entities (the "billion laughs" attack); limits on elements, notes, parts and length; the browser's own XML parser, which fetches nothing; names and lyrics shown as text, never as markup |
| `lib/music/zip.ts` | Opens a compressed score (.mxl) | At most 200 entries; encrypted and Zip64 refused; stops inflating the moment output passes the size the entry declared or 12 MB, whatever the archive claims (zip bombs) |
| `lib/music/page-scan.ts`, `components/music/PageScanner.tsx` | Straightens a photo of a page and makes it black on white | The photo picker, not the camera; the photo is shrunk, used and dropped; only the clean page is kept, drawn fresh from pixels, so nothing the camera wrote into the photo survives; a picture claiming more than 220 million pixels is refused |
| `lib/music/pieces.ts` | Keeps pages and scores on the phone (IndexedDB `beacon-music`) | Apart from My Files; 12 MB a piece, 500 pieces; a kept score is checked again every time it is opened |
| `lib/music/score-player.ts` | Plays the parts, one louder, one silent, any tempo | Same audio clock as the metronome; silent when the page is hidden |
| `lib/music/pdf-ink.ts` | A PDF's music characters, words, lines and shapes, with where each sits | pdf.js in its worker, under the site's security policy; no WebAssembly; no fonts put into the page; nothing fetched; 12 MB, 60 pages and 60,000 marks a page at most; a password or a broken file is refused in words |
| `lib/music/pdf-score.ts` | From that ink to parts and notes, rhythm, ties, words, loud and soft, tempo | Pure geometry on numbers; limits on notes and marks; words shown as text, never markup |
| `lib/music/pdf-read.ts` | Loads pdf.js only when a PDF is opened | Its worker is a file of this site; a failed download can be tried again |

## Fast and light, by the founder's rule.
(4 October 2026). So:

- **Opening Music costs what opening any room costs.** Only the Listen folder
  is in the page. The Tuner (and pitchy with it), the Conductor and Pieces (the
  score and zip readers and the scanner) are fetched once the room has opened,
  while the phone is idle, and kept by the service worker, so every folder
  still opens with no signal. `/music` itself is kept for offline use with the
  other rooms.
- **Nothing in the room is in any other page.** My Files lost the player and the
  playlists, and nothing of the Music room was added to the shared code every
  page loads.
- **The tuner works out the pitch about thirty times a second** rather than on
  every screen frame, and tells the screen at most twenty times a second.
- **The scanner reads the photo as grey once** and makes no array per pixel:
  straightening a 2000 by 1500 photo went from 119 ms to 83 ms on the machine
  that measured it (a phone is slower; the order is the same).
- **A score of thousands of notes is drawn once.** Play, the playhead and the
  start beat do not redraw a single note; only choosing your part or a line's
  volume does. The playhead moves without React at all.

`tests/the-music-room.mjs` runs the arithmetic, reads a test piece written for
the purpose (`tests/fixtures/music/four-parts.musicxml`, CC0), throws hostile
scores and archives at the readers, and reads the code for the promises in the
table above. `tests/e2e/the-music-room.js` walks the room in a browser, with a
440 Hz tone played into a fake microphone on Chromium.

## Reading music PDFs (6 October 2026)

Asked for on 6 October 2026: scan printed pieces, PDFs above all, and detect
the notes, their lengths, the tempo and the character of the piece, so that
singers and conductors understand how it works before rehearsal. The founder was told plainly that no reader of
printed music is perfect, and chose **Read music PDFs on phone**.

**How it reads.** A PDF that a notation program exports is not a
picture. Every notehead, clef,
rest and sharp is a character of the music font at an exact place, and every
staff line, stem, barline and beam is drawn as a line or a filled shape.
`lib/music/pdf-ink.ts` asks pdf.js for exactly those; `lib/music/pdf-score.ts`
finds the staves and systems, reads each staff against its own lines, clef and
key, joins chords by their stems, counts beams and flags, dots and ties, splits
two voices on one staff by their stems, lines the bars up across the system,
and puts the words under the notes they sit under. The result is the same kind
of score a MusicXML file gives, so it plays, is explained, and can be
conducted like one.

**How well, measured.** Bach's four-part chorales from a research corpus
(their MusicXML is the known answer) were engraved with an
open-source notation program and
read back. The corpus is kept out of this repository because of its terms;
the measurement was made, not shipped.

Exactly right means the right pitch, at the right time, for the right length.

| Set | First full reading | Now |
|---|---|---|
| 60 chorales the reader was built on | about 10% (an early version) | 100% (60 of 60 pieces) |
| 80 more, used next | 93.95% | 99.72% (79 of 80; the last one's PDF itself is missing notes the program did not print) |
| 80 kept back, read once to measure | **99.78% of 19,381 notes; 78 of 80 pieces perfect** | 100%, after giving each staff its own key signature |

The line that counts is the last: notes the reader had never seen, before any
change was made for them. In the app's checks, `tests/fixtures/music/` holds
two pieces written for the purpose (CC0) with their PDFs, and each
PDF must read exactly as its MusicXML does.

**What it does not read, and says so.** A scan or a photo saved as a PDF has
no music characters, and goes to the reader of pictures (below). A few older
music fonts are not known yet; such a PDF is read as a picture too. Tuplets inside tuplets, repeats (it plays
straight through, as the MusicXML reader does), lyrics beyond the first verse
and notes that cross between staves are not read. Grace notes are left out on
purpose: they take no time of their own. Every PDF score says it was read from
the print and should be checked against the page, and says how many bars did
not add up, if any.

**Measured again, on harder music (22 December 2026).** Chorales are tidy. The
reader was tried on 100 other pieces from the same corpus: string quartets,
piano music, songs, madrigals, medieval masses, engraved the same way. It was
improved on 51 of them, then read the 49 it had never seen, once.

| 49 pieces never seen, 49,300 notes | Exactly right | Refused outright |
|---|---|---|
| The reader of October | 43.3% | 6 pieces |
| The reader now | **94.5%** | none |

What changed: a part resting for a whole line and left off the page keeps its
place; the voices on a staff are worked out bar by bar; triplets and other
tuplets are read; a bar's length is agreed by all its voices; and a slur drawn
just above a staff is no longer taken for one of its lines. What still goes
wrong: tuplets inside tuplets, a printed time signature that is itself wrong,
and very dense piano writing.

**More kinds of music PDF (23 December 2026).** The reader knew one kind: a
page whose symbols are characters of a standard (SMuFL) music font. Public
domain music is often engraved in two other ways, and every such PDF was
refused:

- with an older music font, where a symbol has a name and not a standard code.
  `lib/music/pdf-fonts.ts` knows one such family, by the font's own name;
- with no music font at all, every symbol drawn as an outline. The outline is
  always the same, so its steps and proportions name it.

Both are translated into the same ink as before, so there is still one reader.
Each set below was split before any work began, tuned on one part and measured
on the other. "Within its bar" forgives a bar that is too long or too short
further back, which moves everything after it.

| Notes never seen while tuning | Before | Exactly right | Within its bar |
|---|---|---|---|
| 230 public domain hymns, drawn symbols, 47,311 notes | all refused | **95.8%** | 98.5% |
| 48 mixed pieces, older music font, 35,275 notes | all refused | 48.0% (the middle piece 99.3%) | 61.5% (the middle piece 99.6%) |
| 48 pieces of the harder set above engraved again with that font, 49,172 notes | all refused | 75.6% | 97.9% |
| 49 pieces of the harder set, SMuFL font, 49,300 notes | 95.3% | 95.5% | 99.1% |

212 of the 230 hymns are at least 98% exact. The 48 mixed pieces are judged by
MIDI files published beside them, and some do not play what the page prints:
one organ piece, a third of all the notes, has twice as many notes in its MIDI
as on its page. Two of the 48 are refused. Twelve
more were set aside by rule, because their source says the MIDI is made
differently from the page; with them counted, the 60 read 31.0% exactly and
41.0% within the bar. Seventeen hymns had no source to
check against and are not counted.

On the way, for every kind of PDF: two voices that share one notehead are both
heard, a rest printed once for two voices counts for both, a bar begun on one
line and finished on the next keeps its length, and a flat pushed aside by a
neighbour's sharp still belongs to its note.

**What it costs.** Nothing for anybody who never opens a PDF. Opening one
downloads the reader (16 KB compressed), pdf.js (148 KB) and its worker
(379 KB), once; the service worker keeps them for offline use after that. The
PDF itself is kept on the phone as it is, and read again each time it opens,
so a better reader later improves every kept piece.

## Reading a scan or a photo (23 December 2026)

A page photographed with the phone, or a PDF that is only pictures, is now read
note by note and plays. On 4 October it was left out, because every way that was
found then sent the page to a server or needed the security policy loosened.
This one does neither: it was written here, runs on the phone as ordinary
arithmetic in a thread of its own, and the picture stays where it is.

**How it reads** (`lib/music/page-read.ts`):

1. Each point is compared with the light around it, so a shadow is not ink.
2. The staves are found and followed across the page, crooked or curled.
3. Each staff is cut out, made straight, and given to a small neural network
   (`lib/music/page-net.ts`), which marks every notehead, stem end, clef, sign,
   rest, dot, digit and bar line it sees. All of it is 60 KB to download, once.
4. Music's own rules settle what is doubtful. All the lines of a system share
   their bar lines and their key; a treble clef stands on one line and a bass
   clef on another; a note above the staff hangs on a ledger line, or it is the
   little note of a tempo mark.
5. What is left is the same ink a music PDF gives, so the reader above turns it
   into notes, lengths and voices.

**What it was taught on.** Pieces made up by a program for the purpose: random
notes, no composer's music, engraved in several open music fonts (SIL Open Font
License), then turned, bent, blurred, shaded, speckled and worn by arithmetic.
No fonts and no training pages are in this repository; only the numbers learned.

**How well, measured.** Printed pieces were made into four kinds of picture: a
clean scan, a faint one, a photo in poor light with grain, and a photocopy of a
photocopy. The answer is what the PDF reader makes of the same page. "Exactly
right" is the right pitch, at the right time, for the right length.

These are 17 pieces, 4,261 notes, that were never used while the reader was
being tuned:

| Picture | Exactly right | Right pitch and time | Right pitch |
|---|---|---|---|
| Clean scan | 93.3% | 94.6% | 99.1% |
| Faint scan | 93.7% | 94.8% | 99.0% |
| Photo in poor light | 82.3% | 84.3% | 99.0% |
| Copy of a copy | 83.1% | 84.7% | 98.5% |

**This is the second time these pieces were looked at.** The first time gave
92.7, 92.8, 60.8 and 75.1 in the first column. The photos showed a real fault:
the grain of a photo was taken for the line that joins two staves, so two lines
of music were squeezed into one. It was mended on other pieces, and then these
were measured again. So the photo row is a little kinder than a first look at
new music would be. The averages also hide a spread: on most pieces nearly
every note is right, and on a few one lost bar line moves everything after it.

**What still goes wrong:** badly worn photocopies, dense piano writing, signs
that move a passage an octave (8va), and time signatures in very old prints. A
bar line that is missed moves every note after it, which is why the middle
column is the kinder one. A real hymnal page of 1920 was compared by hand: 175
of the 178 notes read had the right pitch, of 191 on the page.

**What it refuses, and says.** When it was guessing at too much it says the
page is too unclear and what helps, and keeps the pages to read from. When it
plays, it says how many bars did not add up, and to check it against the page.

**What it costs.** Nothing until a scan is opened. Then a few seconds a page
(5 to 6 in a desktop browser on the machine it was built on), once: what was read
is kept with the piece. A phone was not timed.

**Not verified:** a real phone's camera, Safari, handwritten music.

**Scans that opened blank.** Many scanned PDFs hold their pages in the format
of a fax machine, which pdf.js unpacks with WebAssembly. The security policy
does not allow that, so it drew a white page and said nothing, here and in the
Library's reader. pdf.js also ships plain JavaScript that does the same work,
and the build now puts it beside the app (`scripts/pdf-decoders.mjs`). The
policy is unchanged.

**Four voices on two staves.** A hymnal prints four voices as chords on two
staves and names none of them. Where a piece is plainly written that way,
`lib/music/choir.ts` takes it apart into Soprano, Alto, Tenor and Bass, so each
can be heard, practised and followed alone. Any other piece is left as read.

**A file made to do harm.** What a picture may claim to be, how long a page may
take to draw or to read, and how many marks it may hold all have limits, and
stopping ends the threads at once (`lib/pdfjs.ts`).

## The shelf of pieces to try (23 December 2026)

**Try these** in Pieces holds six pieces, from Amazing Grace to a chorus for
choir and orchestra, so that a newcomer hears what the room does before finding
music of their own. Each is a real, freely licensed edition or a scan old
enough to be in the public domain; `public/music/CREDITS.txt` says where each
came from and under what terms. They are not special: each is opened by the same
reader as anybody's own file, and one is fetched only when it is tapped.

## Sheet music and practice (22 December 2026)

Asked for: a room that is fun and educational, where the music moves on the
page and the app says how it went, and open source.

**What was looked for first.** A ready-made open-source project that runs in a
browser, shows real notation, waits for the player and scores them. None was
found that does all four. [Blattspiel](https://codeberg.org/ksolovev/blattspiel)
waits for the player but is a desktop program; others show falling blocks and
not notation. So the practice screen is this app's own
(`components/music/Practice.tsx`), on a library that draws notation.

**OpenSheetMusicDisplay, looked at again.** It was refused in October. Version
3.0.0 is different, measured here: 13 packages new to this app, none with an
install script, BSD-3-Clause, about 390 KB compressed, downloaded the first
time a sheet is drawn. Two places in it build code from strings; both are
fallbacks for older browsers and never run (the walk `tests/e2e/practice.js`
fails if the browser reports the policy broken). The policy is unchanged. The
library is given a parsed document, never text, because text could be taken for
a web address and fetched.

**A PDF is its own sheet.** Its pages are shown as printed, and the reader's
knowledge of where each note sits puts the moving line and the marks on them.

**How a note is judged** (`lib/music/practice.ts`). In Learn the music waits.
In Play a key counts within a quarter of a second of its moment, at any speed.
The score is the notes caught, less the keys that are not in the music, so
pressing everything earns nothing. The microphone cannot tell a chord, so it is
offered only for one note at a time, counts in any octave, and never marks a
note wrong.

**The hymns.** Twelve, from the [Open Hymnal Project](http://openhymnal.org),
which marks each of these scores as public domain. The lessons were written for
this app.

**Not checked:** a real piano or voice in Play with a person's timing (the
walks press keys), Bluetooth headphones, which delay sound by up to a fifth of
a second, and any iPhone.

## Following the notes as they sound (22 December 2026)

**What it takes.** Three things have to agree: when a note is meant, when it is
heard, and where it is printed. The reader already knew the place of every note
on the page (`lib/music/sheet-map.ts`); it now also knows when each one stops,
ties included. So while a piece plays, each printed head lights in its note's
colour for as long as it sounds, and the same key goes down on the piano below.

**The delay nobody sees.** A phone hands sound to its speaker late: a few
hundredths of a second, and up to a fifth of one over Bluetooth
([web.dev](https://web.dev/articles/audio-output-latency)). A light drawn when
the note is *asked for* is therefore early. The browser says how late it is, in
`outputLatency` and
[`getOutputTimestamp`](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/getOutputTimestamp);
`lib/music/timing.ts` takes the light back by that much, never by more than half
a second, because a browser that reports nonsense must not move the page.

**Judging the player by the same clock.** A steady player who is always four
hundredths late is playing in time with what they hear. After four notes Play
takes the middle of how far they lean and judges from there, up to 0.15 s, and
says so at the end instead of taking stars away.

**The PDF reader, measured again,** on the same music as above. Added: clefs and
keys that change in the middle of a line, *8va* and *8vb*, and a stem that
decides a chord's direction as a whole. "In its bar" does not punish a piece
whose answer file counts a pickup bar differently.

| | Exactly right before | now | In its bar before | now |
|---|---|---|---|---|
| 51 pieces it was improved on | 87.5% | **89.6%** | 95.9% | **98.2%** |
| 49 pieces it was not | 94.5% | **95.3%** | 94.7% | **95.6%** |

Pitch alone is right for 99.7% and 99.9% of notes. The second set had been read
once before, so it is no longer strictly unseen.

**What comes next, if wanted:** the page following a player who wanders, slows
and goes back ([Matchmaker](https://arxiv.org/html/2510.10087v1) is the open
research tool for it). Learn already waits for each note, which is the useful
half for a beginner.

## Tuning strings (22 December 2026)

**What good tuners do** is a needle to get close and stripes to finish: the eye
sees a crawl long before it sees a needle move a hair. The stripes here run at
three pixels a second for each cent, so one cent takes twelve seconds to pass
and is still plainly moving.

**Measured on made-up plucked strings** (stretched overtones, sharp at the
pluck, as a full sound and as a phone's thin microphone hears it): guitar,
ukulele and violin read within 2 cents and the first reading came within a tenth
of a second, with no wrong note. Part of that error is the string's own: a stiff
string sounds a little sharp of its length. A bass read within 3 cents, or 6.5
through a thin microphone. Its lowest string, 41 Hz, was not heard at all before;
the tuner now listens down to 36 Hz, but only with **Bass** chosen, because a
lamp hums at 50 or 60. A real instrument has not been tried.

**A model was looked at and left:** [SwiftF0](https://arxiv.org/html/2508.18440v1)
and CREPE are better in loud noise, but each is a trained network to download and
run, for a gain a quiet room does not need.

## How exact the tuner is (14 October 2026)

Asked for with **Sing the note, then. So the tuner's ear was measured
before anything was built on it, and the measuring stays in the gate.

**On what.** Two things, because neither is enough alone.

- **Made-up voices** (`tests/e2e/_made-up-voice.js`), built the way a voice is
  built: a buzz rich in harmonics, shaped by the mouth into a vowel. Every note
  five voice parts sing (bass E2 to soprano C6, 121 notes) on five vowels, 605
  sung notes, each from a breath, each with a scoop into the note, a vibrato,
  jitter, shimmer, breath and a phone's thin low end, and then made harder:
  wider vibratos, a breathy voice in a noisy room, a room's echo, a phone that
  hears nothing below 250 Hz, a rough voice. They are not people, and nothing
  here says they are. Sopranos raise the mouth's first resonance onto high
  notes (Joliveau, Smith and Wolfe, *Nature* 427, 2004); the made-up soprano
  does too, and the case where she does not is measured on its own.
- **Real singing marked by people**: vocadito track 1 (Bittner and others,
  Spotify, 2021; CC BY 4.0), 33 seconds of one singer, with the pitch every
  5.8 ms and every note marked by trained musicians. It is in
  `tests/fixtures/voice/` with its credit. It came from the mirdata project's
  copy on GitHub because Zenodo and Hugging Face, where the rest of the open
  singing datasets live, could not be reached from where this was measured;
  one real voice is what could be had, and it is one voice.

**What was wrong, and is fixed** (`lib/music/pitch-tracker.ts`). Each was found
by measuring, not by reading the code:

1. **A loud overtone was read as the note.** On "ee" at the top of a tenor's,
   alto's or soprano's range, one harmonic sits on a resonance of the mouth and
   can be thirty times louder than the note. The tuner now takes a repeat that
   falls between the overtone's own, and is clearly better, as the note.
2. **A chance repeat far along the window was taken for the note.** pitchy looks
   at every delay up to the whole window; past half of it there is too little
   sound to compare, and a bass's note "repeated" six periods on. The tuner now
   reads McLeod's curve itself, from pitchy's own autocorrelation, and stops at
   half the window, as the paper does.
3. **A wide vibrato flipped the letter.** A swing of 60 cents either side
   crosses into the next note five or six times a second. A move of less than a
   semitone and a half now has to move the average of the last 130 ms as well.
4. **A wrong first reading stuck for the whole note.** The first reading of a
   note can land an octave out; every right reading after it was then thrown
   away as an "octave slip", for as long as the note lasted. Six readings in a
   row that agree now move it. This was in the tuner before today.

**The numbers.** Out of 36,300 readings for each condition (the middle second
of each of the 605 sung notes): how many named a wrong note, letter or octave,
and how many gave no reading at all, before 14 October and now:

| Made-up voices | Wrong note, before | Wrong note, now | No reading, before → now |
|---|---|---|---|
| An ordinary voice | 0 | 0 | 648 → 44 |
| A vibrato of 60 cents, 6.5 a second | 4,660 | 0 | 3,162 → 519 |
| A vibrato of 80 cents, 4.8 a second | 22,304 | 0 | 3,279 → 762 |
| A breathy voice in a noisy room | 0 | 0 | 665 → 82 |
| A room's echo | 0 | 0 | 546 → 75 |
| A phone that hears nothing below 250 Hz | 240, every one an octave out | 0 | 787 → 54 |
| A rough voice (each cycle 1.5% longer or shorter) | 16 | 6, none an octave out | 2,880 → 940 |
| A soprano's A♯5 on a closed "ee", the note itself weak, in a noisy room | 0 | 34, a fifth high, on that one note | 2,076 → 1,460 |

The last row is the one thing worse than before, and it is kept in view rather
than hidden: the old tuner went silent on that note, and this one reads some
of it a fifth high. No soprano sings it that way (above C5 the mouth opens onto
the note, and with it the made-up soprano reads 0 wrong), but a reading a fifth
out is worse than none.

| Real singing (vocadito 1), the held part of each note | Before | Now |
|---|---|---|
| Moments given a reading | 98.4% | 99.5% |
| Within 50 cents of the pitch people marked | 98.2% | 99.2% |
| Read an octave out | 0 | 0 |
| Notes named within 50 cents of the annotators' marks | 96.6% and 96.8% | 98.3% and 100% |
| How far behind the voice a reading is | 74 ms | 42 ms |

"Rounds to the same note as the label" is not in this table on purpose. This
singer sings about a quarter of a semitone off A 440, so many of the marked
notes sit on the line between two notes (one is 45.49, read as 45.50); naming
the nearest note there measures the ruler, not the ear.

**Sing the note's judge** (`lib/music/sing-the-note.ts`) waits for a note to be
held for 0.6 s and judges the middle of what was sung, leaving out the scoop.
Since 15 October 2026 it grades in three, as the founder asked.: **Perfect** within 10 cents, **Close** within
25, **Try again** beyond, or on another note, saying what was sung. On every
one of the 121 notes sung in tune: 121 Perfect, each within 0.67 s of the
voice starting. Sung 18 cents sharp or flat: every one Close, with the way to
go. Sung 40 cents sharp, a semitone off or an octave low: every one Try again,
named for what it was. In the browser, with a made-up voice holding C4 as
Chromium's microphone: C4 tapped is Perfect, and graded again after each
breath with no second tap; D4 tapped is "You sang C4 ↑"; at a concert pitch of
A = 445 the same C4 (20 cents flat of the app's C4) is Close, "A little flat".

**Every try is heard, even while a grade shows.** A grade stays on the screen
for 1.4 s. Until 15 October 2026 the card fed the judge nothing in that time,
so a breath taken then went unheard, and the same note sung again was taken
for the last one still held: of three short C4s (a second each, 0.4 s breaths)
only two were graded. It was reported the same day. Now the judge hears every reading; while a
grade shows it only shows nothing and judges nothing, and a try begun then is
timed from its first sound. The same three C4s: three graded, all Perfect.

**The start and the end of a note.** The table above scores the middle second
of each note. Scored over the whole of each note instead, from the first sound
to the last echo (605 notes a condition), the readings shown more than a
semitone and a half from the note sung: an ordinary voice 0, a breathy voice
in a noisy room 0, a soprano who does not open her mouth onto a high note 0;
a phone that hears nothing below 250 Hz 24 (the first tenth of a second of a
man's "oo" on D♯3, read an octave up until six readings agree; before 14
October it was 248, the whole of those notes); a room's echo 54, all after the
note had stopped, in the echo, up to two and a half semitones out.

**Kept true by** `tests/the-tuner-hears-the-note-sung.mjs` (in the gate, about
a minute and a half; it sings every vowel on every note for the two conditions
that went wrong on one vowel only, after its first version, which gave each
note one vowel, missed both) and `tests/e2e/a-sung-note-is-heard-as-itself.js`
(the browser, with every look measured for contrast).

**Your voice, redrawn** (`components/music/TunerAdvanced.tsx`, 14 October
2026). The founder's phone showed the old trail: every row from C2 to G4, 31 of
them in 176 pixels, the names printed over each other, and three lines falling
from E4 to near A2 and D2 ("not aesthetically pleasing... too small to see").
That phone runs the tuner on `main`, from before the fixes above, and what made
those far-low readings is not known: no made-up voice reproduces a reading an
octave and a half low with either tuner, at any point of a note, nor do the
held notes of vocadito. The drawing
no longer depends on it: the trail shows one octave, centred on the middle of
what was sung (a median, so a stray cannot drag it) and following the newest
note; every row is 25 pixels tall on a phone with its name in 14-pixel type;
each note sung is its own line, and a line shorter than an eighth of a second
is not drawn (`trailBand`, `trailLines` in `lib/music/notes.ts`, checked in
`tests/the-music-room.mjs`; the row height is checked in the browser walk).
Whether the new tuner makes such readings on the founder's phone is not yet
known: it has not been tried there.

**Not measured**: a real phone's microphone, Safari's audio (WebKit has no
pretend microphone to sing into), more than one real singer, children's
voices, and singing in a full room. The first check on a real iPhone is still
the founder's.

## The tuner on real instruments (23 December 2026)

The tuner had been measured on made-up sounds and one real singer. This time it
was measured on recordings, with noise, echo, hum and a thin microphone added.

**The recordings**, used for measuring only; none was added here:

- 416 single notes in 24 sets: guitar, plucked and bowed strings, pianos,
  harp, organ, woodwind and brass. They come from the
  [University of Iowa Musical Instrument Samples](https://theremin.music.uiowa.edu/MIS.html),
  offered "without restrictions", and from a public-domain (CC0) sample library.
  Their true pitch was measured from a long stretch of each note: the frequency
  of its lowest partial. Notes outside the tuner's range were left out.
- 40 songs by 29 singers with the pitch marked by people:
  [vocadito](https://zenodo.org/records/5557945), CC BY 4.0.

Notes and singers were split in two. The tuner was adjusted on one half; the
tables show the **other** part (271 notes, 18 songs). That part was measured
twice in full, before and after the hum was fixed, so it is not wholly unseen;
after one last small change, for bass guitars, only some of it was run again.
"Wrong" is more than half a semitone out, as a share of all the moments scored.

| Real instruments, not tuned on | Given a reading, before → now | Wrong, before → now |
|---|---|---|
| As recorded | 73.7% → 94.0% | 1.88% → 1.31% |
| A small phone's microphone (little below 300 Hz) | 76.2% → 90.6% | 1.54% → 1.00% |
| Noise 20 dB under the note | 56.5% → 80.0% | 0.72% → 0.96% |
| Noise 10 dB under the note | 36.4% → 64.4% | 0.28% → 0.51% |
| Very soft | 72.1% → 90.0% | 1.74% → 1.13% |
| A 60-cycle hum 22 dB under the note | 73.9% → 74.8% | 16.63% → 10.34% |

| Real singers, not tuned on, in held notes | Given a reading, before → now | An octave or so out, of the readings |
|---|---|---|
| As recorded | 95.6% → 97.2% | 1.18% → 0.34% |
| Noise 10 dB under the voice | 4.6% → 80.1% | 6.30% → 1.13% |
| A small phone's microphone | 83.2% → 94.3% | 2.58% → 1.36% |
| A room's echo | 90.6% → 94.8% | 1.41% → 0.41% |

**What was wrong, and is fixed:**

1. **Rumble and hiss made it doubt everything.** Quietly plucked guitar was
   read 22.7% of the time as recorded, and now 78.1%. What lies below and above
   the notes is taken off first.
2. **A loud second harmonic was read as the note**, an octave up. A real oboe
   note went from wrong for most of its length to right.
3. **Stiff strings read sharp**, because their overtones are (the nth sits at
   n·f·√(1 + B·n²), see [inharmonicity](https://en.wikipedia.org/wiki/Inharmonicity)).
   The note itself is now measured. Made-up piano notes went from 8.1 cents out
   to 0.02, plucked strings from 1.7 to 0.01; a real upright piano from 2.2 to
   1.1 (the middle error of each).
4. **A dying string jumped an octave** when only its overtones were left. The
   note now stays for up to a second unless the sound grows again.
5. **The hum of the mains was a note.** A 60-cycle hum by itself was read all
   the time, and now never. Between sung phrases with a hum in the room, a note
   showed 88% of the time and now 1.6%.

White, pink and brown noise, a fan, whispering, knocks, claps and silence
showed no note before or after. The first reading comes as soon as before
(73 ms, the middle case, on the real notes).

**What it costs.** Timed three times beside the old tuner on a shared, busy
machine, a low note's frame took between 9% less and 23% more time than before
(about 0.4 to 0.5 ms), a high note's about the same or less.

**What still goes wrong, or got worse:**

- In noise a few more moments are wrong than before (the table), because many
  more are read at all.
- A hum nearly as loud as a fading note is still misread one moment in ten.
- Some plucked cello notes are wrong for a sixth of their length, and one note
  of a small folk lute is read an octave out for much of its length.
- Seven made-up voices talking at once show a note 9.7% of the time, from 7.8%.
- On singers, readings sit 7.5 cents from the marked pitch in the middle case,
  from 5.9, though more are within half a semitone (98.1%, from 97.3%). On a
  made-up vibrato whose true pitch is known the new readings are the closer
  (4.2 cents from 9.6 on A2), so they may follow the voice more closely than
  the marks do; that is a guess.
- A made-up pure tone through the thinnest microphone was up to 8.5 cents out
  at its worst twentieth, from 4.7.
- A note within a cycle of 60 (a very flat B1) does not start a reading, except
  when a bass is being tuned.

**Not verified:** a phone's own microphone, an instrument played live into the
app, and any iPhone. The recordings are studio ones made worse by arithmetic.

**Ideas read about:** McLeod and Wyvill, "A smarter way to find pitch" (2005),
the method kept; [pYIN](https://code.soundsoftware.ac.uk/projects/pyin), which
keeps several candidates and follows the smoothest path, the idea behind asking
less of a reading that agrees with the last; and
[SWIPE](https://scholarsmine.mst.edu/ele_comeng_facwork/7041), which compares
overtones to avoid reading a note an octave out.

## Why there is a mix for today (22 December 2026)

Playing one piece over and over feels like progress and keeps less. Ten
clarinettists practised two pieces each way, and wherever the judges heard a
difference the next day, the pieces practised in turns were the better ones
([Carter and Grahn, 2016](https://doi.org/10.3389/fpsyg.2016.01251)). It is a
small study of advanced players, so it is a reason to offer this and not to
insist on it: **Today's mix** is one button beside **Next lesson**.

Three parts: a game to wake the ear, the piece that went worst before, and
something new. It is worked out from the day and from the scores already on the
phone (`lib/music/today.ts`), so nothing more is kept. Days in a row are not
counted: somebody who comes back after a month has lost nothing.

## The conductor's hand, and the sheet on an upright phone (22 December 2026)

A conductor's hand does not go from beat to beat in straight lines. It lands on
the beat, rebounds, and approaches the next one, as conducting courses teach.
`BENDS` in `lib/music/beat.ts` bends each way between beats downwards, as the
founder drew it, and the dot is quickest at the beat and slowest between. The
exact curves are ours, not from a handbook. Straight lines are one tap away.

An upright phone is a third as wide as a printed page. Following it sideways hid
most of the line being played, so on the practice screen each printed line is cut
at its bar lines into rows that fit (`rowsFromPdf` in `lib/music/sheet-map.ts`),
with its clef and key copied to the front of each. A staff whose clef or key has
changed since is not given the old one. A slur or a loud-and-soft mark that
crosses the cut is cut with it. Pieces still shows the page as printed.

## What is not done, and why

- **A piano plugged in by cable** (MIDI) would be the most exact way to be
  heard. The security policy turns it off for this site, and turning it on is
  the founder's decision. The microphone does the job for one note at a time.
- **Handwritten music** is not read: the reader was taught on print.
- **Safari's microphone** has not been tested with a real voice. The browser
  walks can feed a tone into Chromium's microphone; WebKit offers no such thing,
  so on Safari the walk checks only that Start either listens or says why it
  cannot.

## Why the practice screen is an instrument

Looked into on 22 December 2026, after the first version read as one more page
of boxes and buttons.

- **Feedback while playing helps beginners keep what they learn, and takes their
  eyes off the music while it does**
  ([Blanco, Tassani and Ramirez, 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8297736)).
  So Learn answers every note, and Play says nothing about a slip until the end.
- **Live help suits short things, and a review afterwards suits long ones**
  ([Heyen, Gleicher and Sedlmair, 2026](https://arxiv.org/html/2601.16708v1);
  read partly in summary). So the red pencil comes out when the music stops.
- **An instrument becomes an extension of the player when its parts are the
  controls** ([Magnusson, Of Epistemic Tools](https://cris.brighton.ac.uk/ws/files/217297/Of_epistemic_tools.pdf)).
  So the metronome's own weight sets the speed and the tuning fork gives the
  note, rather than a panel beside a picture of them.

The candles are the reward that is part of the music: each one adds a voice
(`candlesFor` and `voicesFor` in `lib/music/practice.ts`; `join` in
`lib/music/score-player.ts` lets a voice in without a break in the others).
Nothing is taken away for a mistake.

## Why there is a band, and no points

Looked into on 22 December 2026: what makes a music tool a pleasure to use for
somebody who does not play. Read from search summaries, not whole papers.

- **Points alone do not last.** A meta-analysis of games in teaching finds a
  mixed effect on wanting to do a thing for its own sake, held back when people
  feel no choice or no skill
  ([Springer, 2023](https://link.springer.com/article/10.1007/s11423-023-10337-7)),
  and a review finds the lift can fade
  ([systematic review](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10448467/)).
  So the band has choices and no score.
- **Tools that anybody enjoys make it hard to go wrong**, begin at a tap, and
  build up in layers, as [Chrome Music Lab](https://experiments.withgoogle.com/song-maker)
  does with its grid. That is reviewers' and teachers' opinion; no study of it
  was found.
- **Making music up is its own reward.** According to PubMed, children of 9 to 11
  with no training needed, improvising on a small keyboard, used the brain's
  reward areas more than when playing a set pattern (Barrett and others, 2025,
  [DOI](https://doi.org/10.1038/s41598-025-95619-1)). Read as its summary.

So the bells are the five notes of the key twice over, and the band's chords
stay in that key (`lib/music/band.ts`). No people have tried it yet: whether it
is fun is for a church to say.

## Why it is bright and flat

The first instrument was walnut and brass, and read as old. Looked into again on
22 December 2026.

- **Bold shape, size and colour help people find the main action.** Google
  reports a study of 48 people on 10 apps whose eyes reached the right thing 33%
  sooner, and that such screens are called playful and friendly
  ([Google Research](https://research.google/pubs/usability-hasnt-peaked-exploring-how-expressive-design-overcomes-the-usability-plateau/),
  [Google Design](https://design.google/library/expressive-material-design-google-research)).
  It also warns that breaking what people already know makes a screen harder.
  Both are Google's own work about its own design system, read in summary.
  So the three ways to practise are the largest and brightest things, and they
  are still plain buttons with words on them.
- **Music classrooms share a colour for each note**, C red to B violet.
  So the same colour is on a key, a bell and a tune (`NOTE_COLOUR` in
  `lib/music/notes.ts`), always with the letter.

## Why things move

- **Motion that answers a success is what helps.** In an experiment with 1,699
  players, feedback tied to doing well raised curiosity, competence and the sense
  of having an effect; the same feedback turned up louder lowered them, and
  curiosity was the strongest sign of enjoyment (Kao and others, CHI 2024,
  [record](https://spiral.imperial.ac.uk/entities/publication/253c32f5-d124-4a23-88b5-9aaaf114608d),
  read as its summary; it was an action game, not a music lesson).
  So a right key throws one small note, a wrong key throws nothing, and more
  stars throw more.
- **Short, and shorter the more often it is seen.** 100 to 500 ms for most
  movement, and too long is the commoner mistake
  ([Nielsen Norman Group](https://nngroup.com/articles/animation-duration)).
  So a note is gone in 420 ms. Only the handful at the very end takes longer.
- **Never over the page being read, never in the way of a finger.** A note rises
  over the keys and stops below the music. Only pictures move, never the button
  round them. A phone set to reduce motion gets none of it
  (`lib/music/sparks.ts`).
