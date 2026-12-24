// Ten minutes at home: something to sing, one reading, something to talk about,
// and a prayer, with nothing to prepare (docs/TEN-MINUTES-AT-HOME.md).
//
// THE SAME READING FOR EVERY HOME ON THE SAME DAY. It comes from the calendar,
// so nothing has to be remembered about anybody, and two homes can talk about it.
//
// NOTHING IS KEPT AND NOTHING IS COUNTED. No tick, no days in a row, no list of
// who opened it, on the device or anywhere else. A copy must not add one.
//
// Four weeks, Sunday to Sabbath. Friday's reading welcomes the Sabbath.
// The words are the King James Version (lib/home-worship-text.json).

import text from '@/lib/home-worship-text.json';
import type { Reading } from '@/lib/study/guided';

export interface HomeReading {
  id: string;
  title: string;
  book: string;
  chapter: number;
  from: number;
  to: number;
  /** For everybody: about the words, with no wrong answer. */
  ask: string;
  /** For the youngest one there. */
  small: string;
  /** For a home that has no words of its own yet. */
  pray: string;
}

const r = (id: string, title: string, book: string, chapter: number, from: number, to: number, ask: string, small: string, pray: string): HomeReading =>
  ({ id, title, book, chapter, from, to, ask, small, pray });

export const HOME_READINGS: HomeReading[] = [
  // ---- The first week ----
  r('the-shepherd', 'The shepherd', 'Psalm', 23, 1, 6,
    'Which line of this psalm do you need most this week?',
    'What does the shepherd do for his sheep?',
    'Lord, you are our shepherd. Thank you for today. Walk with each of us tomorrow, and stay close when we are afraid. In Jesus’ name, amen.'),
  r('made-by-him', 'Made by him', 'Genesis', 1, 26, 31,
    'What does it change in how you treat somebody, to know that God made them in his image?',
    'What did God make that you like best?',
    'Father, you made us, and you said it was very good. Help us to see one another the way you do. In Jesus’ name, amen.'),
  r('a-place-for-you', 'A place for you', 'John', 14, 1, 6,
    'Jesus says, “Let not your heart be troubled.” What is troubling yours?',
    'What is Jesus getting ready for us?',
    'Lord Jesus, you promised to come again. Take what troubles us tonight, and keep us near you until that day. Amen.'),
  r('a-still-small-voice', 'A still small voice', '1 Kings', 19, 9, 13,
    'What makes it hard to hear God, and what helps you to be still?',
    'What came after the wind, the earthquake and the fire?',
    'Lord, you spoke to Elijah in a still small voice. Make our home quiet enough to hear you, and make us ready to answer. In Jesus’ name, amen.'),
  r('the-neighbour', 'The neighbour', 'Luke', 10, 30, 37,
    'Who is somebody you nearly walked past this week?',
    'What did the kind man do to help?',
    'Father, thank you for the people who stopped for us. Show us who needs us tomorrow, and help us to stop. In Jesus’ name, amen.'),
  r('the-first-sabbath', 'The first Sabbath', 'Genesis', 2, 1, 3,
    'What work can you put down now, and leave with God until the Sabbath is over?',
    'What did God do on the seventh day?',
    'Father, the week is finished and your day is here. Thank you for rest. Fill our home with your peace this Sabbath. In Jesus’ name, amen.'),
  r('a-song-for-the-sabbath', 'A song for the Sabbath', 'Psalm', 92, 1, 5,
    'What has God done this week that made you glad?',
    'Name one thing God made that is great, and one that is small.',
    'Lord, it is a good thing to give thanks to you. Thank you for this Sabbath, for your works, and for one another. In Jesus’ name, amen.'),

  // ---- The second week ----
  r('the-storm', 'The storm', 'Mark', 4, 35, 41,
    'When did it feel as if Jesus was asleep, and what happened then?',
    'What did Jesus say to the wind and the sea?',
    'Lord Jesus, even the wind and the sea obey you. Speak peace to us, and to everybody in a storm tonight. Amen.'),
  r('the-lilies', 'The lilies', 'Matthew', 6, 25, 34,
    'What are you worried about, and what does Jesus tell you to look at instead?',
    'Who feeds the birds?',
    'Father, you know what we need before we ask. We give you tomorrow. Help us to seek your kingdom first. In Jesus’ name, amen.'),
  r('zacchaeus', 'Zacchaeus', 'Luke', 19, 1, 10,
    'What changed in Zacchaeus, and what did Jesus do before he changed?',
    'Why did Zacchaeus climb the tree?',
    'Lord Jesus, you came to look for the lost. Come to our house today, and put right what is wrong in it. Amen.'),
  r('let-them-come', 'Let them come', 'Mark', 10, 13, 16,
    'What does a child know about trusting that the rest of us forget?',
    'What did Jesus do with the children?',
    'Lord Jesus, thank you for wanting the little ones near you. Bless every child we know, and give us hearts like theirs. Amen.'),
  r('do-not-worry', 'The peace of God', 'Philippians', 4, 4, 8,
    'What can each of us thank God for, before we ask him for anything?',
    'What is something good and lovely to think about tonight?',
    'Father, thank you for all you have given. We bring you what we need. Let your peace keep our hearts and minds. In Jesus’ name, amen.'),
  r('remember-the-day', 'Remember the day', 'Exodus', 20, 8, 11,
    'Who is included in this rest? What does that say about God?',
    'How many days did God work, and what did he do on the next one?',
    'Creator of heaven and earth, we remember your day. Let everybody in this home rest in it, and make it holy to us. In Jesus’ name, amen.'),
  r('as-his-custom-was', 'As his custom was', 'Luke', 4, 16, 21,
    'Who did Jesus say he was sent to? Do you see yourself there?',
    'Where did Jesus go on the Sabbath day?',
    'Lord Jesus, thank you for good news for people like us. Send us to somebody who needs to hear it. Amen.'),

  // ---- The third week ----
  r('the-father-ran', 'The father ran', 'Luke', 15, 11, 24,
    'What did the son expect to hear when he came home, and what happened?',
    'What did the father do when he saw his son?',
    'Father, you run to meet us. Thank you. Bring home the ones we miss, and make this a home that welcomes them. In Jesus’ name, amen.'),
  r('the-lions', 'Daniel and the lions', 'Daniel', 6, 16, 23,
    'What had the king noticed about Daniel? What would somebody notice about you?',
    'Who shut the lions’ mouths?',
    'Living God, thank you for being with Daniel all night. Help us to serve you every day, when it is easy and when it is not. In Jesus’ name, amen.'),
  r('he-washed-their-feet', 'He washed their feet', 'John', 13, 3, 15,
    'What is a job in this home that nobody likes? Who could be surprised by it tomorrow?',
    'What did Jesus wash?',
    'Lord Jesus, you knelt down and served. Teach us to do the same for one another, beginning in this house. Amen.'),
  r('the-rock', 'The house on the rock', 'Matthew', 7, 24, 27,
    'What have you heard Jesus say that you have not done yet?',
    'Which house fell down, and why?',
    'Lord Jesus, we have heard your words. Help us to do them, so that our home stands when the storm comes. Amen.'),
  r('he-is-risen', 'He is risen', 'Matthew', 28, 1, 8,
    'The women left with fear and great joy. Which of the two is nearer to you, and why?',
    'What did the angel say about Jesus?',
    'Father, thank you that the tomb is empty and Jesus is alive. Give us that joy, and somebody to tell. In his name, amen.'),
  r('a-delight', 'Call it a delight', 'Isaiah', 58, 13, 14,
    'What would make this Sabbath a delight for somebody else in this home?',
    'What do you like best about the Sabbath?',
    'Lord, thank you for a day that is different. Turn our feet and our words toward you, and let us find our delight in you. In Jesus’ name, amen.'),
  r('made-for-man', 'Made for us', 'Mark', 2, 23, 28,
    'Jesus says the Sabbath was made for us. What has it given you today?',
    'Who is Lord of the Sabbath?',
    'Lord of the Sabbath, thank you for making this day for us. Teach us to keep it the way you did. Amen.'),

  // ---- The fourth week ----
  r('one-came-back', 'One came back', 'Luke', 17, 11, 19,
    'Who helped you once and was never thanked? How could you tell them?',
    'How many were made well, and how many came back to say thank you?',
    'Lord Jesus, we come back to say thank you. Thank you for what we asked for, and for what we never thought to ask. Amen.'),
  r('ruth-stays', 'Ruth stays', 'Ruth', 1, 14, 18,
    'Who has stayed with you when it was hard?',
    'What did Ruth promise Naomi?',
    'Father, thank you for the people who stay. Make us people who stay too, and be the God of this family. In Jesus’ name, amen.'),
  r('the-blessed', 'The blessed', 'Matthew', 5, 3, 12,
    'Which of these surprises you most?',
    'Which one would you like to be: a peacemaker, or somebody who is merciful?',
    'Lord Jesus, you call people blessed whom nobody notices. Make us merciful, and make us peacemakers here first. Amen.'),
  r('five-loaves', 'Five loaves', 'John', 6, 5, 13,
    'What small thing do you have that you could put in Jesus’ hands?',
    'Whose lunch was it, and how many baskets were left over?',
    'Lord Jesus, what we have is small, and we give it to you. Thank you for our food, and show us who to share it with. Amen.'),
  r('kind-words', 'Kind words', 'Ephesians', 4, 29, 32,
    'What did somebody say to you once that still helps you?',
    'Say something kind to the person beside you.',
    'Father, you have forgiven us because of Christ. Help us to forgive one another before we sleep, and to speak kindly tomorrow. In Jesus’ name, amen.'),
  r('they-rested', 'They rested', 'Luke', 23, 50, 56,
    'It was the saddest day of their lives, and they rested on the Sabbath. What can you leave unfinished until it is over?',
    'What did the women get ready before the Sabbath?',
    'Lord Jesus, you rested in the tomb on the Sabbath, and you rose. We bring you what is unfinished and what is sad. Give us your rest. Amen.'),
  r('all-things-new', 'All things new', 'Revelation', 21, 1, 5,
    'What are you most looking forward to when God makes all things new?',
    'What will God wipe away?',
    'Lord God, thank you that one day there will be no more tears. Comfort those who are crying tonight. Come, Lord Jesus. Amen.'),
];

export const placeOf = (h: HomeReading) => `${h.book} ${h.chapter}:${h.from}-${h.to}`;

const WORDS = text as Record<string, { v: string[]; at: number[] }>;
export const versesOf = (h: HomeReading): string[] => WORDS[h.id].v;
/** What the reader needs (lib/study/use-reading.ts). */
export const readingOfHome = (h: HomeReading): Reading => ({ id: h.id, from: h.from, at: WORDS[h.id].at });

/** Days since 1 January 1970, by the clock on this device. */
const dayNumber = (now: Date) => Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000);

/** Which of the 28 is today's. Day 3 was a Sunday, so a Friday is always a Friday's reading. */
export const indexFor = (now: Date) => (((dayNumber(now) - 3) % 28) + 28) % 28;

export type Kind = 'day' | 'friday' | 'sabbath';
export const kindOf = (index: number): Kind => (index % 7 === 5 ? 'friday' : index % 7 === 6 ? 'sabbath' : 'day');

/** Numbers 6:24-26, for the end. */
export const BLESSING = [
  'The LORD bless thee, and keep thee:',
  'The LORD make his face shine upon thee, and be gracious unto thee:',
  'The LORD lift up his countenance upon thee, and give thee peace.',
];

/** Sung at Christmas, and left for December. */
const DECEMBER = ['hymn-away-in-a-manger', 'hymn-silent-night', 'hymn-joy-to-the-world'];

/** The hymn that goes with a reading: a different one each day, and Christmas in its month. */
export function hymnFor<H extends { id: string }>(hymns: readonly H[], index: number, now: Date): H {
  const christmas = now.getMonth() === 11 && now.getDate() <= 26;
  const all = christmas && index % 2 === 0 ? hymns.filter((h) => DECEMBER.includes(h.id)) : hymns.filter((h) => !DECEMBER.includes(h.id));
  return all[index % all.length];
}

/** "Je- sus loves * me" as a person writes it: "Jesus loves me". */
export const sungWords = (words: string) => words.replace(/\*/g, ' ').replace(/- +/g, '').replace(/\s+/g, ' ').trim();
