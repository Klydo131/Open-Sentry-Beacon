// The shape of a tool a church adds to its own copy, for its Guides and leaders.
//
// ---------------------------------------------------------------------------
// THE APP MAKES THE PLACE AND SETS ITS LIMITS; THE CHURCH BRINGS THE TOOL
// (23 December 2026, docs/CHURCH-TOOLS.md). A tool may be a calculator, a form,
// or an assistant the church runs itself. None of them is in this project.
//
//   GUIDES AND LEADERS ONLY. An Explorer never has one, whatever a tool asks for.
//   A TOOL IS HANDED NO MEMBER'S DETAILS. It gets the role of the person using it
//   and a way to ask the church's own server. What it knows is what is typed.
//   THIS IS WHAT IS SHOWN, NOT WHAT IS ALLOWED. The church's server checks who is
//   asking again, for itself, every time.
// ---------------------------------------------------------------------------

import type { ComponentType } from 'react';
import type { Role } from '@/lib/types';

/** Everybody who may ever be given a church's own tool. */
export const TOOL_ROLES = ['dm', 'admin', 'executive'] as const satisfies readonly Role[];
export type ToolRole = (typeof TOOL_ROLES)[number];

export interface ChurchToolProps {
  role: ToolRole;
  /** Send words to the church's own server and get its answer (./ask.ts). */
  ask: (words: string) => Promise<string>;
}

export interface ChurchTool {
  /** Small letters, numbers and dashes. The server is told it. */
  id: string;
  label: string;
  /** One plain line: what it does. */
  about: string;
  /** What the person should know before they type: where the words go, and who can see them. */
  notice: string;
  for: readonly ToolRole[];
  Panel: ComponentType<ChurchToolProps>;
}

export const ID = /^[a-z0-9][a-z0-9-]{0,39}$/;
const said = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;

/** The tools this person has: well made ones, each once, and none at all for an Explorer. */
export function toolsFor(role: string | undefined, all: readonly ChurchTool[]): ChurchTool[] {
  if (!(TOOL_ROLES as readonly string[]).includes(role ?? '') || !Array.isArray(all)) return [];
  const seen = new Set<string>();
  return all.filter((t) => {
    if (!t || !ID.test(t.id) || seen.has(t.id) || !said(t.label) || !said(t.about) || !said(t.notice) || !t.Panel) return false;
    if (!Array.isArray(t.for) || !(t.for as readonly string[]).includes(role!)) return false;
    seen.add(t.id);
    return true;
  });
}
