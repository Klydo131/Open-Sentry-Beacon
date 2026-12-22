// A short way to write music down, and the MusicXML it stands for.
//
// The lessons (lib/music/lessons.ts) and hymns (lib/music/hymns.ts) are kept
// in it: small enough to live in the app and work with no signal, and turned
// into an ordinary MusicXML score so they are drawn, played and practised by
// the same code as a file somebody opens.
//
//   C4:1        middle C for one quarter note (F#4 a sharp, Bb3 a flat)
//   C4+E4+G4:2  a chord        r:1  a rest        C4:3~  tied to the next
//   |           a barline
//
// Words: one syllable to a note, "-" joining on to the next, "*" for a note
// that carries the syllable before it on.

export interface Tune {
  id: string;
  title: string;
  by?: string;
  /** The time signature. */
  beats: [number, number];
  /** Sharps (positive) or flats (negative). */
  fifths: number;
  /** Quarter notes a minute. */
  tempo: number;
  /** What each voice is called, right hand's first. */
  names: string[];
  /** The upper staff's voices, and the lower's. Either may be left out. */
  right?: string[];
  left?: string[];
  words?: string;
}

export interface Tone { pitches: { step: string; alter: number; octave: number }[]; length: number; tied: boolean }

const TOKEN = /^(r|(?:[A-G](?:##|bb|#|b)?\d)(?:\+[A-G](?:##|bb|#|b)?\d)*):(\d+(?:\.\d+)?|\d+\/\d+)(~?)$/;

/** One voice, bar by bar. Throws on anything it does not know, so a slip in a lesson fails its test. */
export function parseVoice(text: string): Tone[][] {
  return text.split('|').map((bar) => bar.trim().split(/\s+/).filter(Boolean).map((token) => {
    const m = TOKEN.exec(token);
    if (!m) throw new Error(`Not a note: ${token}`);
    const [top, under] = m[2].split('/').map(Number);
    return {
      pitches: m[1] === 'r' ? [] : m[1].split('+').map((p) => ({
        step: p[0],
        alter: p.includes('#') ? p.split('#').length - 1 : p.slice(1).includes('b') ? -(p.slice(1).split('b').length - 1) : 0,
        octave: Number(p[p.length - 1]),
      })),
      length: under ? top / under : top,
      tied: m[3] === '~',
    };
  }));
}

export const barLength = (bar: Tone[]) => bar.reduce((t, n) => t + n.length, 0);

/** Written note values, in quarter notes: [length, name, dots]. */
const VALUES: [number, string, number][] = [
  [6, 'whole', 1], [4, 'whole', 0], [3, 'half', 1], [2, 'half', 0], [1.5, 'quarter', 1], [1, 'quarter', 0],
  [0.75, 'eighth', 1], [0.5, 'eighth', 0], [0.375, '16th', 1], [0.25, '16th', 0], [0.125, '32nd', 0],
];
const DIVISIONS = 48;

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The written notes a length needs: one, or several tied together (5 is 4 and 1). */
function written(length: number): { length: number; type: string; dots: number; triplet: boolean }[] {
  const tri = VALUES.find(([v]) => Math.abs((v * 2) / 3 - length) < 1e-6);
  const plain = VALUES.find(([v]) => Math.abs(v - length) < 1e-6);
  if (plain) return [{ length, type: plain[1], dots: plain[2], triplet: false }];
  if (tri) return [{ length, type: tri[1], dots: tri[2], triplet: true }];
  const out: ReturnType<typeof written> = [];
  let left = length;
  for (const [v, type, dots] of VALUES) while (left >= v - 1e-6) { out.push({ length: v, type, dots, triplet: false }); left -= v; }
  return out;
}

/** The tune as a MusicXML score: one instrument, one or two staves. */
export function musicXmlOf(tune: Tune): string {
  const voices = [
    ...(tune.right ?? []).map((text) => ({ staff: 1, bars: parseVoice(text) })),
    ...(tune.left ?? []).map((text) => ({ staff: tune.right?.length ? 2 : 1, bars: parseVoice(text) })),
  ];
  const staves = tune.right?.length && tune.left?.length ? 2 : 1;
  const together = (staff: number) => voices.filter((v) => v.staff === staff);
  const syllables = (tune.words ?? '').split(/\s+/).filter(Boolean);
  let word = 0;
  const tied = voices.map(() => false);
  const count = Math.max(...voices.map((v) => v.bars.length));
  const full = (tune.beats[0] * 4) / tune.beats[1];
  let xml = '';
  for (let b = 0; b < count; b++) {
    const length = Math.max(...voices.map((v) => barLength(v.bars[b] ?? [])));
    // A short bar is a pickup or its other half at the end, not a mistake.
    xml += `<measure number="${b + 1}"${length < full - 1e-6 ? ' implicit="yes"' : ''}>`;
    if (b === 0) {
      const clefs = staves === 2
        ? '<clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef>'
        : tune.right?.length ? '<clef><sign>G</sign><line>2</line></clef>' : '<clef><sign>F</sign><line>4</line></clef>';
      xml += `<attributes><divisions>${DIVISIONS}</divisions><key><fifths>${tune.fifths}</fifths></key>`
        + `<time><beats>${tune.beats[0]}</beats><beat-type>${tune.beats[1]}</beat-type></time><staves>${staves}</staves>${clefs}</attributes>`
        + `<sound tempo="${tune.tempo}"/>`;
    }
    voices.forEach((v, vi) => {
      if (vi > 0) xml += `<backup><duration>${Math.round(barLength(voices[vi - 1].bars[b] ?? []) * DIVISIONS)}</duration></backup>`;
      const mates = together(v.staff);
      const stem = mates.length > 1 ? (mates[0] === v ? 'up' : 'down') : null;
      for (const tone of v.bars[b] ?? []) {
        const parts = written(tone.length);
        parts.forEach((w, wi) => {
          const from = wi > 0 || (wi === 0 && tied[vi]);
          const to = wi < parts.length - 1 || tone.tied;
          const timing = `<duration>${Math.round(w.length * DIVISIONS)}</duration>`;
          const value = `<voice>${vi + 1}</voice><type>${w.type}</type>${'<dot/>'.repeat(w.dots)}`
            + (w.triplet ? '<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>' : '');
          const staff = staves === 2 ? `<staff>${v.staff}</staff>` : '';
          if (!tone.pitches.length) { xml += `<note><rest/>${timing}${value}${staff}</note>`; return; }
          let lyric = '';
          if (vi === 0 && syllables.length && wi === 0) {
            const s = syllables[word++];
            if (s && s !== '*' && s !== '_') {
              const before = syllables.slice(0, word - 1).reverse().find((k) => k !== '*' && k !== '_');
              const on = s.endsWith('-');
              const mid = !!before?.endsWith('-');
              lyric = `<lyric number="1"><syllabic>${mid ? (on ? 'middle' : 'end') : on ? 'begin' : 'single'}</syllabic><text>${esc(s.replace(/-$/, ''))}</text></lyric>`;
            }
          }
          tone.pitches.forEach((p, pi) => {
            xml += `<note>${pi ? '<chord/>' : ''}<pitch><step>${p.step}</step>${p.alter ? `<alter>${p.alter}</alter>` : ''}<octave>${p.octave}</octave></pitch>${timing}`
              + `${from ? '<tie type="stop"/>' : ''}${to ? '<tie type="start"/>' : ''}${value}${stem ? `<stem>${stem}</stem>` : ''}${staff}`
              + `${from || to ? `<notations>${from ? '<tied type="stop"/>' : ''}${to ? '<tied type="start"/>' : ''}</notations>` : ''}${pi ? '' : lyric}</note>`;
          });
        });
        tied[vi] = tone.tied;
      }
    });
    if (b === count - 1) xml += '<barline location="right"><bar-style>light-heavy</bar-style></barline>';
    xml += '</measure>';
  }
  return `<?xml version="1.0" encoding="UTF-8"?><score-partwise version="3.1"><work><work-title>${esc(tune.title)}</work-title></work>`
    + `<part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1">${xml}</part></score-partwise>`;
}
