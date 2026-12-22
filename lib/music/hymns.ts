// Twelve hymns to work towards, in the Music room's own short notation
// (lib/music/tunes.ts), four voices each where the setting has four.
//
// From the Open Hymnal Project (openhymnal.org), which marks each of these
// scores, words, tune and setting, as public domain; the newest setting (Be
// Thou My Vision, Mark Hamilton Dewey, 2007) was released to the public
// domain by its arranger. Converted on 22 December 2026 from the project's ABC
// edition: first verse only, notes unchanged.
// tests/practice.mjs checks every voice of every one adds up, bar by bar.

import type { Tune } from '@/lib/music/tunes';

export const HYMNS: Tune[] = [
  {
    id: 'hymn-jesus-loves-me', title: 'Jesus Loves Me', by: 'Anna B. Warner, William B. Bradbury',
    beats: [4, 4], fifths: -3, tempo: 120,
    names: ['Right hand', 'Left hand'],
    right: [
      'G4+Bb4:1 Eb4+G4:1 Eb4+G4:1 D4+F4:1 | Eb4+G4:1 G4+Bb4:1 G4+Bb4:2 | Ab4+C5:1 Ab4+C5:1 C5+Eb5:1 Ab4+C5:1 | Ab4+C5:1 G4+Bb4:1 G4+Bb4:2 | G4+Bb4:1 Eb4+G4:1 Eb4+G4:1 D4+F4:1 | Eb4+G4:1 G4+Bb4:1 G4+Bb4:2 | Ab4+C5:1 Ab4+C5:1 G4+Bb4:1 Eb4:1 | Eb4+G4:1 D4+F4:1 Eb4:2 | G4+Bb4:2 Eb4+G4:1 G4+Bb4:1 | Ab4+C5:1 C5+Eb5:3 | G4+Bb4:2 Eb4+G4:1 Eb4:1 | Eb4+G4:1 D4+F4:3 | Eb4+Bb4:2 Eb4+G4:1 G4+Bb4:1 | Ab4+C5:1 C5+Eb5:2 Ab4+C5:1 | G4+Bb4:1 Eb4:1 Eb4+G4:1.5 D4+F4:0.5 | Eb4:4',
    ],
    left: [
      'Eb3+Bb3:1 Eb3+Bb3:1 Eb3+Bb3:1 Bb2+Bb3:1 | Eb3+Bb3:1 Eb3+Bb3:1 Eb3+Bb3:2 | Ab2+Ab3:1 Ab2+Ab3:1 Ab2+Ab3:1 C3+Ab3:1 | Eb3+Ab3:1 Eb3+Bb3:1 Eb3+Bb3:2 | Eb3+Bb3:1 Eb3+Bb3:1 Eb3+Bb3:1 Bb2+Bb3:1 | Eb3+Bb3:1 Eb3+Bb3:1 Eb3+Bb3:2 | Ab2+Ab3:1 C3+Ab3:1 Eb3+G3:1 Eb3+G3:1 | Bb3:1 Bb2+Ab3:1 Eb3+G3:2 | Eb3+G3:2 Eb3+Bb3:1 Eb3+Eb4:1 | Ab2+Eb4:1 Ab2+Eb4:3 | Eb3+Eb4:2 Eb3+Bb3:1 G3+Bb3:1 | Bb2+Bb3:1 Bb2+Bb3:3 | G3+Bb3:2 Eb3+Bb3:1 Eb3+Eb4:1 | Ab2+Eb4:1 Ab2+Eb4:2 C3+Eb4:1 | Eb3+Eb4:1 G3+Bb3:1 Bb3:1.5 Bb2+Ab3:0.5 | Eb3+G3:4',
    ],
    words: 'Je- sus loves me! This I know, For the Bi- ble tells me so. Lit- tle ones to Him be- long; They are weak, but He is strong. Yes, Je- sus loves me! Yes, Je- sus loves me! Yes, Je- sus loves me! The Bi- ble tells me so.',
  },
  {
    id: 'hymn-amazing-grace', title: 'Amazing Grace', by: 'John Newton; New Britain',
    beats: [3, 4], fifths: 1, tempo: 100,
    names: ['Soprano', 'Alto', 'Tenor', 'Bass'],
    right: [
      'D4:1 | G4:2 B4:0.5 G4:0.5 | B4:2 A4:1 | G4:2 E4:1 | D4:2 D4:1 | G4:2 B4:0.5 G4:0.5 | B4:2 A4:1 | D5:3~ | D5:2 B4:1 | D5:1.5 B4:0.5 D5:0.5 B4:0.5 | G4:2 D4:1 | E4:1.5 G4:0.5 G4:0.5 E4:0.5 | D4:2 D4:1 | G4:2 B4:0.5 G4:0.5 | B4:2 A4:1 | G4:3~ | G4:2',
      'B3:1 | B3:2 D4:1 | D4:2 C4:1 | B3:2 C4:1 | B3:2 B3:1 | B3:2 D4:1 | D4:2 D4:1 | D4:3~ | D4:2 D4:1 | D4:2 D4:1 | D4:2 D4:1 | C4:1.5 D4:0.5 C4:1 | B3:2 D4:1 | B3:2 D4:1 | G4:2 F#4:1 | D4:3~ | D4:2',
    ],
    left: [
      'G3:1 | D3:2 G3:1 | G3:2 F#3:1 | G3:2 G3:1 | G3:2 G3:1 | D3:2 G3:1 | G3:2 F#3:1 | G3:3~ | G3:2 G3:1 | B3:1.5 G3:0.5 B3:0.5 G3:0.5 | G3:2 G3:1 | G3:2 E3:0.5 G3:0.5 | G3:2 G3:1 | G3:2 G3:0.5 B3:0.5 | D4:2 C4:1 | B3:3~ | B3:2',
      'G2:1 | G2:2 G2:0.5 B2:0.5 | D3:2 D3:1 | E3:2 C3:1 | G2:2 G2:1 | G2:2 G2:0.5 B2:0.5 | D3:2 C3:1 | B2:3~ | B2:2 G2:1 | G3:2 G3:1 | B2:2 B2:1 | C3:1.5 B2:0.5 C3:1 | G2:2 B2:1 | E3:2 D3:1 | D3:2 D3:1 | G3:3~ | G3:2',
    ],
    words: 'A- maz- ing * grace! How sweet the sound That saved a * wretch like me! * I once * was * lost, but now * am * found; Was blind, but * now I see. *',
  },
  {
    id: 'hymn-away-in-a-manger', title: 'Away in a Manger', by: 'James R. Murray',
    beats: [3, 4], fifths: -1, tempo: 100,
    names: ['Right hand', 'Left hand'],
    right: [
      'A4+C5:1 | A4+C5:1.5 G4+Bb4:0.5 F4+A4:1 | F4+A4:1.5 E4+G4:0.5 C4+F4:1 | D4+F4:1 C4+E4:1 Bb3+D4:1 | A3+C4:2 A3+C4:1 | Bb3+C4:1.5 Bb3+D4:0.5 Bb3+C4:1 | Bb3+C4:1 Bb3+G4:1 Bb3+E4:1 | Bb3+D4:1 A3+C4:1 C4+F4:1 | F4+A4:2 A4+C5:1 | A4+C5:1.5 G4+Bb4:0.5 F4+A4:1 | F4+A4:1.5 E4+G4:0.5 C4+F4:1 | D4+F4:1 C4+E4:1 Bb3+D4:1 | A3+C4:2 A3+C4:1 | G4+Bb4:1.5 F4+A4:0.5 E4+G4:1 | F4+A4:1 C4+G4:1 C4+F4:1 | D4+G4:1 Bb3+D4:1 C4+E4:1 | C4+F4:2',
    ],
    left: [
      'F2+F3:1 | F2+F3:3 | F2+F3:3 | Bb1+Bb2:3 | F2+F3:2 F2+F3:1 | C3+E3:3 | C3+E3:2 C3:1 | F2+F3:3~ | F2+F3:2 F2+F3:1 | F2+F3:3 | F2+F3:3 | Bb1+Bb2:3 | F2+F3:2 F2+F3:1 | C2+C3:3 | F2+F3:3 | Bb1+Bb2:2 C2+C3:1 | F2+F3:2',
    ],
    words: 'A- way in a man- ger, no crib for a bed, The lit- tle Lord Je- sus laid down His sweet head. The stars in the sky * looked down where He lay, The lit- tle Lord Je- sus, a- sleep on the hay.',
  },
  {
    id: 'hymn-silent-night', title: 'Silent Night', by: 'Josef Mohr, Franz Xaver Gruber',
    beats: [3, 4], fifths: -2, tempo: 60,
    names: ['Soprano', 'Alto', 'Tenor', 'Bass'],
    right: [
      'F4:0.75 G4:0.25 F4:0.5 D4:1.5 | F4:0.75 G4:0.25 F4:0.5 D4:1.5 | C5:1 C5:0.5 A4:1.5 | Bb4:1 Bb4:0.5 F4:1.5 | G4:1 G4:0.5 Bb4:0.75 A4:0.25 G4:0.5 | F4:0.75 G4:0.25 F4:0.5 D4:1.5 | G4:1 G4:0.5 Bb4:0.75 A4:0.25 G4:0.5 | F4:0.75 G4:0.25 F4:0.5 D4:1.5 | C5:1 C5:0.5 Eb5:0.75 C5:0.25 A4:0.5 | Bb4:1.5 D5:1.5 | Bb4:0.5 F4:0.5 D4:0.5 F4:0.75 Eb4:0.25 C4:0.5 | Bb3:3',
      'D4:0.75 Eb4:0.25 D4:0.5 Bb3:1.5 | D4:0.75 Eb4:0.25 D4:0.5 Bb3:1.5 | Eb4:1 Eb4:0.5 Eb4:1.5 | D4:1 D4:0.5 D4:1.5 | Eb4:1 Eb4:0.5 G4:0.75 F4:0.25 Eb4:0.5 | D4:0.75 Eb4:0.25 D4:0.5 Bb3:1.5 | Eb4:1 Eb4:0.5 G4:0.75 F4:0.25 Eb4:0.5 | D4:0.75 Eb4:0.25 D4:0.5 Bb3:1.5 | F4:1 F4:0.5 F4:0.75 F4:0.25 F4:0.5 | F4:3 | Bb3:1 Bb3:0.5 A3:0.75 A3:0.25 A3:0.5 | Bb3:3',
    ],
    left: [
      'F3:1 F3:0.5 F3:1.5 | F3:1 F3:0.5 F3:1.5 | A3:1 A3:0.5 C4:1.5 | Bb3:1 Bb3:0.5 Bb3:1.5 | Bb3:1 Bb3:0.5 Bb3:1 Bb3:0.5 | Bb3:0.75 Bb3:0.25 Bb3:0.5 Bb3:1.5 | Bb3:1 Bb3:0.5 Bb3:0.75 Bb3:0.25 Bb3:0.5 | Bb3:0.75 Bb3:0.25 Bb3:0.5 Bb3:1.5 | A3:1 A3:0.5 A3:0.75 A3:0.25 Eb4:0.5 | D4:1.5 Bb3:1.5 | F3:1 F3:0.5 F3:0.75 F3:0.25 Eb3:0.5 | D3:3',
      'Bb2:1 Bb2:0.5 Bb2:1.5 | Bb2:1 Bb2:0.5 Bb2:1.5 | F3:1 F3:0.5 F3:1.5 | Bb2:1 Bb2:0.5 Bb2:1.5 | Eb3:1 Eb3:0.5 Eb3:1 Eb3:0.5 | Bb2:0.75 Bb2:0.25 Bb2:0.5 Bb2:1.5 | Eb3:1 Eb3:0.5 Eb3:0.75 Eb3:0.25 Eb3:0.5 | Bb2:0.75 Bb2:0.25 Bb2:0.5 Bb2:1.5 | F3:1 F3:0.5 F3:0.75 F3:0.25 F3:0.5 | Bb3:3 | D3:1 Bb2:0.5 F2:0.75 F2:0.25 F2:0.5 | Bb2:3',
    ],
    words: 'Si- * lent night, ho- * ly night, All is calm, all is bright Round yon vir- * gin mo- ther and Child. Ho- ly In- fant, so ten- der and mild, Sleep in hea- ven- ly peace, * Sleep * in hea- ven- ly peace.',
  },
  {
    id: 'hymn-what-a-friend-we-have-in-jesus', title: 'What a Friend We Have in Jesus', by: 'Joseph M. Scriven, Charles C. Converse',
    beats: [4, 4], fifths: -1, tempo: 100,
    names: ['Soprano', 'Alto', 'Tenor', 'Bass'],
    right: [
      'C5:1.5 C5:0.5 D5:0.5 C5:0.5 A4:0.5 F4:0.5 | F4:2 D4:2 | C4:1.5 F4:0.5 A4:0.5 F4:0.5 C5:0.5 A4:0.5 | G4:3 r:1 | C5:1.5 C5:0.5 D5:0.5 C5:0.5 A4:0.5 F4:0.5 | F4:2 D4:2 | C4:1.5 F4:0.5 A4:0.5 G4:0.5 F4:0.5 E4:0.5 | F4:3 r:1 | G4:1.5 F#4:0.5 G4:0.5 A4:0.5 Bb4:0.5 G4:0.5 | A4:2 C5:2 | D5:1.5 D5:0.5 C5:0.5 A4:0.5 Bb4:0.5 A4:0.5 | G4:3 r:1 | C5:1.5 C5:0.5 D5:0.5 C5:0.5 A4:0.5 F4:0.5 | F4:2 D4:2 | C4:1.5 F4:0.5 A4:0.5 G4:0.5 F4:0.5 E4:0.5 | F4:3 r:1',
      'F4:1.5 F4:0.5 F4:0.5 F4:0.5 F4:0.5 C4:0.5 | D4:2 Bb3:2 | C4:1.5 C4:0.5 C4:0.5 C4:0.5 F4:0.5 F4:0.5 | E4:3 r:1 | F4:1.5 F4:0.5 F4:0.5 F4:0.5 F4:0.5 C4:0.5 | D4:2 Bb3:2 | A3:1.5 C4:0.5 F4:0.5 C4:0.5 C4:0.5 C4:0.5 | C4:3 r:1 | E4:1.5 D#4:0.5 E4:0.5 F4:0.5 G4:0.5 E4:0.5 | F4:2 F4:2 | F4:1.5 F4:0.5 F4:0.5 F4:0.5 G4:0.5 F4:0.5 | E4:3 r:1 | F4:1.5 F4:0.5 F4:0.5 F4:0.5 F4:0.5 C4:0.5 | D4:2 Bb3:2 | A3:1.5 C4:0.5 F4:0.5 C4:0.5 C4:0.5 C4:0.5 | C4:3 r:1',
    ],
    left: [
      'A3:1.5 A3:0.5 Bb3:0.5 A3:0.5 C4:0.5 A3:0.5 | Bb3:2 F3:2 | A3:1.5 A3:0.5 A3:0.5 A3:0.5 A3:0.5 C4:0.5 | C4:3 r:1 | A3:1.5 A3:0.5 Bb3:0.5 A3:0.5 C4:0.5 A3:0.5 | Bb3:2 F3:2 | F3:1.5 A3:0.5 C4:0.5 Bb3:0.5 A3:0.5 G3:0.5 | A3:3 r:1 | C4:1.5 C4:0.5 C4:0.5 C4:0.5 C4:0.5 C4:0.5 | C4:2 A3:2 | Bb3:1.5 Bb3:0.5 C4:0.5 C4:0.5 C4:0.5 C4:0.5 | C4:3 r:1 | A3:1.5 A3:0.5 Bb3:0.5 A3:0.5 C4:0.5 A3:0.5 | Bb3:2 F3:2 | F3:1.5 A3:0.5 C4:0.5 Bb3:0.5 A3:0.5 G3:0.5 | A3:3 r:1',
      'F3:1.5 F3:0.5 F3:0.5 F3:0.5 F3:0.5 F3:0.5 | Bb2:2 Bb2:2 | F3:1.5 F3:0.5 F3:0.5 F3:0.5 F3:0.5 F3:0.5 | C3:3 r:1 | F3:1.5 F3:0.5 F3:0.5 F3:0.5 F3:0.5 F3:0.5 | Bb2:2 Bb2:2 | C3:1.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5 | F3:3 r:1 | C3:1.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5 | F3:2 F3:2 | Bb3:1.5 Bb3:0.5 A3:0.5 F3:0.5 E3:0.5 F3:0.5 | C4:3 r:1 | F3:1.5 F3:0.5 F3:0.5 F3:0.5 F3:0.5 F3:0.5 | Bb2:2 Bb2:2 | C3:1.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5 | F3:3 r:1',
    ],
    words: 'What a Friend we have in Je- sus, all our sins and griefs to bear! What a priv- i- lege to car- ry ev- ery- thing to God in prayer! O what peace we of- ten for- feit, O what need- less pain we bear, All be- cause we do not ca- rry ev- ery- thing to God in prayer.',
  },
  {
    id: 'hymn-joy-to-the-world', title: 'Joy to the World', by: 'Isaac Watts, Lowell Mason',
    beats: [2, 4], fifths: 2, tempo: 80,
    names: ['Soprano', 'Alto', 'Tenor', 'Bass'],
    right: [
      'D5:1 C#5:0.75 B4:0.25 | A4:1.5 G4:0.5 | F#4:1 E4:1 | D4:1.5 A4:0.5 | B4:1.5 B4:0.5 | C#5:1.5 C#5:0.5 | D5:1.5 D5:0.5 | D5:0.5 C#5:0.5 B4:0.5 A4:0.5 | A4:0.75 G4:0.25 F#4:0.5 D5:0.5 | D5:0.5 C#5:0.5 B4:0.5 A4:0.5 | A4:0.75 G4:0.25 F#4:0.5 F#4:0.5 | F#4:0.5 F#4:0.5 F#4:0.5 F#4:0.25 G4:0.25 | A4:1.5 G4:0.25 F#4:0.25 | E4:0.5 E4:0.5 E4:0.5 E4:0.25 F#4:0.25 | G4:1.5 F#4:0.25 E4:0.25 | D4:0.5 D5:1 B4:0.5 | A4:0.75 G4:0.25 F#4:0.5 G4:0.5 | F#4:1 E4:1 | D4:2',
      'F#4:1 A4:0.75 G4:0.25 | F#4:1.5 E4:0.5 | D4:1 C#4:1 | D4:1.5 D4:0.5 | G4:1.5 G4:0.5 | E4:1.5 E4:0.5 | F#4:1.5 F#4:0.5 | F#4:0.5 A4:0.5 G4:0.5 F#4:0.5 | F#4:0.75 E4:0.25 D4:0.5 F#4:0.5 | F#4:0.5 A4:0.5 G4:0.5 F#4:0.5 | F#4:0.75 E4:0.25 D4:0.5 D4:0.5 | D4:0.5 D4:0.5 D4:0.5 D4:0.25 E4:0.25 | F#4:1.5 E4:0.25 D4:0.25 | C#4:0.5 C#4:0.5 C#4:0.5 C#4:0.25 D4:0.25 | E4:1.5 D4:0.25 C#4:0.25 | D4:0.5 F#4:1 G4:0.5 | F#4:0.75 E4:0.25 D4:0.5 E4:0.5 | D4:1 C#4:1 | D4:2',
    ],
    left: [
      'D4:1 D4:0.75 D4:0.25 | D4:1.5 B3:0.5 | A3:1.5 G3:0.5 | F#3:1.5 D4:0.5 | D4:1.5 D4:0.5 | A3:1.5 A3:0.5 | A3:1.5 A3:0.5 | A3:1 D4:1 | D4:1.5 A3:0.5 | A3:1 D4:1 | D4:1.5 r:0.5 | r:1.5 A3:0.5 | A3:0.5 A3:0.5 A3:0.5 A3:0.5 | A3:2 | A3:1.5 A3:0.25 G3:0.25 | F#3:0.5 A3:1 D4:0.5 | D4:1.5 B3:0.5 | A3:1 A3:0.5 G3:0.5 | F#3:2',
      'D3:1 D3:0.75 D3:0.25 | D3:1.5 G2:0.5 | A2:1 A2:1 | D3:1.5 F#3:0.5 | G3:1.5 G3:0.5 | A3:1.5 A3:0.5 | D3:1.5 D3:0.5 | D3:1 D3:1 | D3:1.5 D3:0.5 | D3:1 D3:1 | D3:1.5 r:0.5 | r:1.5 D3:0.5 | D3:0.5 D3:0.5 D3:0.5 D3:0.5 | A3:1.5 A2:0.5 | A2:0.5 A2:0.5 A2:0.5 A2:0.5 | D3:1.5 D3:0.5 | D3:1.5 G2:0.5 | A2:1 A2:1 | D3:2',
    ],
    words: 'Joy to the world, the Lord is come! Let earth re- ceive her King; Let ev- * \'ry * heart * * pre- pare * Him * room, * * And Heav\'n and na- ture * sing, And * Heav\'n and na- ture * sing, And * Heav\'n, * and Heav\'n, * * and na- ture sing.',
  },
  {
    id: 'hymn-holy-holy-holy', title: 'Holy, Holy, Holy', by: 'Reginald Heber, John B. Dykes',
    beats: [4, 4], fifths: 2, tempo: 110,
    names: ['Soprano', 'Alto', 'Tenor', 'Bass'],
    right: [
      'D4:1 D4:1 F#4:1 F#4:1 | A4:2 A4:2 | B4:1~ B4:1 B4:1 B4:1 | A4:2 F#4:2 | A4:1.5 A4:0.5 A4:1 A4:1 | D5:1~ D5:1 C#5:1 A4:1 | E4:1 A4:1 B4:1.5 A4:0.5 | A4:4 | D4:1 D4:1 F#4:1 F#4:1 | A4:1~ A4:1 A4:2 | B4:1.5 B4:0.5 B4:1 B4:1 | A4:2 A4:2 | D5:2 A4:1 A4:1 | B4:2 F#4:2 | G4:1 E4:1 E4:1.5 D4:0.5 | D4:4',
      'A3:1 A3:1 D4:1 D4:1 | C#4:1 E4:1 D4:1 C#4:1 | B3:1 C#4:1 D4:1 E4:1 | F#4:2 D4:2 | E4:1 E4:1 F#4:1 E4:1 | D4:1 E4:1 E4:1 F#4:1 | E4:1 C#4:1 D4:1.5 C#4:0.5 | C#4:4 | A3:1 A3:1 D4:1 D4:1 | C#4:1 E4:1 D4:1 C#4:1 | B3:1 C#4:1 D4:1 E4:1 | F#4:2 D4:2 | D4:2 D4:1 D4:1 | D4:2 D4:1 C4:1 | B3:1 B3:1 C#4:1.5 D4:0.5 | D4:4',
    ],
    left: [
      'F#3:1 F#3:1 D3:1 D3:1 | E3:1 G3:1 F#3:1 A3:1 | G3:1 A3:1 B3:1 C#4:1 | D4:1 A3:1 A3:2 | A3:1 A3:1 A3:1 A3:1 | F#3:1 G#3:1 A3:1 A3:1 | C#4:1 A3:1 G#3:1.5 A3:0.5 | A3:2 G3:2 | F#3:1 F#3:1 D3:1 D3:1 | E3:1 G3:1 F#3:1 A3:1 | G3:1 A3:1 B3:1 C#4:1 | D4:1 A3:1 F#3:2 | F#3:1 G3:1 A3:1 C4:1 | B3:2 A3:2 | G3:1 G3:1 G3:1.5 F#3:0.5 | D3:4',
      'D3:1 D3:1 B2:1 B2:1 | A2:2 D3:2 | G2:1~ G2:1 G3:1 G3:1 | D3:2 D3:2 | C#3:1 C#3:1 D3:1 C#3:1 | B2:1~ B2:1 C#3:1 D3:1 | E3:1 E3:1 E3:1.5 A2:0.5 | A2:4 | D3:1 D3:1 B2:1 B2:1 | A2:1~ A2:1 D3:2 | G2:1.5 G2:0.5 G3:1 G3:1 | D3:2 D3:2 | B2:2 F#2:1 F#2:1 | G2:2 D3:2 | G2:1 G2:1 A2:1.5 D3:0.5 | F#3:4',
    ],
    words: 'Ho- ly, ho- ly, ho- ly! Lord * God Al- migh- ty! Ear- ly in the morn- * ing our song shall rise to Thee; Ho- ly, ho- ly, ho- * ly, mer- ci- ful and might- y! God in three Per- sons, bless- ed Tri- ni- ty!',
  },
  {
    id: 'hymn-joyful-joyful-we-adore-thee', title: 'Joyful, Joyful, We Adore Thee', by: 'Henry van Dyke, Ludwig van Beethoven',
    beats: [4, 4], fifths: 1, tempo: 115,
    names: ['Soprano', 'Alto', 'Tenor', 'Bass'],
    right: [
      'B4:1 B4:1 C5:1 D5:1 | D5:1 C5:1 B4:1 A4:1 | G4:1 G4:1 A4:1 B4:1 | B4:1.5 A4:0.5 A4:2 | B4:1 B4:1 C5:1 D5:1 | D5:1 C5:1 B4:1 A4:1 | G4:1 G4:1 A4:1 B4:1 | A4:1.5 G4:0.5 G4:2 | A4:1 A4:1 B4:1 G4:1 | A4:1 B4:0.5 C5:0.5 B4:1 G4:1 | A4:1 B4:0.5 C5:0.5 B4:1 A4:1 | G4:1 A4:1 D4:2 | B4:1 B4:1 C5:1 D5:1 | D5:1 C5:1 B4:1 A4:1 | G4:1 G4:1 A4:1 B4:1 | A4:1.5 G4:0.5 G4:2',
      'D4:1 D4:1 D4:1 D4:1 | D4:1 E4:0.5 F#4:0.5 G4:1 D4:1 | D4:1 D4:1 F#4:1 G4:1 | G4:1.5 F#4:0.5 F#4:2 | G4:1 D4:1 E4:1 F4:1 | F4:1 E4:1 D4:1 E4:1 | D4:1 D4:1 F#4:1 G4:1 | F#4:1.5 G4:0.5 G4:2 | F#4:1 D4:1 D4:1 G4:1 | F#4:1 G4:0.5 F#4:0.5 G4:1 G4:1 | F#4:1 F#4:1 F#4:1 D#4:1 | E4:0.5 D4:0.5 C#4:1 D4:2 | D4:1 D4:1 E4:1 F4:1 | F4:1 E4:1 D4:1 E4:1 | D4:1 D4:1 F#4:1 G4:1 | F#4:1.5 G4:0.5 G4:2',
    ],
    left: [
      'G3:1 G3:1 A3:1 B3:1 | B3:1 A3:1 G3:1 F#3:1 | G3:1 B3:1 C4:1 D4:1 | D4:1.5 D4:0.5 D4:2 | D4:1 D4:1 C4:1 B3:1 | G3:1 A3:1 B3:1 C4:1 | B3:1 B3:1 C4:1 D4:1 | C4:1.5 B3:0.5 B3:2 | D4:1 F#3:1 G3:1 B3:1 | C4:1 B3:0.5 A3:0.5 G3:1 B3:1 | C4:1 B3:0.5 A3:0.5 B3:1 B3:1 | B3:1 A3:0.5 G3:0.5 F#3:2 | G3:1 D4:1 C4:1 B3:1 | G3:1 A3:1 B3:1 C4:1 | B3:1 B3:1 C4:1 D4:1 | C4:1.5 B3:0.5 B3:2',
      'G3:1 G3:1 G3:1 G3:1 | D3:1 D3:1 D3:1 C3:1 | B2:1 B2:1 A2:1 G2:1 | D3:1.5 D3:0.5 D3:2 | G3:1 G3:1 G3:1 G3:1 | C3:1 C3:1 C3:1 C3:1 | D3:1 D3:1 D3:1 D3:1 | D3:1.5 G3:0.5 G3:2 | D3:1 D3:1 D3:1 D3:1 | D3:1 D3:1 D3:1 D3:1 | D3:1 D3:1 D#3:1 B2:1 | E3:1 A2:1 D3:2 | G3:1 G3:1 G3:1 G3:1 | C3:1 C3:1 C3:1 C3:1 | D3:1 D3:1 D3:1 D3:1 | D3:1.5 G3:0.5 G3:2',
    ],
    words: 'Joy- ful, joy- ful, we a- dore Thee, God of glor- y, Lord of love; Hearts un- fold like flowers be- fore Thee, o- pening to the sun a- bove. Melt the clouds of sin and * sad- ness; drive the * dark of doubt a- way; Giv- er of im- mor- tal glad- ness, fill us with the light of day!',
  },
  {
    id: 'hymn-be-thou-my-vision', title: 'Be Thou My Vision', by: 'Irish; tr. Mary Byrne, Eleanor Hull',
    beats: [3, 4], fifths: -3, tempo: 100,
    names: ['Soprano', 'Alto', 'Tenor', 'Bass'],
    right: [
      'Eb4:1 Eb4:1 F4:0.5 Eb4:0.5 | C4:1 Bb3:1 Bb3:0.5 C4:0.5 | Eb4:1 Eb4:1 F4:1 | G4:3 | F4:1 F4:1 F4:1 | F4:1 G4:1 Bb4:1 | C5:1 Bb4:1 G4:1 | Bb4:3 | C5:1 C5:0.5 D5:0.5 Eb5:0.5 D5:0.5 | C5:1 Bb4:1 G4:1 | Bb4:1 Eb4:1 D4:1 | C4:2 Bb3:1 | Eb4:1 G4:1 Bb4:1 | C5:0.5 Bb4:0.5 G4:1 Eb4:0.5 G4:0.5 | F4:1 Eb4:1 Eb4:1 | Eb4:3',
      'Eb4:1 Eb4:1 D4:0.5 Eb4:0.5 | C4:1 Bb3:1 Bb3:0.5 C4:0.5 | Eb4:1 Eb4:1 D4:1 | Eb4:3 | D4:1 D4:1 D4:1 | D4:1 D4:1 G4:1 | Eb4:1 F4:1 G4:1 | Eb4:2 G4:1 | Ab4:1 Eb4:0.5 Ab4:0.5 C5:0.5 Bb4:0.5 | Ab4:1 F4:1 Eb4:1 | Eb4:1 Bb3:1 Bb3:1 | Ab3:2 Bb3:1 | Bb3:1 Eb4:1 G4:1 | Ab4:0.5 G4:0.5 G4:1 Eb4:0.5 Eb4:0.5 | D4:1 Eb4:1 Eb4:1 | Eb4:3',
    ],
    left: [
      'Bb3:1 Bb3:1 Bb3:0.5 Bb3:0.5 | Ab3:1 F3:1 F3:0.5 Ab3:0.5 | Bb3:1 Bb3:1 Bb3:1 | Bb3:3 | Bb3:1 Bb3:1 Bb3:1 | Bb3:1 Bb3:1 Bb3:1 | C4:1 D4:1 Eb4:1 | Bb3:1 Eb4:2 | Eb4:1 C4:0.5 D4:0.5 Eb4:0.5 D4:0.5 | Eb4:1 D4:1 Bb3:1 | Bb3:1 G3:1 F3:1 | Eb3:2 G3:1 | G3:1 Bb3:1 Bb3:1 | C4:0.5 Bb3:0.5 Eb4:1 Bb3:1 | Bb3:1 Bb3:1 Bb3:1 | Bb3:3',
      'G3:1 G3:1 F3:0.5 G3:0.5 | Eb3:1 D3:1 D3:0.5 Eb3:0.5 | G3:1 G3:1 F3:1 | Eb3:3 | Bb2:1 Bb2:1 Bb2:1 | Bb2:1 G2:1 Eb3:1 | Ab3:1 Bb3:1 C4:1 | G3:3 | C4:1 Ab3:0.5 F3:0.5 Ab3:0.5 Bb3:0.5 | Ab3:1 Bb3:1 G3:1 | G3:1 Eb3:1 Bb2:1 | Ab2:2 G2:1 | Bb2:1 Bb2:1 G3:1 | Ab3:0.5 G3:0.5 Bb3:1 G3:1 | F3:1 Eb3:1 Bb2:1 | G3:3',
    ],
    words: 'Be Thou my * Vi- sion, O * Lord of my heart; Naught be all else to me, save that Thou art. Thou my * * * best Thought, by day or by night, * Wa- king or sleep- * ing, Thy * pre- sence my light.',
  },
  {
    id: 'hymn-abide-with-me', title: 'Abide with Me', by: 'Henry F. Lyte, William H. Monk',
    beats: [4, 4], fifths: -3, tempo: 100,
    names: ['Soprano', 'Alto', 'Tenor', 'Bass'],
    right: [
      'G4:2 G4:1 F4:1 | Eb4:2 Bb4:2 | C5:1 Bb4:1 Bb4:1 Ab4:1 | G4:4 | G4:2 Ab4:1 Bb4:1 | C5:2 Bb4:2 | Ab4:1 F4:1 G4:1 A4:1 | Bb4:4 | G4:2 G4:1 F4:1 | Eb4:2 Bb4:2 | Bb4:1 Ab4:1 Ab4:1 G4:1 | F4:4 | F4:2 G4:1 Ab4:1 | G4:1 F4:1 Eb4:1 Ab4:1 | G4:2 F4:2 | Eb4:4',
      'Eb4:2 D4:1 D4:1 | Eb4:2 Eb4:2 | Eb4:1 D4:1 Eb4:1 F4:1 | Eb4:4 | Eb4:2 Eb4:1 Eb4:1 | Eb4:2 Eb4:2 | Eb4:1 F4:1 Eb4:1 Eb4:1 | D4:4 | Eb4:2 D4:1 D4:1 | Eb4:2 Eb4:2 | Eb4:1 Eb4:1 E4:1 E4:1 | F4:4 | D4:2 Eb4:1 D4:1 | Eb4:1 D4:1 Eb4:1 F4:1 | Eb4:2 D4:2 | Eb4:4',
    ],
    left: [
      'Bb3:2 Bb3:1 Ab3:1 | G3:2 Eb3:2 | Eb3:1 Bb3:1 Bb3:1 Bb3:1 | Bb3:4 | Bb3:2 Ab3:1 G3:1 | Ab3:2 G3:2 | C4:1 Bb3:1 Bb3:1 Eb3:1 | F3:4 | G3:1 Ab3:1 Bb3:1 Ab3:1 | G3:2 Eb4:1 D4:1 | C4:1 C4:1 C4:1 Bb3:1 | Ab3:4 | Bb3:2 Bb3:1 Bb3:1 | Bb3:1 Ab3:1 G3:1 C4:1 | Bb3:3 Ab3:1 | G3:4',
      'Eb3:2 Bb2:1 Bb2:1 | C3:2 G2:2 | Ab2:1 Bb2:1 C3:1 D3:1 | Eb3:4 | Eb3:1 D3:1 C3:1 Bb2:1 | Ab2:2 Eb3:2 | F3:1 D3:1 Eb3:1 C3:1 | Bb2:4 | Eb3:2 Bb2:1 Bb2:1 | C3:2 G2:2 | Ab2:1.5 Bb2:0.5 C3:1 C3:1 | F3:4 | Ab3:2 G3:1 F3:1 | Eb3:1 Bb2:1 C3:1 Ab2:1 | Bb2:2 Bb2:2 | Eb3:4',
    ],
    words: 'A- bide with me; fast falls the ev- en- tide; The dark- ness deep- ens; Lord with me a- bide. When o- ther help- ers fail and com- forts flee, Help of the help- less, O a- bide with me.',
  },
  {
    id: 'hymn-blessed-assurance', title: 'Blessed Assurance', by: 'Fanny Crosby, Phoebe P. Knapp',
    beats: [9, 8], fifths: 2, tempo: 100,
    names: ['Soprano', 'Alto', 'Tenor', 'Bass'],
    right: [
      'F#4:0.5 E4:0.5 D4:0.5 | A4:1.5 A4:1.5 G4:0.5 A4:0.5 B4:0.5 | A4:3 A4:0.5 F#4:0.5 A4:0.5 | D5:1.5 C#5:1 C#5:0.5 B4:0.5 A4:0.5 G#4:0.5 | A4:3 F#4:0.5 E4:0.5 D4:0.5 | A4:1.5 A4:1.5 G4:0.5 A4:0.5 B4:0.5 | A4:3 D4:0.5 E4:0.5 F#4:0.5 | G4:1.5 E4:1.5 D4:0.5 E4:0.5 C#4:0.5 | D4:3 A4:0.5 A4:0.5 A4:0.5 | D5:1.5 A4:1.5 B4:0.5 B4:0.5 B4:0.5 | A4:3 A4:0.5 A4:0.5 A4:0.5 | B4:1.5 D5:1.5 C#5:0.5 C#5:0.5 B4:0.5 | C#5:3 C#5:0.5 D5:0.5 E5:0.5 | D5:1.5 A4:1.5 B4:0.5 A4:0.5 B4:0.5 | A4:3 D4:0.5 E4:0.5 F#4:0.5 | G4:1.5 E4:1.5 D4:0.75 E4:0.25 C#4:0.5 | D4:3',
      'D4:0.5 D4:0.5 D4:0.5 | F#4:1.5 F#4:1.5 D4:0.5 D4:0.5 D4:0.5 | D4:3 F#4:0.5 D4:0.5 F#4:0.5 | F#4:1.5 E4:1 E4:0.5 E4:0.5 E4:0.5 E4:0.5 | E4:3 D4:0.5 D4:0.5 D4:0.5 | F#4:1.5 F#4:1.5 D4:0.5 D4:0.5 D4:0.5 | D4:3 D4:0.5 D4:0.5 D4:0.5 | E4:1.5 B3:1.5 D4:0.5 C#4:0.5 A3:0.5 | A3:3 F#4:0.5 F#4:0.5 F#4:0.5 | F#4:1.5 F#4:1.5 G4:0.5 G4:0.5 G4:0.5 | F#4:3 F#4:0.5 F#4:0.5 F#4:0.5 | G4:1.5 A4:1.5 A4:0.5 A4:0.5 G#4:0.5 | A4:3 G4:0.5 G4:0.5 G4:0.5 | F#4:1.5 F#4:1.5 G4:0.5 F#4:0.5 G4:0.5 | F#4:3 D4:0.5 C#4:0.5 D4:0.5 | E4:1.5 B3:1.5 D4:0.75 C#4:0.25 A3:0.5 | A3:3',
    ],
    left: [
      'A3:0.5 G3:0.5 F#3:0.5 | A3:1.5 A3:1.5 B3:0.5 F#3:0.5 G3:0.5 | F#3:3 A3:0.5 A3:0.5 A3:0.5 | A3:1.5 A3:1 A3:0.5 D4:0.5 C#4:0.5 B3:0.5 | C#4:3 A3:0.5 G3:0.5 F#3:0.5 | A3:1.5 A3:1.5 B3:0.5 F#3:0.5 G3:0.5 | F#3:3 F#3:0.5 G3:0.5 A3:0.5 | B3:1.5 G3:1.5 F#3:0.5 G3:0.5 G3:0.5 | F#3:3 D4:0.5 D4:0.5 D4:0.5 | A3:1.5 D4:1.5 D4:0.5 D4:0.5 D4:0.5 | D4:3 D4:0.5 D4:0.5 D4:0.5 | D4:1.5 D4:1.5 E4:0.5 E4:0.5 E4:0.5 | E4:3 A3:0.5 B3:0.5 C#4:0.5 | D4:1.5 D4:1.5 D4:0.5 D4:0.5 D4:0.5 | D4:3 A3:0.5 A3:0.5 A3:0.5 | B3:1.5 G3:1.5 F#3:0.75 G3:0.25 E3:0.5 | F#3:3',
      'D3:0.5 D3:0.5 D3:0.5 | D3:1.5 D3:1.5 D3:0.5 D3:0.5 D3:0.5 | D3:3 D3:0.5 D3:0.5 D3:0.5 | D3:1.5 E3:1 E3:0.5 E3:0.5 E3:0.5 E3:0.5 | A2:3 D3:0.5 D3:0.5 D3:0.5 | D3:1.5 D3:1.5 D3:0.5 D3:0.5 D3:0.5 | D3:3 D3:0.5 D3:0.5 D3:0.5 | G2:1.5 G2:1.5 A2:0.5 A2:0.5 A2:0.5 | D3:3 D3:0.5 D3:0.5 D3:0.5 | D3:1.5 D3:1.5 G3:0.5 G3:0.5 G3:0.5 | D3:3 D3:0.5 D3:0.5 D3:0.5 | G3:1.5 F#3:1.5 E3:0.5 E3:0.5 E3:0.5 | A3:3 A3:0.5 A3:0.5 A3:0.5 | D3:1.5 D3:1.5 D3:0.5 D3:0.5 D3:0.5 | D3:3 F#3:0.5 E3:0.5 D3:0.5 | G2:1.5 G2:1.5 A2:0.75 A2:0.25 A2:0.5 | D3:3',
    ],
    words: 'Bless- èd a- ssu- rance, Je- sus is mine! O what a fore- taste of glo- ry di- vine! Heir of sal- va- tion, pur- chase of God, Born of His Spi- rit, washed in His blood. This is my stor- y, this is my song, Prais- ing my Sa- vior, all the day long; This is my stor- y, this is my song, Prais- ing my Sa- vior, all the day long.',
  },
  {
    id: 'hymn-nearer-my-god-to-thee', title: 'Nearer, My God, to Thee', by: 'Sarah F. Adams, Lowell Mason',
    beats: [6, 4], fifths: 1, tempo: 160,
    names: ['Soprano', 'Alto', 'Tenor', 'Bass'],
    right: [
      'B4:3 A4:2 G4:1 | G4:2 E4:1 E4:3 | D4:3 G4:2 B4:1 | A4:3~ A4:2 r:1 | B4:3 A4:2 G4:1 | G4:2 E4:1 E4:3 | D4:2 G4:1 F#4:2 A4:1 | G4:3~ G4:2 r:1 | D5:3 E5:2 D5:1 | D5:2 B4:1 D5:3 | D5:3 E5:2 D5:1 | D5:2 B4:1 A4:3 | B4:3 A4:2 G4:1 | G4:2 E4:1 E4:3 | D4:2 G4:1 F#4:2 A4:1 | G4:3~ G4:2 r:1',
      'D4:3 C4:2 B3:1 | E4:2 C4:1 C4:3 | D4:3 D4:2 D4:1 | D4:3~ D4:2 r:1 | D4:3 C4:2 B3:1 | E4:2 C4:1 C4:3 | B3:2 D4:1 D4:2 D4:1 | D4:3~ D4:2 r:1 | G4:3 G4:2 G4:1 | G4:2 G4:1 G4:3 | G4:3 G4:2 G4:1 | D4:2 D4:1 D4:3 | D4:3 C4:2 B3:1 | E4:2 C4:1 C4:3 | B3:2 D4:1 D4:2 D4:1 | D4:3~ D4:2 r:1',
    ],
    left: [
      'G3:3 F#3:2 G3:1 | C4:2 G3:1 G3:3 | B3:3 G3:2 G3:1 | F#3:3~ F#3:2 r:1 | G3:3 F#3:2 G3:1 | C4:2 G3:1 G3:3 | G3:2 B3:1 A3:2 C4:1 | B3:3~ B3:2 r:1 | B3:3 C4:2 B3:1 | B3:2 G3:1 B3:3 | B3:3 C4:2 B3:1 | A3:2 G3:1 F#3:3 | G3:3 F#3:2 G3:1 | C4:2 G3:1 G3:3 | G3:2 B3:1 A3:2 C4:1 | B3:3~ B3:2 r:1',
      'G3:3 D3:2 E3:1 | C3:2 C3:1 C3:3 | G2:3 B2:2 G2:1 | D3:3~ D3:2 r:1 | G3:3 D3:2 E3:1 | C3:2 C3:1 C3:3 | D3:3 D3:2 D3:1 | G2:3~ G2:2 r:1 | G3:3 G3:2 G3:1 | G3:2 G3:1 G3:3 | G3:3 C3:2 G3:1 | F#3:2 G3:1 D3:3 | G3:3 D3:2 E3:1 | C3:2 E3:1 C3:3 | D3:3 D3:2 D3:1 | G2:3~ G2:2 r:1',
    ],
    words: 'Near- er, my God, to Thee, near- er to Thee! * E\'en though it be a cross that * rais- eth me, * Still all my song shall be, near- er, my God, to Thee. Near- er, my God, to Thee, Near- * er to Thee! *',
  },
];
