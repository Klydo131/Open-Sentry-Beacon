// This project has a place for a church's own tools and nothing in it, and the
// place gives an Explorer nothing (docs/CHURCH-TOOLS.md).
//
//   node tests/the-church-tools-place-is-empty.mjs

import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

let bad = 0;
const ok = (c, m) => { if (!c) bad += 1; console.log(`${c ? 'OK ' : 'BAD'} ${m}`); };
const dir = mkdtempSync(join(tmpdir(), 'church-tools-'));
const load = async (entry) => {
  const out = join(dir, `${entry.replace(/\W/g, '_')}.mjs`);
  await build({ entryPoints: [entry], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'error', alias: { '@': resolve('.') } });
  return import(pathToFileURL(out).href);
};
const files = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n').filter(Boolean);

// A church's private copy keeps its tools in git, and says that it is one.
if (process.env.CHURCH_OWN_BUILD === '1') console.log('--  a church\u2019s own copy: its tools are its own');
else {
  const inside = files.filter((f) => f.startsWith('church-tools/') || f.startsWith('supabase/functions/church-tools/'));
  ok(inside.length === 0, `nothing is in the place${inside.length ? `: ${inside.join(', ')}` : ''}`);
}
ok(/^\/church-tools\/$/m.test(readFileSync('.gitignore', 'utf8')), 'and git ignores it, so nothing gets there by accident');
const { default: none } = await load('lib/church-tools/none.ts');
ok(Array.isArray(none) && none.length === 0, 'what is shipped is an empty list');

const { toolsFor, TOOL_ROLES } = await load('lib/church-tools/contract.ts');
const tool = (more = {}) => ({ id: 'one', label: 'One', about: 'What it does', notice: 'Where it goes', for: ['dm', 'admin', 'executive', 'ds'], Panel: () => null, ...more });
ok([...TOOL_ROLES].sort().join() === 'admin,dm,executive', `only Guides and leaders are on the list (${TOOL_ROLES.join()})`);
ok(toolsFor('ds', [tool()]).length === 0, 'an Explorer has none, even when a tool asks for them');
ok([undefined, '', 'guest'].every((r) => toolsFor(r, [tool()]).length === 0), 'and nor has somebody with no role');
ok(TOOL_ROLES.every((r) => toolsFor(r, [tool()]).length === 1), 'each of the others has it');
ok(toolsFor('dm', [tool({ for: ['admin'] })]).length === 0, 'a tool for Directors is not a Guide\u2019s');
ok(toolsFor('dm', [tool({ notice: ' ' })]).length === 0, 'a tool that does not say where words go is not shown');
ok(toolsFor('dm', [tool({ id: '../x' }), tool(), tool()]).length === 1, 'a bad name is not shown, and a name is used once');

const users = files.filter((f) => /^(app|components|lib)\/.*\.tsx?$/.test(f)).filter((f) => /(?:from |import\()['"](@church-tools|@\/components\/ChurchTools|@\/lib\/church-tools\/rooms)['"]/.test(readFileSync(f, 'utf8')));
ok(users.sort().join() === 'app/office/page.tsx,components/ChurchTools.tsx,lib/church-tools/rooms.ts', `only the Office opens it (${users.join(', ')})`);
ok(/const WORKERS[^\n]*=\s*\[[^\]]*\]/.test(readFileSync('app/office/page.tsx', 'utf8')) && !/const WORKERS[^\n]*'ds'/.test(readFileSync('app/office/page.tsx', 'utf8')), 'and the Office is not an Explorer\u2019s');
const server = readFileSync('examples/church-tools/server/index.ts', 'utf8');
ok(/auth\.getUser\(token\)/.test(server) && /if \(!me \|\| !me\.is_approved \|\| me\.suspended_at \|\| !MAY_ASK\.includes\(me\.role\)\) return reply\([^\n]*403\)/.test(server) && !/const MAY_ASK[^\n]*'ds'/.test(server), 'the example server checks who is asking, for itself');

console.log(bad ? `\n${bad} failed.` : '\nALL OK');
process.exit(bad ? 1 : 0);
