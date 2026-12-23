'use client';

// Filing a page: its folder and its tags, behind one button that says what
// they are for.
//
// ---------------------------------------------------------------------------
// REPORTED on 27 October 2026. Two empty
// pill-shaped boxes between the title and the writing read as part of the
// page, said nothing about what they were for, and pushed the writing down.
//
// So filing is one quiet button under the title that says where the page is
// filed ("Not filed yet", or "In Romans study · 2 tags"). Pressing it opens
// both fields with a sentence and an example each: a folder is a drawer that
// keeps pages together; a tag is a word to find a page by later. Nothing about
// how they work changed, and the shelf still filters by both.
// ---------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { FolderGlyph } from '@/components/Glyph';
import { StudyTags } from '@/components/study/StudyTags';

export function StudyFiling({ folder, knownFolders, onFolder, tags, knownTags, onTags }: {
  folder: string;
  knownFolders: string[];
  onFolder: (next: string) => void;
  tags: string[];
  knownTags: string[];
  onTags: (next: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(folder);
  useEffect(() => { setDraft(folder); }, [folder]);

  const where = folder
    ? `In ${folder}${tags.length ? ` · ${tags.length} tag${tags.length === 1 ? '' : 's'}` : ''}`
    : tags.length ? `${tags.length} tag${tags.length === 1 ? '' : 's'}` : 'Not filed yet';

  return (
    // Its button stands in the row with Write, Whiteboard and Bible; the panel
    // it opens takes the whole line under them (.sr-page-ways).
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="sr-filing"
        aria-label={`File this page. ${where}`}
        className="sr-filing-button tap-sm"
        data-filing
      >
        <FolderGlyph size={16} />
        {/* A phone has room for one word of it. What is spoken is the same. */}
        <span className="sr-filing-short">{folder || tags.length ? 'Filed' : 'File'}</span>
        <span className="sr-filing-long">File this page <span className="sr-filing-where">{where}</span></span>
      </button>

      {open && (
        <div id="sr-filing" className="sr-filing" role="group" aria-label="File this page">
          <label className="block">
            <span className="sr-filing-label">Folder</span>
            <span className="sr-filing-help">
              Keeps pages that belong together in one place, like a drawer. For example: Romans study.
            </span>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={() => onFolder(draft)}
              onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
              list="study-folders"
              maxLength={40}
              placeholder="Type a folder name"
              aria-label="Which folder this page is filed in"
              className="sr-filing-input"
            />
            <datalist id="study-folders">
              {knownFolders.map((f) => <option key={f} value={f} />)}
            </datalist>
          </label>
          <div className="mt-3">
            <span className="sr-filing-label">Tags</span>
            <span className="sr-filing-help">
              Words to find this page by later. A page can have several. For example: prayer, family.
            </span>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <StudyTags tags={tags} known={knownTags} onChange={onTags} />
            </div>
          </div>
          <button type="button" onClick={() => { onFolder(draft); setOpen(false); }} className="sr-filing-done tap-sm">
            Done
          </button>
        </div>
      )}
    </>
  );
}

export default StudyFiling;
