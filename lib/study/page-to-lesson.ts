// A Study Room page as the words of a lesson (lib/lesson-to-study.ts carries it).
//
// In the few marks a lesson knows: **bold**, *slanted*, and a dash for a point.
// Pictures and tables have no place in a lesson's words, so they stay behind
// and the count is given back, for the writer to be told rather than surprised.

import type { BlockModel, Store } from '@blocksuite/store';

type Run = { insert: string; attributes?: { bold?: boolean | null; italic?: boolean | null; link?: string | null } };

function words(model: BlockModel): string {
  const text = (model as { text?: { toDelta(): Run[] } }).text;
  return (text?.toDelta() ?? []).map(({ insert, attributes: a }) => {
    const said = a?.link && a.link !== insert ? `${insert} (${a.link})` : insert;
    const mark = a?.bold ? '**' : a?.italic ? '*' : '';
    // A mark only counts against the word itself, never against a space.
    return mark && said.trim() ? said.replace(/^(\s*)([\s\S]*?)(\s*)$/, `$1${mark}$2${mark}$3`) : said;
  }).join('');
}

export function pageAsLesson(store: Store): { body: string; leftBehind: number } {
  const lines: string[] = [];
  let leftBehind = 0;
  const walk = (block: BlockModel, depth: number) => {
    const type = String((block as unknown as { props?: { type?: string } }).props?.type ?? '');
    if (block.flavour === 'affine:paragraph') {
      const said = words(block);
      // Headings stand clear of what is above them.
      if (/^h\d$/.test(type)) { if (said.trim()) lines.push('', `**${said.replace(/\*/g, '').trim()}**`); }
      else lines.push(said);
    } else if (block.flavour === 'affine:list') {
      const said = words(block);
      if (said.trim()) lines.push(`${'  '.repeat(depth)}- ${said}`);
    } else if (/^affine:(image|table|database|attachment|bookmark|embed)/.test(block.flavour)) leftBehind += 1;
    block.children.forEach((c) => walk(c, depth + 1));
  };
  store.getBlocksByFlavour('affine:note').forEach((n) => n.model.children.forEach((c) => walk(c, 0)));
  return { body: lines.join('\n').replace(/\n{3,}/g, '\n\n').trim(), leftBehind };
}
