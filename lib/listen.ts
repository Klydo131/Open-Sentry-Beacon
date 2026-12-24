// Listening to a lesson: what to say, and in whose voice.
//
// 24 December 2026. About 7 in 10 Filipinos aged 10 to 64 both read and
// understand what they read (the 2024 national literacy survey), so a lesson
// that can only be read leaves people out.
//
// A VOICE ON THE DEVICE OR NONE. Some of a browser's voices send the words away
// to be spoken. A lesson is the church's own writing, so those are never used,
// even when there is no other.
//
// NOT ON ANDROID. There the browser calls every voice local, and the phone's own
// speech engine picks one that may be online. Nothing a page can ask tells the
// two apart, so the promise cannot be kept and the button is not offered.

import { richParts } from '@/lib/rich-text';

export interface Voice { lang: string; localService: boolean; default?: boolean }

/**
 * Whether this browser's word that a voice is on the device can be believed.
 * An Android phone asking for the "desktop site" says it is Linux, with a touch screen.
 */
export function canTrustVoices(userAgent: string, touchPoints: number): boolean {
  return !/Android/i.test(userAgent) && !(/Linux|X11/i.test(userAgent) && touchPoints > 0);
}

const TAGALOG = new Set('ang ng mga sa na ay ako ikaw siya kami tayo kayo sila ito iyon ko mo niya natin namin ninyo nila at para kung hindi may ni si kay din rin lamang'.split(' '));

/** The language a lesson is written in, as far as its small words tell: Tagalog or English. */
export function languageOf(text: string): 'fil' | 'en' {
  const words = text.toLowerCase().match(/[a-zñ]+/g) ?? [];
  if (words.length === 0) return 'en';
  return words.filter((w) => TAGALOG.has(w)).length / words.length > 0.15 ? 'fil' : 'en';
}

/** The device's own voice for a language, or null. Android calls Filipino `fil`, others `tl`. */
export function voiceFor<V extends Voice>(voices: V[], language: 'fil' | 'en'): V | null {
  const codes = language === 'fil' ? ['fil', 'tl'] : ['en'];
  const mine = voices.filter((v) => v.localService && codes.includes(v.lang.toLowerCase().split(/[-_]/)[0]));
  return mine.find((v) => v.default) ?? mine[0] ?? null;
}

const LONGEST = 180;

/**
 * A lesson as short pieces to say one after another: no asterisks and no web
 * addresses. Short, because some phones fall silent partway through a long one.
 */
export function piecesOf(title: string, body: string): string[] {
  const clean = (line: string) => richParts(line)
    .map((p) => (p.href && p.href.includes(p.text.replace(/^https?:\/\//, '')) ? 'the link on the page' : p.text))
    .join('').replace(/^\s*[-•*]\s+/, '').trim();
  return [title, ...body.split(/\r?\n/)].map(clean).filter((l) => /[\p{L}\p{N}]/u.test(l)).flatMap((line) => {
    const out: string[] = [];
    for (const sentence of line.split(/(?<=[.!?;])\s+/)) {
      let piece = '';
      for (const word of sentence.split(/\s+/)) {
        if (piece && piece.length + word.length + 1 > LONGEST) { out.push(piece); piece = ''; }
        piece = piece ? `${piece} ${word}` : word;
      }
      if (piece) out.push(piece);
    }
    return out;
  });
}
