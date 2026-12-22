'use client';

// Drawing a MusicXML score as real sheet music, with OpenSheetMusicDisplay
// (BSD-3-Clause). Loaded the first time a sheet is drawn and never before: it
// is a download of its own that nobody else fetches.
//
// It was looked at on 4 October 2026 and left out, for its 82 packages and for
// code built from strings, which the security policy forbids. Version 3 brings
// no install scripts and a dozen small packages, and its two such
// places are fallbacks for browsers older than this app supports
// (docs/MUSIC-RESEARCH.md). The policy is unchanged, and the walk
// tests/e2e/practice.js fails if the browser reports it broken.
//
// It is only ever given a parsed document, never text: text could be taken for
// a web address and fetched.

import { refuseHostileText } from '@/lib/music/musicxml';
import { tidyPlaces, type SheetMap, type SheetPlace } from '@/lib/music/sheet-map';

type Osmd = typeof import('opensheetmusicdisplay');
let loading: Promise<Osmd> | null = null;
export function loadEngraver(): Promise<Osmd> {
  loading ??= import('opensheetmusicdisplay').catch((cause) => {
    // A dropped connection must not leave the sheet unable to try again.
    loading = null;
    throw cause;
  });
  return loading;
}

/** Library units (one staff space) to pixels, before zoom. */
const UNIT = 10;

export interface Engraved {
  /** Draw again at this zoom, to fit the element's width. Returns where everything went. */
  draw: (zoom: number) => SheetMap;
  destroy: () => void;
}

/** Put the score into `el`. Throws if the library cannot read it. */
export async function engrave(el: HTMLElement, xml: string): Promise<Engraved> {
  refuseHostileText(xml);
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new Error('This score could not be drawn.');
  const { OpenSheetMusicDisplay } = await loadEngraver();
  // An element of its own: clearing the sheet must never clear what the page
  // has since put in `el`. It once wiped a game's score off the screen.
  const paper = document.createElement('div');
  el.append(paper);
  const osmd = new OpenSheetMusicDisplay(paper, {
    autoResize: false,
    backend: 'svg',
    drawTitle: false,
    drawSubtitle: false,
    drawComposer: false,
    drawLyricist: false,
    drawCredits: false,
    disableCursor: true,
    drawingParameters: 'compacttight',
    autoBeam: true,
    drawMeasureNumbersOnlyAtSystemStart: true,
  });
  // Room under the lowest note: a middle C hangs below the staff.
  osmd.EngravingRules.PageBottomMargin = 4;
  osmd.EngravingRules.PageTopMargin = 2;
  await osmd.load(doc);
  return {
    draw: (zoom) => {
      osmd.Zoom = zoom;
      osmd.render();
      return mapOf(osmd, zoom);
    },
    destroy: () => { try { osmd.clear(); } catch { /* already gone */ } paper.remove(); },
  };
}

function mapOf(osmd: InstanceType<Osmd['OpenSheetMusicDisplay']>, zoom: number): SheetMap {
  const px = UNIT * zoom;
  const map: SheetMap = { width: 0, height: 0, systems: [], places: [], spots: [] };
  const places: SheetPlace[] = [];
  for (const page of osmd.GraphicSheet.MusicPages) {
    for (const system of page.MusicSystems) {
      const lines = system.StaffLines;
      if (!lines.length) continue;
      const first = lines[0].PositionAndShape;
      const last = lines[lines.length - 1].PositionAndShape;
      const sys = map.systems.length;
      map.systems.push({
        x0: first.AbsolutePosition.x * px,
        x1: (first.AbsolutePosition.x + first.Size.width) * px,
        top: first.AbsolutePosition.y * px,
        bottom: (last.AbsolutePosition.y + 4) * px,
      });
      for (const line of lines) {
        for (const measure of line.Measures) {
          for (const entry of measure.staffEntries) {
            const at = entry.getAbsoluteTimestamp().RealValue * 4;
            for (const voice of entry.graphicalVoiceEntries) {
              for (const g of voice.notes) {
                const note = g.sourceNote;
                if (!note || note.IsGraceNote) continue;
                const { x, y } = g.PositionAndShape.AbsolutePosition;
                places.push({ at, x: x * px, sys });
                // A tied note is one note, where it starts.
                if (note.isRest() || (note.NoteTie && note.NoteTie.StartNote !== note)) continue;
                const held = note.NoteTie ? note.NoteTie.Duration : note.Length;
                map.spots.push({ at, to: at + held.RealValue * 4, midi: note.halfTone + 12, x: x * px, y: y * px, sp: px });
              }
            }
          }
        }
      }
    }
  }
  map.places = tidyPlaces(places);
  map.height = Math.max(0, ...map.systems.map((s) => s.bottom)) + 4 * px;
  return map;
}
