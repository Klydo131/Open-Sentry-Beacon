# How to use the Study Room

**For everybody in the app. Everything in here is yours.**

The Study Room is your own place to write while you read: an Explorer's notes on
a study, a Guide preparing one, a leader's notes on a sermon. It is not a chat,
it is not shared, and nobody is waiting for you to finish anything in it. Until
20 October 2026 it was for Explorers only, and marked Beta.

It is furnished like a study: the places in a bookcase, your pages on a desk
under a reading lamp, and the page you are writing on as a sheet of paper with
a margin and a ribbon to mark it. The furniture is drawn by the app itself, so
nothing extra is downloaded and it all works with no signal.

---

## Opening it, and leaving it

Tap **📖 Study Room** in My Rooms. It fills the whole screen, because it is a
room rather than a box on a page.

To leave, tap **← Hope Beacon** at the top left. That puts you back on your own
home screen in the app. Nothing is lost by leaving; there is no Save button
anywhere in this room and there does not need to be.

---

## Getting around

The button at the top left says where it goes, and goes one step at a time
(since 29 October 2026, when Back jumping straight to the menu was found
disorienting):

- **On a page**, it says **‹ Study Room** and goes back to the shelf, to the
  place you opened the page from (**All pages**, **Starred**, the **Journal**
  or the **Bin**). The phone's own Back, a back swipe and the browser's Back
  button do the same. **All pages**, at the top right, goes to the shelf too.
- **On the shelf**, it says **‹ Hope Beacon** and takes you out of the room,
  to your own home in the app. Back does that from the shelf as well.

A new screen settles in rather than appearing all at once: a page comes in
from a little to the right, the shelf from a little to the left, a new place
on the shelf rises a few pixels, and a whiteboard fades in. It takes about a
fifth of a second. If your phone or computer is set to reduce motion, nothing
moves and the screens simply change (`lib/motion.ts`, `settleIn`).

---

## Simple and Advanced

The room starts **Simple**, and Simple has the whole room: all four places
(**All pages**, **Starred**, the **Journal** and the **Bin**), folders, tags and
saved views, the star on each page, **File this page**, and taking a copy of
your pages as Markdown, or bringing Markdown in. On a page you get its name, **Write**, **Whiteboard** and **Bible**, and
the bar for adding things: four basics, a heading, a list, a to-do and a quote,
each with a picture and a word, and **More** for everything else. That is the
same in Simple and Advanced, so nothing has to be found twice.

**Select some words** and a bar appears over them: the kind of line (text, heading, list...), **Bold**, **Code**,
**Italic**, **Link**, **Strikethrough**, **Underline**, a highlighter, **Create
linked doc**, and **⋮** with **Copy**, **Duplicate** and **Delete**. Until 28
October 2026 that bar opened underneath the insert bar on a page's first
lines, where nobody could see it; see `CHANGELOG.md`.

Tap **Advanced**, under the room's name, for the same room with
**Templates**: a page already laid out, ready to fill in (see *Templates*,
below). Tap **Simple** to put the gallery away again.

The choice is remembered on that phone or computer. Switching never hides or
changes anything you have written, and a page made from a template is an
ordinary page in either mode. Until 28 October 2026 Simple hid Starred, the
Journal, folders, tags, the star and Markdown in and out; they were what people came to
the room for, so they are in both now (`CHANGELOG.md`).

In **Focus** and **Dark Aero**, the looks with a dark page, the writing on a
page is light. Until 7 October 2026 it stayed almost black, on almost black.

---

## The shelf

The room opens on your pages rather than on a page, the same way the Library
opens on books.

**Each row is one page** and shows its name, the first line of what you have
written on it, and when you last wrote in it. Tap a row to open it.

**The places** are along the top on a phone and down the side on a bigger
screen. There are four, in Simple and Advanced alike:

| | |
|---|---|
| **All pages** | Everything you have, newest writing first |
| **Starred** | The ones you tap the star on |
| **Journal** | A page for each day |
| **Bin** | Pages you have put away |

**Search** looks at both the name and the words on the page, so you can find a
page by something you remember writing on it even if you never named it.

**+ New page** starts a fresh one and opens it straight away.

Your pages are grouped by when you last wrote in them: Today, Yesterday, Earlier
this week, This month, Older. That is usually how you are looking for them.

---

## Writing on a page

The first line is the **name of the page**. Type there to name it; the name is
what you will see on the shelf and in search. You can leave it blank and name it
later.

Below that is the page itself. Start typing.

### The bar: four basics, and More

Above the writing is a bar with four buttons, each a picture and a word:
**Heading**, **List**, **To-do** and **Quote**. Tap one and it appears on the
next line, with the cursor in it.

**More** opens everything else as a set of cards, each showing what it makes
before you choose it: **Big heading**, **Small heading**, **Numbered list**
("1. 2. 3. In order"), **Note** (a box to set something apart), **Line** (across
the page), **Table** ("Rows and columns"), **Today's date**, and **Picture**,
which opens the photos on your phone or the files on your computer.

This is how it works on a phone, where there is no `/` key. On a computer you can
also:

### Type `/` for anything that is not a plain sentence

Press the `/` key on a line and a menu opens. This is the one thing worth
remembering, because everything else lives behind it:

- **Heading 1, 2, 3** for the parts of a study
- **Bulleted list** and **Numbered list**
- **To-do** for things to come back to, with a box you can tick
- **Quote** for a verse or a line from a book
- **Divider** to separate one day from the next
- **Table** for a comparison
- **Callout** for something you want to stand out
- **Today**, **Tomorrow**, **Yesterday** to drop a date in
- **Image** and **Attachment** for a photograph or a file
- **Table view** and **Kanban** for a database you can sort and group
- **Equation** for mathematical notation
- **Linked doc** to point at another of your pages
- **Code block**, **Bookmark**, and the embeds

There are over four hundred entries in that menu, which is AFFiNE's whole list.
Start typing after the `/` to narrow it, then press Enter.

### Select words to format them

Highlight any words and a small bar appears with **bold**, *italic*, underline,
strikethrough, inline code, a link, and text colour. The same bar can turn a
paragraph into a heading or a list.

**On a phone**, the bar sits above the on-screen keyboard while you are typing.

### Keyboard shortcuts, if you are on a computer

| | |
|---|---|
| Bold | Ctrl+B (Cmd+B on a Mac) |
| Italic | Ctrl+I |
| Underline | Ctrl+U |
| Link | Ctrl+K |
| Undo | Ctrl+Z |

---

## The Bible, beside your page

On an open page, tap **Bible**, beside **Write** and **Whiteboard**. On a
computer it opens next to the page. On a phone or a tablet it comes up over the
foot of the screen, with the page still showing above it. Tap the cross, or the
phone's own Back, to put it away.

- **Go to a place** with the book and chapter boxes, or the arrows either side of
  them. Or type it: `John 3:16`, `1 cor 13`, `Ps 23`. Tagalog names work too:
  `Juan 3:16`, `Mga Awit 23`.
- **Look for a word** by typing it in the same box. The first time, this fetches
  the whole translation, about 1.5 MB, so it needs a signal.
- **Tap a verse** to choose it, and tap more to add them. Then:
  - **Add to my page** puts them on the page as a quote, with the place and the
    translation written under it. It goes after the line you last wrote on.
    **Undo** takes it off again.
  - **Copy** takes them to paste somewhere else.
  - **Related verses** lists other places that speak of the same thing, with
    their words. Tap one to read it in its chapter; one press goes back.
  - **From memory** shows them with some words hidden, then only first letters,
    then nothing. Tap a gap to see its word.

On a computer, the arrow keys move from verse to verse and the space bar chooses.

**KJV** is the King James Version. **BSB** is the Berean Standard Bible, in today's
English. Where a verse is in one and not the other, the app says **not in this
translation**.

**With no signal**, any book you have opened before still opens. To have all of
it, scroll to the end of a chapter and tap **Keep the whole Bible on this
device**. No Bible website is asked for
anything, and which chapter you read, which verses you pick and what you look for
stay on your device. Whoever runs the site can see only that a book was fetched,
the first time it is opened; keeping the whole Bible at once hides even that.

### On a phone, make the Bible smaller

Pull the bar at the top of the Bible down, or tap it, and it takes less of the
screen, so you can see what you are writing.

---

## Reading a book or a PDF

Tap **Read** on All pages, then **Choose a PDF**. It is kept on this device, in
My Files, where anybody who uses the device can see it. Nothing is uploaded.

| Button | What it does |
|---|---|
| **Book** | Pages that turn like paper. Pull a page by its edge, tap its edge, or press **Next**. **Scroll** goes back to one long page |
| **Words** | The page's writing, large, in one column. **+** makes it larger. **Picture** shows the page as it was printed |
| **The magnifying glass** | Find a word, open the contents, go to a page by its number, or bookmark the page you are on |

After you jump somewhere, **Back to page …** takes you back. The book opens next
time on the page where you left it.

**Studying as you read.** Under **Words**, tap a paragraph:

- **Say what it means** asks what it is saying and why it matters. Your answer
  goes on a page of your own called *Notes:* and the book's name, with the
  paragraph and its page number.
- **Ask me later** keeps a question and its answer in Review.
- **Copy** copies it.

If a page is a photograph, the app says that its words cannot be made larger.
Signing out forgets where you were in each book and what you bookmarked.

---

## Review: remember what you learn

Tap **Review** on All pages. Something you kept comes back after a day, then
after three, a week, two weeks, and longer each time you remember it.

1. Read the front, and try to remember before you look.
2. Tap to see the answer.
3. Say how it went: **Yes**, **Almost** or **Not yet**.

There are no scores, and nothing is ever late. Three ways to put something in:

- In the Bible beside your page, tap a verse, then **Review later**.
- On a page, tap **More**, then **Ask me later**.
- In Review itself, tap **Add a question**.

**Cover my notes**, under **More** on a page, hides each line of your notes so you
can say it before you look. Tap a line to see it. Your page is not changed.

Review cards are kept in your room and are private, like your pages. They are
not part of the Markdown files that **Take a copy of every page** makes.

---

## Looking after your pages

**Star** a page with the star at the end of its row and it appears in Starred.
Tap again to unstar it.

**Move to bin** — the bin at the end of a page's row — takes a page off the
shelf without destroying it. It waits in the Bin until you decide.

**Put it back** returns a page from the Bin to All pages.

**Delete forever** lives only in the Bin, is the only red button in the room,
and asks you once before it does anything. After that the page is gone, from
this device and from the church's database, with any picture that only that
page used, and cannot be recovered. Until 20 October 2026 the page's writing
stayed behind in the database, and an emptied room could bring it back.

---

## Saving, and what to do if it says it has not saved

Your writing saves itself as you go. There is nothing to press. Under each
page's name a short line says where it is:

- **Saved, on this device and with your church.** Nothing to do.
- **Saving…** It is on its way; it usually takes a moment.
- **Kept on this device. It reaches your church when this room is open with a
  connection.** You are writing without a signal. Keep writing: the room keeps everything on
  your phone or computer and sends it the next time you open it with a
  connection, even if you closed the app first.

The room keeps a copy of your pages on the device you use, so it opens at once
and works with no signal. **Signing out deletes that copy**, so a shared
tablet keeps nothing of yours. (A private window in some browsers will not keep
a copy at all; there the room works straight from the database, as it always
did.)

If something is wrong, the room tells you instead of pretending:

**"This page has not arrived yet"** means you opened a page this device has not
fetched yet, usually on a slow connection the first time you use a new phone.
Only that page says so; the rest of the room keeps working. Tap **Try again**.

**"Your study room did not answer"** appears only on a device that has never
opened your room before, with no connection. Nothing has been lost; your pages
are in the database. Tap **Try again** when there is a signal.

**A red line at the top of the room** means one thing did not work (adding a
block, a copy of your pages). It goes away on its own or with **OK**, and the
room stays as it was. It used to replace the whole room until it was reopened.

---

## Who can see what you write

**Nobody.** Not your Guide, not a Director, not the person who set up the app.
That is true for everybody who has a study room, whatever their role.

If you are an Explorer, your Guide can see **that** you have been working in
your study room and **when** you last did. They cannot see the pages, the names
of the pages, or a single word you have written. That is deliberate and it is
enforced by the database rather than by a setting anybody can change.

---

## Tags, and finding things later

A page can carry tags: **Romans**, **Sabbath**, **Prayer meeting**, whatever you
would look for it by. Tap **File this page** under the page's name,
then add them one at a time, pressing Enter or the comma key after each. The
button says how the page is filed, for example *In Romans study · 2 tags*, so
you can see it without opening it.

- The box **offers the tags you already use**, so you end up with one *Romans*
  rather than *Romans*, *romans* and *Romans 8*.
- On the shelf, every tag in your room is a row of buttons above the list. Tap
  one and the list narrows to it; tap **Every tag** to see them all again.
- The search box looks at tags as well as titles and words.

A page can have as many tags as you like, and the same page can sit under all of
them. That is the point of tags rather than folders: a page about Romans 8 is
about the book, the sermon it came from and the group it was written for, all at
once, and a folder would make you pick one.

---

## Folders and saved views

Three ways to find a page, and they are not the same thing.

**A tag** is what a page is *about*. A page can have as many as you like.

**A folder** is where you *put* it. One folder per page, and you never create
one: tap **File this page**, type a name under **Folder**, and the folder exists
because something is in it. When the last page leaves, it is gone.

- Folders appear as a row above the list. Tap one to see only what is in it.
- Start a new page while a folder is showing and it is filed there already.

**A saved view** is a *question* you keep. Narrow the shelf by a tag or a
search, press **Save this view**, and give it a name.

- It keeps the question, not the pages. A page you write next week that matches
  it turns up in it without you doing anything.
- Forgetting a saved view does not touch a single page.

If you are not sure which to use: tag everything, make a folder when a study
gets long enough that you want it in one place, and save a view when you find
yourself typing the same search twice.

---

## The journal: a page for each day

**Journal** (in the sidebar, or along the top on a phone) gives every day a
page of its own. Press **Today's page** and you are writing in today.

- It is named for the day, in full, so you never have to name it.
- Pressing Today again **opens the same page**, not a new one, however many
  times you press it and whatever you have renamed it to.
- The journal is ordered by the day each page is about, so correcting last
  Sabbath's notes does not move them above this morning's.

It is meant for morning devotion, a sermon, a prayer that was answered: the
things nobody names and everybody wants to find again.

---

## Start studying

In **Simple** and **Advanced**, All pages opens on four cards, each of which
makes a page already laid out and opens it:

| Card | How you study | What the page holds |
|---|---|---|
| **Bible study** | On screen | Read, observe, interpret, apply, pray |
| **Study on paper** | Pen and paper | Before you start; copy the key verse, underline, draw, a question; then a photo of your notebook page (More, then Picture) or the main thoughts typed |
| **Sermon notes** | Either way | The main point, a verse to remember, what you will do |
| **Today's journal** | Either way | Today's page in Journal |

## Templates

In **Advanced**, the shelf has a **Templates** button under Simple and
Advanced. It opens eleven pages already laid out, in four groups:

| Group | Templates |
|---|---|
| **Education** | Lesson plan, Attendance, Weekly plan |
| **Office** | Meeting notes, Task board |
| **Church** | Sermon notes, Bible study, Study on paper, Prayer list |
| **Staff** | Volunteer schedule, Event plan |

Tap one and a new page opens with its name and its headings, lists, boxes to
tick and tables already in place, in the folder you are looking at. From then
on it is an ordinary page: every line can be changed, moved or deleted, and
Undo takes back what you write on it, never the template itself.

On a phone, a table wider than the screen scrolls sideways inside itself; the
page does not move.

Nothing in a template is about anybody: the blanks are for you. The words are in
`lib/study/templates.ts`, one list a person can read without reading code, and
`tests/e2e/the-study-room-has-templates.js` opens every one of them.

---

## The whiteboard

Every page can be looked at two ways, and the switch above the page says
which: **Write** is the document, **Whiteboard** is the same page on an infinite
canvas. It is one page, not two: there is nothing to copy across. The
whiteboard is there in Simple too.

**The board starts clean** (since 28 October 2026): nothing over it but your
work, and one quiet line, until you have opened the tools once, saying how to
find them. The tools are AFFiNE's own, so what you learn here is what AFFiNE
itself does.

**With a finger** (phones and tablets, since 29 October 2026, after "it's
pretty bad and clunky for mobile and pad"):

- **Tools**, a button in the board's corner, brings the tools, with **Undo**,
  **Redo** and **Hide tools** beside them. On a phone they are one row, each
  with its name under it: **Select**, **Pen**, **Eraser**, **Shape**, **Note**,
  **Text**, and **More**. **More** opens a second row above the first with the
  tools it has not got (since 8 November 2026): **Move** (the hand that drags
  the board), **Line** (a line from one thing to another), **Marker** (a
  see-through pen) and **Frame** (a box around an area). **More** then reads
  **Less**, which folds the second row away; the first row never moves, and the
  choice is remembered on that device. A tablet or a computer has room for
  AFFiNE's dock itself, which shows every tool at once. Two fingers zoom.
- **Tap a thing once** and its bar opens straight away, with every button in
  it, every choice under **⋮** and every colour in its palette a finger wide.
  A list too long for the room under the bar scrolls.
- **A double-tap** still brings the tools on empty board, and forgives a finger
  that lands a little way from where it first did.

**With a mouse:**

- **Double-click empty board** (or right-click) for the tools along the bottom:
  select, frame, arrow, link, notes, pen, eraser, shapes, mind maps and
  templates, with **Undo**, **Redo** and **Hide tools** beside them. To put
  them away: **Hide tools**, **Escape** with nothing selected, or double-click
  empty board again.
- **Click a thing once** to select it: handles to move and resize it, and
  nothing else.
- **Double-click a thing** for its bar.

**The bar over a thing**, either way: its colour or style, **Lock**, a **bin**
that deletes it at once, and **⋮** for everything else. Over a sticky note the
bar is kept to its colour, **Draw connector**, **Lock**, the bin and **⋮**, so
it fits a phone (since 8 November 2026); what AFFiNE put there besides moved
into **⋮**, in words, shown below:

  | In ⋮ | |
  |---|---|
  | **Frame section**, **Group section** | Put it, or what is selected, in a frame or a group |
  | **Bring to Front**, **Bring Forward**, **Send Backward**, **Send to Back** | Which one is on top when they overlap |
  | **Copy**, **Duplicate** | Copy it to paste elsewhere, or make a copy beside it |
  | **Create linked doc** | Turn it into a page of its own, linked from the board |
  | **Delete** | Take it off the board; **Undo** brings it back |
  | **Add to the page's writing**, **Take out of the page's writing** | For a sticky note only: whether it is also part of the page you read on **Write** (AFFiNE calls this Display in Page) |
  | **Fit height to the writing** | For a sticky note only, once it has been given a fixed height |
  | **Larger text**, **Smaller text** | For a sticky note only: 50%, 100% or 200% |

  The bin is AFFiNE's own Delete, moved onto the bar: on a phone it was the
  last of ten choices under ⋮.

- **To join things.** A selected **shape or sticky note** has a round dot on
  **each of its four sides**: top, right, bottom and left (since 8 November
  2026; a note used to have only left and right, and a tap made a new note with
  no line to it). **Tap a dot** and a new thing appears on that side with a line
  to it, put where nothing else is and brought into view if it would be off
  the edge. **Drag a dot** to another thing to join the two, or onto empty board
  to have AFFiNE offer what to make there. The card with your page's writing is
  locked, so it has no dots.
- **To write in it:** tap a selected sticky note or text again, or press
  **Add text** on a shape's bar.
- **Right-click** a thing (a sticky note too, since 8 November 2026, when it
  stopped putting the cursor in the note's text instead) or **press and hold**
  with a finger, then lift, to open its ⋮ menu at once. On an empty part of the board the same gesture
  brings the tools and a short menu: **Undo**, **Redo**, **Select everything**
  and **Show everything**.
- On a keyboard, AFFiNE's keys work with the tools put away: **S** a shape,
  **P** the pen, **T** text, **V** select, and Ctrl+Z and Ctrl+Shift+Z (Cmd+Z and
  Shift+Cmd+Z on a Mac) to undo and redo.
- **Lock** keeps a thing from being moved or deleted until somebody chooses
  **Click to unlock** on it.

The card with your page's writing is on the board too, and the room **locks**
it there, so tidying the board never takes the writing with it. Change the
writing on **Write**. (AFFiNE's own Delete would remove the page's writing with
the card; tried on 28 October 2026.)

Simple and Advanced show the same board. From 27 to 28 October 2026 the room
drew a bar of its own across the top of the board, in pictures and words, in
place of AFFiNE's bar for a selected thing, which never opened here; the room
had not told AFFiNE it was a whiteboard. Later on 28 October the tools were
put away until asked for, and on 29 October a finger got its own way in. See
`CHANGELOG.md`. The board is for
things a column of text is bad at: how a passage is built, who is related to
whom, a plan for a study on a wall. On a phone or tablet a finger on the board
draws; it no longer scrolls the room behind it.

---

## Pictures, tables, databases and the rest

Everything AFFiNE can do, this room can do, because it is the same editor with
the same set of blocks. Press `/` on a computer, or use the bar of buttons on a
phone:

- **Pictures and files.** Put a photograph of a page straight into your notes.
  They are kept in the church's own database like everything else in your room,
  and they are still there tomorrow. A photo from a phone camera is made
  smaller by itself before it is kept, and **loses the record of where it was
  taken**, as every photo in the app does. Other files can be up to one
  megabyte, because the database is shared by the whole church; for a large
  document, keep it in My Files and put a link to it here.
- **Tables**, and **databases** with a **table view** and a **kanban board** if
  you want to track a study across weeks.
- **Equations**, in proper mathematical notation.
- **`@` to link to another page** of yours, or to a date. A page that links to
  another shows the link at the bottom of the page it points at, so you can walk
  back the way you came.
- **Bookmarks and embeds**: a link laid out as a card, a YouTube video, and a
  whole page of yours embedded inside another.
- **Code**, if you ever want it.

---

## The one thing that does not work properly

**Code has no colours.** The block works, keeps what you type and copies out
fine, but the words are all one colour. The thing that colours them needs a
permission this app's security rules do not grant, and widening that rule is a
security decision rather than a styling one. Say the word if you want it and it
will be put to you properly.

---

## If you get stuck

Anything the room cannot do, it says on the screen. If a message here does not
match what you are seeing, that is worth reporting: a screenshot of the room
with the message in it is the fastest way to get it fixed.
