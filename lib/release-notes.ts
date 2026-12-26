// What's new: the release notes people actually read.
//
// A version number tells you a build changed. It does not tell you what changed,
// which is the only part anyone cares about. This is the list, newest first, in
// plain language. No commit hashes, no internal names, nothing a person would
// have to be a developer to parse.
//
// Add an entry at the TOP whenever a release goes out. `id` must be unique and
// must never be reused, because it is what the app remembers to work out which
// notes a person has already seen.

export interface ReleaseNote {
  id: string; // stable, never reused
  date: string; // YYYY-MM-DD
  title: string;
  items: string[];
}

export const RELEASE_NOTES: ReleaseNote[] = [
  {
    id: '2026-12-25-polished',
    date: '2026-12-25',
    title: 'Easier to read and to press',
    items: [
      'Small grey words, dates and hints are darker, so they are easier to read in every look.',
      'Links that stand on their own are taller, so a thumb finds them.',
      'On a phone, the little desk tab on the right edge no longer covers any words.',
      'When a pairing ends, its conversation can be read but nothing new can be added to it.',
    ],
  },
  {
    id: '2026-12-25-before-you-meet',
    date: '2026-12-25',
    title: 'Before you meet, and easier talking',
    items: [
      'Guides: open an Explorer and tap Before you meet. In a minute you see what to remember, one question to ask, the next lesson and a verse to pray with. Only you see it.',
      'After you meet, keep two things: what to remember, and what they will try. They are waiting for you next time.',
      'A message that finds no signal stays in the conversation, marked Not sent. Tap Try again when the signal is back.',
      'Voice messages can be played slower or faster.',
      'If your church has calls on, an appointment offers a voice call when it is time.',
    ],
  },
  {
    id: '2026-12-24-lighter',
    date: '2026-12-24',
    title: 'Quicker to open, easier to install',
    items: [
      'Every page is lighter, so the app opens with less data.',
      'On Android and on a computer, the install window now shows you what the app looks like first.',
      'The guides are smaller files, easier to send to somebody.',
    ],
  },
  {
    id: '2026-12-24-ten-minutes-at-home',
    date: '2026-12-24',
    title: 'Ten minutes at home',
    items: [
      'A short worship for your home, with nothing to prepare: a verse to sing, a short Bible reading, something to talk about and a prayer. Tap Ten minutes at home on Home.',
      'Put one phone where everybody can see it, or use it on your own. A person can read the passage to you, and you can hear the tune of the hymn.',
      'Every home has the same reading today, and Friday’s welcomes the Sabbath. It opens with no signal.',
      'Nobody is told that you opened it, and nothing is counted.',
    ],
  },
  {
    id: '2026-12-24-what-comes-next',
    date: '2026-12-24',
    title: 'Typing, last online, and what comes next',
    items: [
      'In a conversation you can see when the other person is typing, online, or when they were last online. Only the two of you see it. To hide yours, go to Settings, General. You then do not see theirs either.',
      'Appointments open on the next one, with its day in words. Tap Plan a time to add another, or Same time a week on.',
      'Used before is now a list you open when you want it. Delete one place, or all of them. Your appointments stay.',
      'Prayer: when God answers something you asked prayer for, you can say so. It is kept in a list to come back to, and you can tell the person who prayed.',
      'Lessons open on the next one you have not read. The others are one tap away.',
    ],
  },
  {
    id: '2026-12-24-one-thing',
    date: '2026-12-24',
    title: 'Meet Jesus: tell somebody your one thing',
    items: [
      'When you finish a study, one tap puts the thing you chose to do this week in a message to the person you walk with, and asks them to ask you how it went. Your question can go the same way.',
      'You can change the words, and nothing is sent until you press Send. Back takes you to your study again.',
      'Writing a longer message on a phone now has a wider box.',
    ],
  },
  {
    id: '2026-12-24-say-hello',
    date: '2026-12-24',
    title: 'Staying in touch',
    items: [
      'Guides: when you and an Explorer have not written or met for two weeks, My Explorers says so. Open them and tap a first sentence. You can change it, and nothing is sent until you press Send.',
      'Phoned them, or met them at church? Tap Already in touch. Only you see any of this.',
      'For everyone: a message you began and did not send is now removed from the device when you sign out, so nobody else on a shared phone can come across it.',
    ],
  },
  {
    id: '2026-12-24-meet-jesus',
    date: '2026-12-24',
    title: 'Study Room: Meet Jesus',
    items: [
      'Seven people who met Jesus, in the Gospel of John. Press play and a person reads the passage to you, with each verse lit as it is read. Tap any verse to hear it from there, or choose Slower.',
      'Then four short questions, one at a time: what you notice, what it says in your own words, one thing to do this week, and what you want to ask your Guide. Your answers are kept on a page only you can read, and you can stop and go on later.',
      'The words are the King James Version. The Bible beside your notes is now the King James Version too, in place of the World English Bible. Verses you already added to a page stay as they are.',
      'A reading is 1 to 2 MB, fetched only when you press play. After that it plays with no signal.',
    ],
  },
  {
    id: '2026-12-24-music-upright',
    date: '2026-12-24',
    title: 'Music: turn back upright',
    items: [
      'With your phone sideways in the Music room, a small button beside Leave turns it back upright. Look for the phone with a turning arrow. It is always there, even if you turned the phone by hand.',
      'If your phone does not let the app turn it, as on an iPhone, the button tells you how to do it yourself.',
    ],
  },
  {
    id: '2026-12-24-related-verses',
    date: '2026-12-24',
    title: 'Related verses in the Study Room',
    items: [
      'Open the Bible beside your notes, tap a verse, and press Related verses. You see other places that speak of the same thing, with their words.',
      'Tap one to read it in its chapter, then go back to where you began in one press.',
      'Keep the whole Bible on your device and this works with no signal too.',
    ],
  },
  {
    id: '2026-12-24-listen-to-a-lesson',
    date: '2026-12-24',
    title: 'Listen to a lesson',
    items: [
      'Lessons now have a Listen button. Your computer, iPhone or iPad reads the lesson to you, with the words on the screen as it goes. You can pause, stop, or slow it down.',
      'It uses only a voice that is already on your device, so the lesson is not sent anywhere. Android phones do not have the button yet, because there we cannot be sure of that.',
      'Colours were checked in every look, so words stay easy to read. Small words are bigger, switches are easier to press, and the browser tab says which room you are in.',
      'New page: How you are kept safe. Two minutes, in plain words, with what the app cannot promise too. Find it on the sign-in page or in Search.',
    ],
  },
  {
    id: '2026-12-23-study-a-lesson',
    date: '2026-12-23',
    title: 'Study a lesson, not only read it',
    items: [
      'Every lesson now has a Study this button. It opens the lesson on a page of your own Study Room, with questions to answer in your own words.',
      'What you write there is yours alone. Press Study this again and the same page opens.',
      'Guides: on a page of your Study Room, Make it a lesson takes your words to the lesson form. Nobody sees it until you share it.',
    ],
  },
  {
    id: '2026-12-23-calendar-in-the-side-panel',
    date: '2026-12-23',
    title: 'Your calendar, one tap away',
    items: [
      'The side panel now opens on a calendar of your appointments. On a phone or tablet, tap the small tab on the right edge.',
      'Tap a marked day to see who you are meeting, where, and the button to join.',
      'Choose once where your appointments should go: this app, your phone or computer, Google Calendar, or all of them.',
    ],
  },
  {
    id: '2026-12-23-meeting-again',
    date: '2026-12-23',
    title: 'Meeting again is easier',
    items: [
      'After a time together, Appointments asks "Did you meet?", then offers the same time next week. You look it over and send it yourself.',
      'Planning another? The call links and places you two used before are there to tap.',
      'Put an agreed appointment on your own calendar, with a reminder a day before and an hour before.',
      'Guides: My Explorers puts whoever is waiting on you first, and says why in a few words.',
    ],
  },
  {
    id: '2026-12-23-read-and-remember',
    date: '2026-12-23',
    title: 'Read a book, and remember it',
    items: [
      'A PDF can now be read like a real book. Pull the page by its edge and it turns like paper.',
      'Small print? Tap Words, and the page becomes large writing you never have to push sideways.',
      'Find a word anywhere in a PDF, bookmark a page, and come back to where you stopped.',
      'New in the Study Room: Read. Tap a paragraph, say what it means in your own words, and it is kept in your notes.',
      'New in the Study Room: Review. A verse or a question comes back in a day, then three, then a week, so it stays with you.',
      'On a phone, the Bible beside your notes can be made smaller, so you can see what you are writing.',
      'The Music room now wears the look you chose in Settings.',
    ],
  },
  {
    id: '2026-12-23-scans-that-play',
    date: '2026-12-23',
    title: 'Photograph a page, and hear it',
    items: [
      'Scan a page of printed music in Pieces, and your phone reads the notes and plays them, every part.',
      'The app finds the corners of the paper for you, and one piece can have several pages.',
      'A scanned PDF plays too. Nothing is sent anywhere: your phone does the reading.',
      'A sharp photo in good light reads best. Check it against the page before the choir learns from it.',
      'New in Pieces: Try these. Six pieces ready to open, from Amazing Grace to a chorus for choir and orchestra.',
      'A hymn opens as Soprano, Alto, Tenor and Bass, so you can hear your own line.',
      'Many more music PDFs open, and scanned PDFs that showed blank pages now show, in the Library too.',
      'The Tuner hears you better in a noisy room and on a small phone.',
    ],
  },
  {
    id: '2026-12-22-the-bible-beside-the-notes',
    date: '2026-12-22',
    title: 'The Bible, beside your notes',
    items: [
      'On a page in the Study Room, tap Bible to read beside it. Tap a verse to add it to your page, or say it from memory.',
    ],
  },
  {
    id: '2026-12-22-music-sideways',
    date: '2026-12-22',
    title: 'The Music room, sideways',
    items: [
      'Music is now a place of its own, with nothing but your instruments. Tap Leave to come back.',
      'On a phone, tap Turn sideways: the sheet sits on top and the piano runs right across the bottom.',
      'Press Listen on a piece and watch: every note lights as it sounds, and the piano keys go down with it.',
      'The Tuner tunes a guitar, ukulele, bass or violin. Play a string, and it says tighten or loosen.',
      'Stripes on the Tuner crawl while a note is out and stand still when it is right.',
      'The Conductor now moves the way a hand does. Straight lines are still there if you prefer them.',
      'On an upright phone a PDF fits across the screen in rows, with larger notes.',
      'In Learn, Today’s mix gives you three short things in turn: a game, a piece to play again, and a new one.',
      'Listen is a record player now. It turns while there is sound, and the arm shows how far along you are.',
      'After Play, you are told if you tend to come in early or late, or sing a little low or high.',
    ],
  },
  {
    id: '2026-12-22-learn-to-play',
    date: '2026-12-22',
    title: 'Learn to play, in the Music room',
    items: [
      'A new Learn folder teaches the piano a minute at a time, with the keys on your screen. No piano needed.',
      'It lights the next key and waits for you, or counts you in and shows how it went, in stars.',
      'Play well and candles light on the piano. In a hymn, each one brings another choir voice in to sing with you.',
      'In Play, a band joins you: tap players in, ring bells that always fit, and hear your own tune come round again.',
      'The way into Music is now six bright tiles that move, and every note has its own colour.',
      'Twelve hymns with their words and all four parts, and two games: Read the note, and Echo the tune.',
      'Your own scores now open as real sheet music, with a line that follows the playing and a Practise button.',
      'Music PDFs are read much more accurately, and one that cannot be read is kept as pages.',
      'In the Study Room, Bold, Italic and Link are back whenever you choose a word.',
    ],
  },
  {
    id: '2026-12-16-calls-in-the-chat',
    date: '2026-12-16',
    title: 'Video and voice calls in the chat',
    items: [
      'Once your church switches calls on, a Guide and their Explorer can call each other from the conversation.',
      'Leaders can call a Guide. A Guide can ask the leaders to call them.',
      'Calls are never recorded. Only the time and length are kept.',
      'Every call screen has a Report button at the top, away from hang-up.',
    ],
  },
  {
    id: '2026-11-17-deleting-reaches-everyone',
    date: '2026-11-17',
    title: 'Deleting now really deletes',
    items: [
      'When a Guide or the Director deletes a study, a lesson or a resource, it is gone for their Explorer too.',
      'A Guide who puts away a study or resource someone else wrote also takes it back from their Explorers.',
      'If something cannot be deleted, the app now says so instead of pretending it was.',
      'An appointment you call off leaves your list at once. The other person is told who called it off, and both of you keep it in the Appointment record.',
    ],
  },
  {
    id: '2026-11-17-updates-pictures',
    date: '2026-11-17',
    title: 'Church news with pictures',
    items: [
      'Church & Mission Updates now opens on Good News: the newest stories with their own photos, one at a time. Tap one to read it on the organisation’s site.',
      'Every story card shows its photo too, and Discover cards have pictures.',
      'More of the world church to choose from: the South Pacific, Inter-American and Trans-European Divisions, ADRA and Adventist World Radio. Tap Choose to pick yours.',
    ],
  },
  {
    id: '2026-11-17-discover-cards',
    date: '2026-11-17',
    title: 'Discover apps on Home',
    items: [
      'Discover shows the apps and study sites your church recommends, in its own place on Home. Church news stays in Church & Mission Updates.',
      'Tap Add to Pocket to keep one in your Pocket, or tap × to skip it. A skipped card stays away on this device.',
      'Admins and Executive Directors add apps with + Add an app, and can take one off again for everybody.',
    ],
  },
  {
    id: '2026-11-16-appointment-record',
    date: '2026-11-16',
    title: 'An appointment record for both of you',
    items: [
      'Under Appointments, the Appointment record lists every appointment you and your Guide or Explorer have made, and how it ended: took place, called off, moved, declined, did not happen or never answered, with who said so, when, and why.',
      'Nothing is erased. Deleting an appointment keeps it in the record as called off.',
      'Once an agreed time has passed, either of you can tap We met or It did not happen.',
    ],
  },
  {
    id: '2026-11-16-study-room-start',
    date: '2026-11-16',
    title: 'A calmer Study Room, and four ways to start',
    items: [
      'The Study Room opens on Start studying: Bible study on screen, Study on paper with your Bible and notebook, Sermon notes, and Today\u2019s journal. Each opens a page already laid out.',
      'Study on paper walks you through copying the key verse, underlining and drawing, then adding a photo of your notebook page.',
      'Your text size and theme can now be changed from the room drawer on the right, as well as in Settings, and the chosen one is always readable.',
    ],
  },
  {
    id: '2026-11-16-activity-reaches-you',
    date: '2026-11-16',
    title: 'You are told when something happens',
    items: [
      'Your bell, and your phone if notifications are on, now tell you when your Guide or Explorer sends a message, shares something, gives or finishes a study, reads a lesson, or arranges, confirms or moves a meeting; when you are paired; when your Guide posts for you; and when the church posts a notice. Guides and leaders hear about the Guides\u2019 room.',
      'A busy conversation is one notification until you read it, and the words of a message are never shown on a lock screen.',
    ],
  },
  {
    id: '2026-11-16-guide-commitments',
    date: '2026-11-16',
    title: 'Guide commitments, in the invitation',
    items: [
      'A Guide\u2019s invitation e-mail lists six safeguarding commitments. Accepting the invitation is agreeing to them, and anyone invited can decline from the same e-mail.',
      'Every invitation links the Terms and the Privacy Notice. A Guide can read their commitments again in Settings.',
    ],
  },
  {
    id: '2026-11-16-reports-and-pulse-live',
    date: '2026-11-16',
    title: 'Reports and the Mission pulse keep up live',
    items: [
      'Admin Reports show which reports have new replies and how long one has waited, and say at the top what is waiting.',
      'The Mission pulse refreshes itself as things change. Its analysis now says when most journeys sit on the same point instead of reporting a strong link that is not there.',
    ],
  },
  {
    id: '2026-11-16-pulse-warnings-automations',
    date: '2026-11-16',
    title: 'Warnings and automations for leaders',
    items: [
      'Analytics has Alerts: rules that warn when an Explorer waits too long for a Guide, a request goes unanswered, a journey stops, a Guide carries too many, or the numbers fall. Change any line or switch a rule off.',
      'Automations can add follow-ups for stalled journeys, ask the Guides for help, tell you on this device, and write a weekly briefing. Each says what it will do first, and runs only when you choose, or by itself if you set it to Automatic.',
    ],
  },
  {
    id: '2026-11-15-mission-pulse',
    date: '2026-11-15',
    title: 'The Mission pulse for leaders',
    items: [
      'Analytics now opens on the Mission pulse: what needs a leader first (people waiting for a Guide, unanswered requests, journeys that have stopped), then what happened in the last 7, 30 or 90 days or 12 months against the period before.',
      'Each number has a small chart and its change, the journey shows every stage with how long people have been there, and a section shows the app\u2019s own health. Counts only, never names.',
      'Analysis asks what goes with progress (waiting for a Guide, meetings, a Guide\u2019s number of people, digital or in person) and says plainly when there are too few journeys to tell. Raw data shows the numbers behind every chart, with a CSV to download.',
    ],
  },
  {
    id: '2026-11-15-read-an-epub',
    date: '2026-11-15',
    title: 'Read an EPUB book',
    items: [
      'A book (.epub) kept in My Files now has a Read button. It opens like a real book: pages side by side on a wide screen, one on a phone. Tap the edge of the page, swipe, or use Next and Previous to turn it.',
      'Contents jumps to any chapter. Aa changes the text size, colour (Paper, Sepia or Night) and letters. Scroll shows a chapter as one long page. The app remembers where you stopped in each book.',
      'A book cannot run anything or reach the internet from inside the reader.',
    ],
  },
  {
    id: '2026-11-15-read-a-pdf-like-a-book',
    date: '2026-11-15',
    title: 'Read a PDF like a book',
    items: [
      'In the PDF reader, tap Book to read one page at a time, or two side by side on a wide screen. Turn with Next and Previous, the arrow keys, or a swipe. Tap Scroll to go back. The reader remembers your choice.',
    ],
  },
  {
    id: '2026-11-15-library-opens-on-adding',
    date: '2026-11-15',
    title: 'My Files starts where you add things',
    items: [
      'With nothing on your device yet, My Files opens straight on Upload files and the link box. Choose as many files as you like, or drop them (or a link) right onto the card.',
    ],
  },
  {
    id: '2026-11-14-read-a-pdf',
    date: '2026-11-14',
    title: 'Read a PDF in My Files',
    items: [
      'A PDF kept on your device now has a Read button. It opens full screen inside the app, with larger and smaller text and a page count.',
    ],
  },
  {
    id: '2026-11-14-chat-your-way',
    date: '2026-11-14',
    title: 'Say it your way in a chat',
    items: [
      'Tap the smiling face beside the paperclip for emoji, stickers, effects and your chat\'s look.',
      'Stickers such as "Praying for you" and "Happy Sabbath" send with one tap.',
      'Send a message with confetti, hearts, stars, balloons or fireworks. Nothing moves for anybody who has asked their device for less motion.',
      'Choose the colour of your messages and what is behind the chat. Only you see it, on your own device.',
      'More reactions: hold a message, then tap More reactions.',
    ],
  },
  {
    id: '2026-11-13-plan-shelf',
    date: '2026-11-13',
    title: 'Your plans, in folders',
    items: [
      'Sabbath programs and evangelistic meetings sit in folders you open like a file manager. Tap the folder button on a plan to move it, or to make a new folder.',
      'Each plan says who can see it: only you, your Guides, your Explorers, or everyone.',
      'Directors can now show a plan to the Guides of the church; Guides can show it to their Explorers, or keep it to themselves.',
    ],
  },
  {
    id: '2026-11-13-simpler-home',
    date: '2026-11-13',
    title: 'A simpler Home, and a little celebration',
    items: [
      'Finish a lesson or take a step forward on your journey and the app celebrates with you, a little differently each time.',
      'Home is simpler: a shared Sabbath program or meetings shows as one short announcement that opens This Sabbath.',
      'Deleting a Sabbath program or meetings now takes every shared copy down, and you can take down what you shared from This Sabbath.',
      'Lesson studies can carry a picture: tap Add a picture.',
      'Your profile at the top is now a simple icon: green when you are connected, red when you are offline.',
      'The invitation to install the app asks far less often, and you can tell it not to ask again.',
    ],
  },
  {
    id: '2026-11-12-search-and-changes',
    date: '2026-11-12',
    title: 'Search the app, change an appointment',
    items: [
      'There is a search box at the top. Type any word, a setting, a room, a look or a question, and go straight there.',
      'An appointment can now be changed. Tap Change, pick the new time or place, and send it; the other person confirms the new time, and the old one is called off with a note.',
      'When a Sabbath program or evangelistic meetings are deleted, they come off This Sabbath for everyone they were shared with. Posting them again replaces the earlier copy.',
      'Typing a place for an appointment shows matches sooner.',
      'Each look now moves in its own way, and every look but Old Classic has simple line icons.',
    ],
  },
  {
    id: '2026-11-12-full-width',
    date: '2026-11-12',
    title: 'A full-width page on a computer',
    items: [
      'On a computer, your office or room on the right now has a Full width button at the top. Press it and the page takes the whole screen; your office waits behind the small cabinet tab on the right edge, just as on a phone.',
      'To bring it back beside the page, open it from the tab and choose Keep beside the page.',
    ],
  },
  {
    id: '2026-11-12-a-new-home',
    date: '2026-11-12',
    title: 'A new look, a new Home, and news from the wider church',
    items: [
      'The app has a new look called Modern: lighter, calmer and a little livelier. If you prefer the old one, choose Old Classic in Settings, General, Look. It is exactly as it was.',
      'Home greets you by name, with This Sabbath, the Study Room and the web apps in your pocket one tap away.',
      'Under your church\'s announcements and blog, Church & Mission Updates shows what is new at the General Conference, your Division and other Adventist organisations. Tap Choose to pick whose updates you see. Each story opens on that organisation\'s own site.',
      'Sent a resource to the wrong person? Tap Send on it, then the name that has it, and take it back.',
    ],
  },
  {
    id: '2026-11-11-passwords-of-eight',
    date: '2026-11-11',
    title: 'A password now needs 8 characters, not 10',
    items: [
      'When you choose a new password, 8 characters are enough. A few words only you would put together is still the easiest to remember and the hardest to guess.',
      'Your current password keeps working. Nothing to do.',
    ],
  },
  {
    id: '2026-11-08-whiteboard-tools',
    date: '2026-11-08',
    title: 'Simpler whiteboard tools, and notes that join on every side',
    items: [
      'On a phone, More under the whiteboard tools now opens a second row with Move, Line, Marker and Frame, and Less folds it away again. Your first row stays where it is.',
      'The bar over a note now fits on a phone: Colour, Connect, Lock, Delete and ⋯. The rest is in ⋯, in plain words.',
      'A selected note has a dot on each side: top, right, bottom and left. Tap one to add a new note there, joined by a line, or drag it to join another note.',
    ],
  },
  {
    id: '2026-11-03-a-new-page-unfolds',
    date: '2026-11-03',
    title: 'A new program opens smoothly',
    items: [
      'In the Sabbath program and Evangelistic meetings, pressing New is now one smooth movement: the choices grow open and the screen glides to them, the list fades away, and the new program or series settles gently into view. Nothing pops.',
      'Opening one you already made does the same. If your phone is set to reduce motion, it simply appears.',
    ],
  },
  {
    id: '2026-10-29-back-stays-in-the-study-room',
    date: '2026-10-29',
    title: 'Back stays in the Study Room',
    items: [
      'On a page in the Study Room, Back goes back to the room, where you opened the page from, not out to the menu. That is the button at the top left, which now says Study Room, and the phone’s own Back or back swipe.',
      'From the room’s list of pages, the same button still says Hope Beacon and takes you out.',
      'Pages, the list and the whiteboard now come in with a short, gentle movement instead of jumping. If your phone is set to reduce motion, nothing moves.',
    ],
  },
  {
    id: '2026-10-29-who-is-waiting-is-named',
    date: '2026-10-29',
    title: 'You can see who is waiting to be approved',
    items: [
      'When somebody you invited finishes signing up and is waiting for a Director, the notice now starts with their name instead of “Somebody”. Notices already in your bell say who, too.',
    ],
  },
  {
    id: '2026-10-29-the-whiteboard-by-finger',
    date: '2026-10-29',
    title: 'The whiteboard on a phone or tablet',
    items: [
      'Tap a shape, a note or a drawing once to change it. Its bar opens straight away, and every button on it, every choice under its three dots and every colour is big enough for a finger.',
      'The bar has a bin: one tap deletes the thing, and Undo brings it back. A computer has the bin too.',
      'A Tools button sits in the corner of the board. On a phone it opens a row of the tools, each with its name under it: Select, Pen, Eraser, Shape, Note and Text, with More for the rest.',
      'A double-tap no longer has to land on exactly the same spot.',
    ],
  },
  {
    id: '2026-10-28-feedback-is-handed-on',
    date: '2026-10-28',
    title: 'Feedback you can follow',
    items: [
      'After you send feedback, Settings shows what became of it: Received, Being looked at, or Done and in which version.',
      'Directors and the Executive Director write each piece up in their own words, without names, and choose who takes it: themselves, a developer, or an AI tool.',
      'What leaves your church is the write-up, never what you wrote, your name or how to reach you.',
    ],
  },
  {
    id: '2026-10-28-terms-of-use',
    date: '2026-10-28',
    title: 'Terms of Use, and what you agree to',
    items: [
      'There are now Terms of Use: what you and your church can expect of each other here. Read them from Settings, or at the bottom of the help page.',
      'When you join, you tick a box agreeing to the Terms of Use and the Privacy Notice. Each is one tap away from the box, and the box starts empty. The permission to keep your information is still its own box beside it.',
      'If either document changes, the app tells you what changed and asks you once before you carry on. Members already here are asked once too.',
      'Both documents name your church and the person who answers privacy questions, once your church has filled them in. Directors do that under Settings, Church, Legal details.',
    ],
  },
  {
    id: '2026-10-28-a-clean-whiteboard',
    date: '2026-10-28',
    title: 'A clean whiteboard, with its tools when you ask',
    items: [
      'The whiteboard opens with nothing over it but your work. Double-tap an empty part of it (double-click or right-click on a computer) and its tools appear along the bottom, with Undo, Redo and Hide tools beside them.',
      'Tap a shape, a sticky note or a drawing once to select it and move it. Double-tap it for its small bar: its colour, Lock, and three dots for the rest.',
      'To write in a sticky note, tap it again once it is selected. On a shape, press Add text on its bar.',
      'Press and hold with a finger, or right-click, to open the three dots straight away.',
      'Taking a copy of your pages is now called Take a copy of every page: Markdown files, pictures and all, that open in any notes app.',
    ],
  },
  {
    id: '2026-10-28-the-study-room-has-templates',
    date: '2026-10-28',
    title: 'Simple has the whole Study Room, and Advanced has templates',
    items: [
      'Simple now has everything the Study Room does: Starred, the Journal, folders, tags, saved views, the star on each page, File this page, and taking a copy of your pages as Markdown files, or bringing Markdown in.',
      'Advanced adds Templates: ten pages already laid out, ready to fill in. For teaching, a lesson plan, attendance and a weekly plan. For the office, meeting notes and a task board. For church, sermon notes, a Bible study and a prayer list. For staff, a volunteer schedule and an event plan.',
      'A page made from a template is an ordinary page: change, move or delete any line of it. Undo takes back what you write, never the template.',
      'On a phone, a table wider than the screen scrolls sideways inside itself, and the page stays where it is.',
    ],
  },
  {
    id: '2026-10-28-the-whiteboard-works-like-the-ones-you-know',
    date: '2026-10-28',
    title: 'The whiteboard works like the ones you know',
    items: [
      'Tap a shape, a sticky note or a drawing and a small bar appears right over it, with its colour, Lock and three dots. The three dots open everything else: bring to front or send to back, copy, duplicate, put it in a frame or a group, and delete.',
      'Right-click anything, or press and hold it with a finger, to open the same menu straight away.',
      'The tools are along the bottom of the board, as on other whiteboard apps. The big bar of pictures and words at the top is gone.',
      'Undo and Redo are two buttons in the board\u2019s top corner, for phones and tablets with no keyboard.',
      'The card with your page\u2019s writing is locked on the board, so it cannot be moved or deleted by accident. Change the writing on Write.',
      'On a page, select some words and a bar appears over them: Bold, Italic, Link and the rest, and three dots for Copy, Duplicate and Delete. On the first lines of a page it used to open hidden behind the bar of Heading, List and To-do.',
      'Pressing Undo many times on a new page no longer takes the page itself apart.',
    ],
  },
  {
    id: '2026-10-27-admin-reports-is-a-conversation',
    date: '2026-10-27',
    title: 'Admin Reports is reports and a conversation, not a court room',
    items: [
      'The online court room is gone. Admin Reports lists reports, and each one has a conversation about it.',
      'When a Director picks up a report, the person who raised it is told and can talk with them there. The church\u2019s other leaders who may handle it can read the conversation too, so nothing is said there between two people only.',
      'Once a Director has read a report, they may bring the person it is about into the conversation so it can be talked through together. The person who raised it is told when they do, and that person never sees pictures or files attached to the report.',
      'A report made before today stays private from the person it is about, as it was promised.',
      'Directors find Suspend or remove in the Admin room, under Safeguarding.',
    ],
  },
  {
    id: '2026-10-27-a-simpler-study-room',
    date: '2026-10-27',
    title: 'The Study Room is simpler, and the whiteboard says what you can do',
    items: [
      'On a page, the bar above your writing has four things, each a picture and a word: Heading, List, To-do and Quote. More shows everything else as cards that show what each one makes, including a picture from your phone and today\u2019s date.',
      'Folders and tags are behind one button, File this page, which says what each is for. The two empty boxes under the title are gone.',
      'Every page can be a whiteboard, in Simple too. The bar at the top of the board has its tools in words: Select, Pen, Shape, Sticky note, Words, Arrow and Eraser. In Simple it is the only bar; Advanced adds AFFiNE\u2019s full set along the bottom.',
      'Tap anything on the whiteboard to see what you can do to it: write on it, colour it, copy it, bring it to the front or send it to the back, or delete it, with Undo straight after. Right-click it, or press and hold with a finger, for the same.',
      'Undo works now, on pages and on whiteboards: Ctrl+Z on a keyboard, or Undo on the whiteboard\u2019s bar. Before this it did nothing in the Study Room.',
    ],
  },
  {
    id: '2026-10-27-a-forgotten-password-has-its-own-page',
    date: '2026-10-27',
    title: 'A forgotten password has a page of its own',
    items: [
      'Tap Forgot your password? on the sign-in screen and it opens its own page: type your e-mail address, and we send you a link.',
      'The link opens a page for choosing your new password, with your account named at the top. If your account uses an authenticator app, it asks for the code there too.',
      'When something cannot be done, the app now says why in plain words: a link that has run out, a password you already have, or asking for a second e-mail too soon.',
      'Once your new password is saved, every other phone or computer signed in to your account is signed out.',
    ],
  },
  {
    id: '2026-10-26-giving-and-safety-updates',
    date: '2026-10-26',
    title: 'You can help keep the app running, and it has the October safety updates',
    items: [
      'On Home, under Notices, everybody can see this month\'s goal for keeping the app running, how much has come in so far, and how to give: the church\'s own GCash, bank account or QR code. Nobody can see who gave or how much.',
      'Directors set it up in Settings, under Giving, and name the treasurers.',
      'Treasurers record each gift when it reaches the church\'s account, and only they see the list. The app never takes or holds any money.',
      'The app is built on the newest versions of the pieces it is made from, with the safety fixes released in the week of 14 to 21 October.',
      'Giving is optional. It appears only if your church chooses to switch it on.',
    ],
  },
  {
    id: '2026-10-21-the-door-by-email',
    date: '2026-10-21',
    title: 'Leaders can open the court room with a code sent by email',
    items: [
      'A church can choose to let its leaders into the court room with a code sent to their email, for when an authenticator app will not work for them.',
      'Press Email me a code, and type the code from the email. It works for ten minutes, once, and only on the phone or computer that asked for it.',
      'A refused authenticator code now says why it was refused.',
      'Ready as soon as your church switches it on.',
    ],
  },
  {
    id: '2026-10-21-admin-reports-on-every-screen',
    date: '2026-10-21',
    title: 'Admin Reports is simpler, on a phone, a tablet and a computer',
    items: [
      'Your cases are on two shelves: Now, for what is still going on and anything ruled this week, and Earlier, with a search once there are more than a few. Tap anywhere on a case to open it, and All cases to go back.',
      'A case opens on its own, at the top of the screen, instead of under the list.',
      'Inside a case, Record, Exhibits, the Desk and Tools are tabs on a phone, a tablet and a narrow computer window, and side by side on a wide screen. The tabs stay under the top bar as you scroll.',
      'What you just did is said just above the bar at the bottom of the screen, where you are looking.',
      'Tools are in one place: anybody in a case can check its record and keep a copy.',
      'The judge\'s desk has Simple and Advanced. Simple is what every hearing needs: call a witness, and end the hearing. Advanced adds the rest of the judge\'s tools.',
      'Ready as soon as your church\'s database has the court room\'s update.',
    ],
  },
  {
    id: '2026-10-21-the-board-rules',
    date: '2026-10-21',
    title: 'A trial is a live room, its judge is drawn, and the Church Board rules',
    items: [
      'A trial in session is drawn as a court room with everybody in it as a figure in their place: the judge at the bench, the people called at their stands and in the witness box. Whoever has it open now is lit up; whoever does not is shown as away. When somebody speaks, the start of what they said appears over them. The figures stand still if your device is set to reduce motion.',
      'The judge is drawn at random from the church\'s leaders free to hear the case, never the person it is about or anybody called to it, and the draw is on the record so anybody on the bench can check it. A judge can step down, and another is drawn.',
      'The leader who brought a case presents it: they can speak and put exhibits before it.',
      'The judge no longer decides the case. The hearing ends with the judge\'s recommendation, and nothing happens to anybody\'s account. The Church Board gives the final ruling outside the court room, and it is written into the trial, which is when a suspension or removal is carried out.',
      'Admin Reports is no longer marked beta.',
      'Ready as soon as your church\'s database has its update.',
    ],
  },
  {
    id: '2026-10-20-leave-to-answer',
    date: '2026-10-20',
    title: 'A suspended member can answer, and a deleted account stays on the record',
    items: [
      'The judge of a trial can give somebody called to it, whose account is suspended, leave to answer: for an hour, a day, three days or a week they can sign in and use the court room for that trial, and nothing else in the app opens. It ends when the judge ends it, when its time runs out, or at the decision, and the account is switched off again on every phone. It is written on the record and the church\'s leaders are told.',
      'A suspended member can now be called to a trial as a witness.',
      'Safeguarding reports, their conversations and their evidence stay when the account of the person who raised them, or of the person they are about, is deleted. A deleted person\'s name is shown with "(account deleted)" in reports and trials, and nothing else about them is kept.',
      'Ready as soon as your church\'s database has its update.',
    ],
  },
  {
    id: '2026-10-20-the-court-room',
    date: '2026-10-20',
    title: 'Trials are heard in a court room',
    items: [
      'Admin Reports holds a court room, ready as soon as your church\'s database has its update: until then, the room you had works as before.',
      'Its door asks who you are again before it opens: a code from your authenticator app for leadership, your password for anybody else called to a case. It stays open for 30 minutes, so a case stays private if somebody else picks up your phone.',
      'Photos, recordings, videos, PDFs and written statements can be put before a trial as exhibits, lettered A, B, C and kept exactly as given. Each has a fingerprint, checked again every time anybody opens it, so a changed file shows.',
      'Everything that happens in a trial is written in order on its record, each line chained to the one before, and the decision seals it. Anybody in the trial can check the record and save a copy.',
      'What was said in a trial now stays on its record when the account of somebody who spoke is removed, as the rest of the safeguarding record always has. Somebody who cannot sign in can still have their say: the judge writes it down as theirs.',
    ],
  },
  {
    id: '2026-10-20-a-study-room-for-everybody',
    date: '2026-10-20',
    title: 'A Study Room for everybody, and one that keeps your writing',
    items: [
      'The Study Room is open to everybody in the app now, not only Explorers, and it is no longer marked Beta. Each person\'s room is their own: nobody else can read it.',
      'It looks like a study: the places in a bookcase, your pages on a desk under a reading lamp, and the page you are writing on as a sheet of paper with a margin and a ribbon.',
      'Your writing is kept on your device as well as in the church\'s database, so the room opens at once and works with no signal. What you write offline reaches the church the next time there is a connection. A line under each page\'s name says where it is. Signing out deletes the copy on the device.',
      'Delete forever now really deletes: from the device, from the database, and any picture only that page used. Before, an emptied room could bring a deleted page\'s writing back.',
      'A photo from a phone camera is made smaller by itself and loses where it was taken, instead of being refused for being over one megabyte.',
      'A page that has not arrived yet says so on the page, with Try again, instead of the whole room saying it did not answer. Something that goes wrong once shows a line at the top and goes away, instead of replacing the room.',
      'On a narrow phone the four buttons above a page sit on two lines, so Quote is no longer cut off. On the whiteboard, a finger draws instead of scrolling the room.',
    ],
  },
  {
    id: '2026-10-18-beacons-own-sound',
    date: '2026-10-18',
    title: 'Alerts have a sound of their own',
    items: [
      'While Beacon is on your screen, a new alert plays Beacon\'s own sound: three quick glassy notes, rising and then settling. You hear it once, not twice: the phone\'s usual sound is held back for it.',
      'When Beacon is not on your screen, your phone\'s own notification sound plays as before, following your ringer and Do Not Disturb. Phones do not let any web app choose that one.',
      'Every alert now makes a sound. Before, a second alert arriving while the first was still showing replaced it without a sound, so a second message, or a prayer request after a message, could go unheard.',
      'Settings, General, Notifications: Hear it, and a switch to turn Beacon\'s sound off.',
    ],
  },
  {
    id: '2026-10-16-works-with-no-signal',
    date: '2026-10-16',
    title: 'Every screen opens with no signal',
    items: [
      'Once Beacon has been opened with a signal, every screen and every tool is kept on your phone: the Music room and all five of its folders, This Sabbath, the Office, the study room, the drawing board and the PDF reader. Before this, only the screens you had already opened worked, and the Tuner, the Conductor, Pieces and Play did not open at all.',
      'Signed in, you see what you last saw. The app keeps a copy of what your screens showed, for your account only, and deletes it when you sign out. Sending, posting and answering still need a signal, and the app says so when you try.',
      'A Guide\'s Explorers open with no signal too: the pages of the people on your lists are kept.',
      'Settings, General says whether everything is on your phone yet. The first time it takes about 5 MB, fetched in the background; after an update, only what changed. With Data Saver on, the biggest tools are kept the first time you open them.',
    ],
  },
  {
    id: '2026-10-15-a-simpler-tuner',
    date: '2026-10-15',
    title: 'A simpler Tuner: a dial, a button, and a keyboard to sing to',
    items: [
      'The Tuner is a dial with your note in the middle, and one round button to start and stop listening. The words are gone; the dial says In tune, or how far off you are.',
      'Starting note and Concert pitch are one line each. Tap Concert pitch to open it.',
      'Sing the note, in Advanced settings, is a piano keyboard. Tap a key, sing it and hold it, and it says Perfect, Close, or Try again with what you sang. Sing again after a breath and it tells you again.',
      'The voice trail, the drone and your instrument are under More tools.',
      'On a tablet or a computer the dial sits beside its settings, or beside Sing the note, with two octaves of keys. On a computer you can type the note: A S D F G H J K are C to C, Z and X change the octave. The Play keyboard can be played the same way.',
      'On a computer the Music room uses the whole width of the window, so the Tuner fits on one screen with less scrolling. Your desk waits in its drawer (the tab on the right edge) unless the window is very wide, and the title and the folder button share one row.',
      'Sing the note now hears every try. A breath taken while the last grade was still showing used to be missed, so the same note sung again straight away was not graded.',
    ],
  },
  {
    id: '2026-10-14-sing-the-note',
    date: '2026-10-14',
    title: 'Sing the note, and a tuner that hears each note exactly',
    items: [
      'In the Music room, Tuner, tick Advanced settings and you will find Sing the note. Choose one note, or a run of five to ten (or let the app pick them for your voice), sing each one and hold it, and the tuner tells you whether you hit it: the right note, in the right octave. If you did not, it tells you what you sang instead.',
      'Hit every note and you are told so: Perfect pitch!',
      'Choose how close counts: Choir (within a quarter of a semitone) or Exact (within a tenth). Leave Play each note before I sing it off for the real test, from memory.',
      'The tuner itself hears more exactly: a singer with a wide vibrato is shown one note, not two; "ee" at the top of a voice is no longer missed; and a thin phone microphone no longer shows a low note an octave out. It was checked against real singing marked by trained musicians.',
      'Your voice, the drawing of the last ten seconds, is redrawn: one octave at a time, a row for each note with its name large enough to read on a phone, the note you are singing lit, and each note its own line. A stray sound no longer draws a tall streak.',
      'The microphone is used only while you sing, and nothing is recorded or sent.',
    ],
  },
  {
    id: '2026-10-13-choose-your-language-first',
    date: '2026-10-13',
    title: 'Choose your language before you sign in',
    items: [
      'The front door and the sign-in page now have a language chooser in the corner. Sixteen languages are offered, and the phone or computer keeps your choice after you sign in.',
      'The front door, the sign-in page and its messages, the code screen of two-step sign-in, and the bar along the bottom are translated. Arabic reads right to left. Everything else is still in English for now, including the permission you give when you join.',
      'The translations are drafts. If you speak one of these languages and something reads wrong, tell your church so it can be corrected.',
      'For developers: a guide and working examples for building your own app or server in Rust, C++, JavaScript, Python, PHP, Go, Java, Dart or plain REST, with the privacy rules kept in the database (docs/IN-ANY-LANGUAGE.md).',
    ],
  },
  {
    id: '2026-10-13-two-step-sign-in',
    date: '2026-10-13',
    title: 'Two-step sign-in',
    items: [
      'You can add a second step to signing in: a six-digit code from an authenticator app on your phone, such as Google Authenticator or Microsoft Authenticator. Somebody who learns your password still cannot sign in as you.',
      'Turn it on in Settings, on the Password page. It is recommended for Directors and other church leaders.',
      'Once it is on, each new sign-in asks for your password and then the code.',
    ],
  },
  {
    id: '2026-10-07-questions-people-ask',
    date: '2026-10-07',
    title: 'Questions people ask',
    items: [
      'Answers to the questions people ask: what the app is, who can see what, signing in, your information and the law, and finding your way around. Search them, or tap a question to read its answer.',
      'They are on the front door and the sign-in screen for anybody, before signing in, and in Settings, under Help, once you are in.',
      'The privacy notice now says plainly that conversations are encrypted on their way and where they are kept, but not end to end.',
    ],
  },
  {
    id: '2026-10-07-roles-and-pairings-kept-safe',
    date: '2026-10-07',
    title: 'Who can do what, kept by the church\'s own rules',
    items: [
      'Only the church’s senior leadership can make somebody a Director. A Director looks after Guides and Explorers.',
      'Directors can give an Explorer a different Guide with Change Guide. The Explorer keeps their place on the journey, the new Guide starts a fresh conversation, and nobody else ever reads what the two wrote to each other.',
    ],
  },
  {
    id: '2026-10-07-home-is-a-billboard',
    date: '2026-10-07',
    title: 'Home is a billboard',
    items: [
      'A post can carry photos and one short video of about a minute. Photos are made smaller and lose where they were taken before they are kept. For anything longer, a YouTube or Facebook link plays inside the post.',
      'Share on an open post or notice sends its title and a link. Only people in your church can open the link.',
      'Home opens on the church\'s announcements and its newest blog posts, as cards you swipe sideways. A post with a picture shows the picture.',
      'Tap a card to read the whole thing, with its photos and any YouTube or Facebook video in it.',
      'The church\'s banner is shorter on a phone, so the cards are on the first screen.',
      'Whoever pinned a notice, or anybody in leadership, can take it down from the notice itself. Put back up is in the Announcements folder.',
    ],
  },
  {
    id: '2026-10-07-whose-words-and-a-simpler-study-room',
    date: '2026-10-07',
    title: 'Clearer conversations, a simpler Study Room',
    items: [
      'In a conversation your messages are blue and the other person\'s are white, so you can always tell who said what. The dark looks have a dark version of the same two.',
      'The box you write a message in now lines up with the paperclip and the send button.',
      'The Study Room starts Simple: your pages, New page and search, and on a page the writing and a few basics. Tap Advanced for folders, tags, Starred, the Journal and the whiteboard. Nothing you have written is hidden by switching.',
      'In Focus and Dark Aero the writing on a Study Room page was almost black on black. It is light now.',
      'An appointment that was called off no longer shows a Join button or counts as coming up, and Clear from my list takes it off your list once you have seen it.',
    ],
  },
  {
    id: '2026-10-06-easier-to-read',
    date: '2026-10-06',
    title: 'Easier to read, in every look',
    items: [
      'Small grey writing (dates, hints, "Report") is a shade darker, so it reads easily.',
      'A profile\'s banner is a deeper green or blue, so the name and the line under it stand out.',
      'Labels on coloured shapes, such as journey stages and the bars in The numbers, now pick dark or white writing, whichever reads.',
      'In Focus and Dark Aero, the featured resources, the bell\'s count, the Music player\'s buttons and a prayer request from your Guide could be almost invisible. They read clearly now.',
    ],
  },
  {
    id: '2026-10-06-look-from-the-first-moment',
    date: '2026-10-06',
    title: 'Your look, from the first moment',
    items: [
      'On a slow connection the page could show Classic for a moment before the look you chose. Now your look is there from the very first moment.',
    ],
  },
  {
    id: '2026-10-06-my-files-on-a-phone',
    date: '2026-10-06',
    title: 'My Files, simpler on a phone and a pad',
    items: [
      'My Files opens with a short title instead of a big banner, so the first resource is on the first screen.',
      'The filters are one row of chips with a count on each, and the list says which one you chose.',
      'On this device puts Upload files and Add a link at the top, with your files right below.',
      'Deleting one of your files now asks a second time, since nothing can bring it back.',
    ],
  },
  {
    id: '2026-10-06-music-pdfs',
    date: '2026-10-06',
    title: 'Music PDFs, read on your phone',
    items: [
      'Pieces now opens a PDF that a notation program made, and reads it note by note: every part\'s notes and rhythm, the key, time and tempo, the words, and the loud and soft.',
      'It then plays, explains itself and can be conducted like any score. Under its title it says it was read from the print, so check it against the page before the choir learns from it.',
      'A scanned PDF is only a picture, and Pieces says so. PDFs from some older programs are not read yet.',
      'The reader is downloaded only the first time you open a PDF, and the PDF stays on your phone.',
    ],
  },
  {
    id: '2026-10-06-music-in-every-look',
    date: '2026-10-06',
    title: 'A quicker tuner, and the Music room in every look',
    items: [
      'The tuner moves to a new note in about a tenth of a second, keeps its needle steady while you sing, and holds the last note for a moment when you stop.',
      'Its scale now shows the in-tune zone as a green band, with a bold line for the exact note, easy to see in the dark looks too.',
      'In dark looks, the conductor\'s hand, every part on a score and the play line can all be seen now.',
      'Drop-down lists, sheets and the chat no longer let the page show through them in the Frutiger Aero looks, so their words never mix with the words behind.',
      'A score in Pieces now explains itself: its tempo, time and key, where it is loud and soft, how high and low each part goes and its hardest leap, its words, and a sentence on its character, read from the score\'s own markings.',
      'Conduct this piece opens the Conductor already set to the score\'s time and tempo.',
    ],
  },
  {
    id: '2026-10-05-music-advanced-and-play',
    date: '2026-10-05',
    title: 'Advanced settings in the Music room, and a new Play folder',
    items: [
      'Every Music folder opens as simple as before. Tick Advanced settings at the end of one for more, and untick it to put it back.',
      'Tuner: watch your voice as a line over the last ten seconds, sing against a held drone note, and see notes as a clarinet, trumpet, saxophone or horn reads them.',
      'Conductor: clicks between the beats, loud or silent beats, a one-bar count-in, a speed trainer that gets a little faster as you go, and tempos saved by name.',
      'Pieces: move a score up or down to suit your voices, loop a hard passage, silence your own part to sing it, and choose the sound.',
      'Play is a new folder: a piano keyboard to play with your fingers, the chords of any key a tap each, and a beat maker with a bass drum, snare and hi-hat.',
      'As before, it all happens on your phone, and what you save stays there.',
    ],
  },
  {
    id: '2026-10-04-concert-pitch-you-can-hear',
    date: '2026-10-04',
    title: 'Concert pitch you can hear',
    items: [
      'In the Music room\'s Tuner, every change of concert pitch now plays the new A, and says in plain words what it does to every note.',
      'The common pitches are one tap away: 415 for baroque music, 432, 440 the standard, and 442 for many orchestras.',
      'Compare with 440 plays the standard A, then yours, so you can hear the difference.',
      'Listen for the A: ask the organist or pianist to hold an A, and the app measures it and offers it as your concert pitch. Nothing is recorded.',
      'The tuner shows the pitch it measures against, and the starting note shows the frequency it will play.',
    ],
  },
  {
    id: '2026-10-04-music-room',
    date: '2026-10-04',
    title: 'A Music room, for the choir and everyone who loves music',
    items: [
      'Music is a new room for everybody, in your Menu and down the left on a computer.',
      'Listen: the media player, playlists and calming sounds are here now. Your music stays in My Files too, and each file there still has its own Play button.',
      'Tuner: sing or play a note and see which note it is and whether it is flat or sharp. There is a starting note for the choir, like a pitch pipe, and you can change concert pitch from A 440 for an older organ.',
      'Conductor: a steady beat with a picture of the conductor\'s hand for 2, 3, 4 and 6 beats. Tap the beat to set the tempo, or turn the clicks off and follow the hand in silence.',
      'Pieces: photograph a page of music and get it back straight and clean, black on white. Or open a MusicXML score file to hear every part, make yours louder, slow it down and start from anywhere.',
      'Everything in the Music room happens on your phone. The tuner uses the microphone only while it is listening, records nothing and sends nothing.',
    ],
  },
  {
    id: '2026-10-04-frutiger-aero',
    date: '2026-10-04',
    title: 'Five new Frutiger Aero looks',
    items: [
      'Settings, General, Look has a new row, Frutiger Aero. Tap it to see five looks side by side, each with a picture and a line about it.',
      'Frutiger Eco, Dark Aero, Technozen, DORFic and Four Colors: glass, light and a gentle shine, from fresh and green to deep blue.',
      'Your rooms and everything in them stay the same. Classic is still one tap away.',
    ],
  },
  {
    id: '2026-10-04-computer-sidebar',
    date: '2026-10-04',
    title: 'A tidier column on computers',
    items: [
      'In the Beacon, Study and Focus looks, the column down the left of a computer now starts with your rooms. Menu, People and My Files stay along the bottom of phones and tablets; on a computer, every room, My Files included, is already in the column.',
    ],
  },
  {
    id: '2026-10-04-smoother',
    date: '2026-10-04',
    title: 'Smoother on your phone',
    items: [
      'Moving between pages, and opening a conversation, now has less work to do in the moment the screen slides in, so it stutters less.',
      'Scrolling is lighter in the Beacon, Study and Focus looks.',
    ],
  },
  {
    id: '2026-10-04-write-from-home',
    date: '2026-10-04',
    title: 'Write a post straight from Home',
    items: [
      'Home now opens with "Write a post" near the top. One tap, and you are typing the title.',
      'The writing box is simpler: a title, your post, Publish. It tells you when your post has gone out.',
      'Advanced settings are still there, under Publish, for choosing who sees a post or saving a draft. You never have to open them.',
    ],
  },
  {
    id: '2026-10-04-desk-colours-every-look',
    date: '2026-10-04',
    title: 'Your desk colours work in every look',
    items: [
      'The colours on your desk now change Beacon, Study and Focus too, not only Classic. The first one is the look\'s own colours, so you can always go back.',
      'Each look keeps its own light or dark. In Focus, Warm Office becomes a warm evening brown, and everything stays as easy to read as before.',
      'Each look remembers its own colour on this device.',
      'A few buttons in Settings were hard to read in Focus. They now follow every look.',
      'On a Mac, the invitation to install no longer covers the Talk button, and it steps aside while a conversation is open.',
    ],
  },
  {
    id: '2026-10-04-safer-sign-in',
    date: '2026-10-04',
    title: 'Safer signing in and out',
    items: [
      'Sign out now ends that sign-in for good, not only on the screen in front of you. Your other devices stay signed in.',
      'A new invitation\'s password is three short words and a number, joined by dashes, such as harbor-acorn-river-48. It works for three days, so choose your own when you first sign in.',
      'If too many sign-ins arrive at once, the app now asks you to wait a few minutes instead of saying your password is wrong.',
    ],
  },
  {
    id: '2026-10-04-fresh-looks',
    date: '2026-10-04',
    title: 'Three new looks, the same familiar rooms',
    items: [
      'Choose bright Beacon, warm Study or dark Focus in Settings, General, Look. Each fits your phone, tablet and computer.',
      'Your choice stays on this device. Return to Classic whenever you like; its familiar look stays the same.',
      'First-time sign-in is no longer interrupted by an automatic refresh.',
    ],
  },
  {
    id: '2026-10-03-write-in-home',
    date: '2026-10-03',
    title: 'Write your blog and announcements from Home',
    items: [
      'Home has a Blog folder: the writing box is open as soon as you arrive. A title, your post, Publish.',
      'Guides and leaders also have an Announcements folder in Home, to pin a notice for everybody.',
      'Need more? Tick Advanced settings to choose who sees a post, save a draft, or add when an announcement happens.',
      'There is no Publish room any more. Old links to it open Home\'s Blog folder.',
      'Offline, the app now simply says Offline.',
    ],
  },
  {
    id: '2026-10-03-text-size-apply',
    date: '2026-10-03',
    title: 'Try a text size before you apply it',
    items: [
      'Settings, General, Text size: choosing a size now shows it in the preview first, at exactly that size.',
      'Press Apply when it reads well, and every screen follows. Leave without pressing it and nothing changes.',
    ],
  },
  {
    id: '2026-10-03-classic-on-a-computer',
    date: '2026-10-03',
    title: 'Classic is the computer design now',
    items: [
      'On a computer, Classic has your rooms down the left side and a light bar across the top. There is no separate Desktop choice any more: it is Classic.',
      'Nothing has changed on a phone or tablet.',
      'At the very end of a page, the desk on the right no longer slides under the top of the screen.',
    ],
  },
  {
    id: '2026-10-03-desktop-top-bar',
    date: '2026-10-03',
    title: 'A computer\'s top bar on a computer',
    items: [
      'On a computer, the top of the screen is now a light bar with your bell, your name and Sign out on the right. The Back arrow and the second logo are gone: the logo is in the sidebar, and your browser has Back.',
      'The desk on the right no longer slides under the top of the screen as you scroll, in Classic or Desktop.',
      'The look you chose is on the page from the very first moment it opens.',
    ],
  },
  {
    id: '2026-10-03-desktop-default',
    date: '2026-10-03',
    title: 'Computers open in the Desktop look',
    items: [
      'On a computer, your rooms are now down the left side and the bar along the bottom is gone. Phones and tablets have not changed.',
      'Prefer the look you had before? Settings, General, Look, then Classic. Your choice stays.',
    ],
  },
  {
    id: '2026-10-03-classic-look',
    date: '2026-10-03',
    title: 'Classic, and a Desktop look for computers',
    items: [
      'Settings, General, has a new Look card. The look you know is called Classic, and it stays chosen until you choose otherwise.',
      'On a computer, choose Desktop: your rooms go down the left side and the bar along the bottom goes away. On a phone or tablet it looks just like Classic.',
      'Classic itself has not changed, and any looks added later will appear beside it.',
    ],
  },
  {
    id: '2026-10-02-progress-report',
    date: '2026-10-02',
    title: 'A progress report, folders, calendars, and your plans on every device',
    items: [
      'Guides and church leaders have a progress report in the Office, under Reports: for a month or a quarter, how each Explorer is moving along the journey, the Bible studies and lessons, and who needs you this week. Add your own notes, then download it as a Word file.',
      'Evangelistic meetings now start from the night as many churches run it: children\'s time from 5:30 PM, health time, Bible study, then snacks. Each night has an end time too.',
      'Keep Sabbath programs and meetings in folders, and put them on your phone\'s calendar with Add to calendar, or one night at a time in Google Calendar.',
      'Your programs and meetings are still saved on your device first, and now also follow you to any phone or computer where you sign in. Only you can see that copy.',
    ],
  },
  {
    id: '2026-10-02-evangelistic-meetings',
    date: '2026-10-02',
    title: 'Plan evangelistic meetings your own way',
    items: [
      'Guides and Directors have a new Evangelistic meetings folder in the Office. Start with a plan (a night for each day, each with the usual program) or start blank.',
      'Shape it freely: add blocks to the whole series or to any night, name a list\'s columns yourself, copy a night to make the next, and choose its colour and heading style.',
      'Mark anything Team only to keep it off the picture and posts. Download a Word file or a picture, or post a night for the people you walk with or the whole church. Explorers find it on This Sabbath.',
    ],
  },
  {
    id: '2026-10-02-this-sabbath',
    date: '2026-10-02',
    title: 'Share the Sabbath program, and find it on This Sabbath',
    items: [
      'Guides and Directors can now post a Sabbath program in the app, to the people they walk with or to the whole church. Explorers find it on This Sabbath, in the Menu, and it is still there with no signal once they have opened it.',
      'Download picture makes a picture of the program for a group chat or a phone\'s gallery. A free Canva account can design a bulletin from it: in Canva choose Upload and add the picture or the Word file.',
      'Advanced settings adds minutes and start times, a note for the platform that stays off the congregation\'s copy, details of your own such as who is on duty, your own templates, and a reminder for each person taking part.',
    ],
  },
  {
    id: '2026-10-02-sabbath-program',
    date: '2026-10-02',
    title: 'Make the Sabbath program in the Office',
    items: [
      'Guides and Directors have a new Sabbath program folder in the Office. A new program starts with Sabbath School, the Divine Service, the afternoon program and sunset vespers, ready for names.',
      'Download it as a Word file, which also opens in Google Docs, or copy it as text for a group chat. Reuse next week starts the next one from this one, names and all.',
      'Your programs are kept on your own phone or computer, not sent anywhere. Download the ones you want to keep or share.',
    ],
  },
  {
    id: '2026-10-01-a-better-chat',
    date: '2026-10-01',
    title: 'A friendlier chat: reactions, replies and voice messages',
    items: [
      'Tap any message to react with 🙏 or a heart, to reply to that one message, to copy it, or to change or delete your own. You can also hold it, or swipe it to the right to reply.',
      'With nothing typed, the round button records a voice message: tap to start, then send it or delete it. Up to two minutes. The app only uses your microphone while you are recording.',
      'Photos open full screen inside the app, the time sits inside each message, and a button takes you back to the newest message when you have scrolled up.',
      'The tutorial shows you how, and moves along when you have done it.',
    ],
  },
  {
    id: '2026-10-01-smoother-motion',
    date: '2026-10-01',
    title: 'Smoother, calmer movement',
    items: [
      'Menus, the bell and the account switchers now open out of the button you pressed and fold back into it when you close them, instead of popping in and vanishing.',
      'Choosing another part of a room fades it in where the last one was, and a person\'s profile eases open under Profile.',
      'If your phone, tablet or computer is set to reduce motion, the app now honours it everywhere, including the tutorial\'s arrow, which used to keep bouncing.',
    ],
  },
  {
    id: '2026-10-01-talk-appointments-desk',
    date: '2026-10-01',
    title: 'Talk in the bubble, appointments first, and less scrolling',
    items: [
      'Your conversations are in the Talk bubble in the corner of every screen. Message on a person\'s page opens it straight at them, and Report is at the top of it.',
      'A Guide\'s page for an Explorer opens on Appointments, and an Explorer\'s own screen has their appointments near the top, so arranging a time takes no scrolling.',
      'Rooms with several parts now open them from one list at the top: tap it to see them all. It says which one you are in and how many there are.',
      'On a phone or an iPad your desk (your note, the pocket and the player) waits behind a small tab on the right edge. Tap it, or swipe in from that edge, to open it.',
      'Guides and Directors can see an Explorer\'s profile and picture: Profile is next to Message, and faces are shown in the lists of people.',
    ],
  },
  {
    id: '2026-09-30-menu-people-my-files',
    date: '2026-09-30',
    title: 'Menu, People and My Files, along the bottom',
    items: [
      'On a phone, an iPad or a computer, three buttons along the bottom of the screen now take you everywhere: Menu, People and My Files.',
      'Menu lists every room you have in words, with your profile at the top and the way out at the bottom. The small pictures under the top bar, and the column down the left side of a computer screen, are gone.',
      'People opens your own people: your Explorers if you are a Guide, your Guide if you are walking with one.',
      'My Files opens the files you keep on this device.',
      'Inside a conversation the buttons step aside to give the messages room. The arrow at the top left takes you back.',
    ],
  },
  {
    id: '2026-08-16-live-invitations',
    date: '2026-08-16',
    title: 'Invitation e-mails and live church accounts',
    items: [
      'Directors can now invite a person by e-mail in the role their church chose.',
      'An invited person sets their own password, then waits for a Director to approve access.',
      'Directors can suspend an approved account without deleting it, then approve it again when access should return.',
      'Approved Guides and Explorers enter their own private workspace; only the paired two can read their conversation.',
      'Sign-in now stays on Hope Beacon’s own secure connection, so browser privacy shields do not mistake a valid password for a failed login.',
    ],
  },
  {
    id: '2026-08-12-auto-update-and-names',
    date: '2026-08-12',
    title: 'Simpler names, and updates that just happen',
    items: [
      'Beacon now installs new versions by itself. There is no button to press and nothing to dismiss.',
      'It waits until you are not in the middle of writing something, so a half-finished message is never lost to an update.',
      'Missionaries are now called Guides, and Admins are called Support. Anyone being walked with is shown by their name, with no label at all.',
    ],
  },
  {
    id: '2026-08-03-orbit-video',
    date: '2026-08-03',
    title: 'Video keeps its original quality',
    items: [
      'Videos saved to Beacon now play in a full-size player with seeking, volume and fullscreen controls.',
      'Beacon keeps the original file on this device and shows its actual resolution. 4K/60 playback depends on the file format, browser, device and display.',
      'Beacon checks that a video can play before saving it and explains when a different format is needed.',
    ],
  },
  {
    id: '2026-08-03-reliable-feedback',
    date: '2026-08-03',
    title: 'Clearer, safer feedback',
    items: [
      'Unfinished words stay on your device, so a closed form or failed connection does not erase them.',
      'Beacon shows a receipt only after your feedback is actually saved. If storage is unavailable, it says so and keeps your words ready to copy or retry.',
      'Your feedback record does not include your IP address, browser or device details, cookies, or church records.',
    ],
  },
  {
    id: '2026-07-30-home-orbit',
    date: '2026-07-30',
    title: 'Church home, a real music player, and updates you can see',
    items: [
      'New Home board. Announcements, milestones and new members all in one place, before your own dashboard.',
      'Upload your own music and video, search it, and delete what you no longer want. Everything stays on your device.',
      'This “What’s new” panel, so you can always see what changed.',
      'The app now checks for updates on its own, without needing to be reinstalled.',
    ],
  },
  {
    id: '2026-07-30-tutorial',
    date: '2026-07-30',
    title: 'The tutorial works properly now',
    items: [
      'It guides you to the right screen instead of saying “not on this screen”.',
      'You can replay it any time from Settings, and it never changes your demo data.',
      'Fixed steps that pointed at buttons which were not on screen yet.',
    ],
  },
  {
    id: '2026-07-29-offline',
    date: '2026-07-29',
    title: 'Works offline, and tells you when you are',
    items: [
      'Every screen now works with no signal, not only the ones you had already opened.',
      'A clear Offline and Back online indicator, plus a Connection row in Settings.',
      'Your saved library files and notes are always available offline.',
    ],
  },
  {
    id: '2026-07-29-library',
    date: '2026-07-29',
    title: 'A real starter library',
    items: [
      'The Bible, Ellen G. White’s writings, the church’s statements of belief and this quarter’s Sabbath School. All free, all from the official publishers.',
      'Play saved audio and video straight from your library.',
      'YouTube and Facebook links open in place, only when you tap them.',
    ],
  },
];

export const LATEST_NOTE_ID = RELEASE_NOTES[0]?.id ?? '';

const SEEN_KEY = 'beacon-seen-notes';

export function seenNoteIds(): string[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function markNotesSeen() {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(RELEASE_NOTES.map((n) => n.id)));
  } catch {
    // Not being able to remember is a small loss; never let it throw.
  }
}

// How many notes this person has not read yet. A first-time user has "seen"
// nothing, but showing them a badge for four historical releases is noise, so a
// device with no record at all is treated as caught up.
export function unseenCount(): number {
  const seen = seenNoteIds();
  if (seen.length === 0) return 0;
  return RELEASE_NOTES.filter((n) => !seen.includes(n.id)).length;
}
