// The names of the study rooms kept on this device, and how to delete them all.
//
// Its own file, with no imports, because lib/live/kept.ts calls it at sign-out
// from every screen in the app, and the study room's own sources bring the
// editor's libraries with them (lib/study/local-source.ts).

const PREFIX = 'beacon-study';
/** The names made on this device, so signing out can find every one. */
const REGISTRY = 'beacon.study-local';

export function localRoomName(ownerId: string, workspaceId: string): string {
  return `${PREFIX}:${ownerId}:${workspaceId}`;
}

export function rememberLocalRoom(name: string) {
  try {
    const list = JSON.parse(localStorage.getItem(REGISTRY) || '[]') as string[];
    if (!list.includes(name)) localStorage.setItem(REGISTRY, JSON.stringify([...list, name]));
  } catch {
    // Storage refused: the database is still found by its prefix where the
    // browser can list databases.
  }
}

/**
 * Every room this device may hold. A browser that cannot list its databases
 * answers from the names remembered above.
 */
async function everyRoom(): Promise<Set<string>> {
  const names = new Set<string>();
  try {
    for (const n of JSON.parse(localStorage.getItem(REGISTRY) || '[]') as string[]) names.add(n);
  } catch { /* nothing remembered */ }
  try {
    const listed = await (indexedDB as IDBFactory & { databases?: () => Promise<Array<{ name?: string }>> }).databases?.();
    for (const d of listed ?? []) if (d.name?.startsWith(`${PREFIX}:`)) names.add(d.name);
  } catch { /* this browser cannot list them; the registry above is what there is */ }
  return names;
}

/**
 * Delete these rooms, and wait until they are gone. Every tab closes its own
 * connection when it is asked to (lib/study/local-source.ts), so this is quick;
 * a tab too old to know that is waited for a moment and no longer. Answers the
 * names NOT known to be gone, which stay on the list and are tried again.
 */
async function deleteRooms(names: string[]): Promise<string[]> {
  const gone = await Promise.all(names.map((name) => new Promise<boolean>((resolve) => {
    const req = indexedDB.deleteDatabase(name);
    const late = setTimeout(() => resolve(false), 3000);
    const end = (done: boolean) => { clearTimeout(late); resolve(done); };
    req.onsuccess = () => end(true);
    req.onerror = () => end(false);
  })));
  return names.filter((_, i) => !gone[i]);
}

function keepList(names: string[]) {
  try {
    if (names.length) localStorage.setItem(REGISTRY, JSON.stringify(names));
    else localStorage.removeItem(REGISTRY);
  } catch { /* tried again next time */ }
}

/** Delete every study room this device holds. Called when somebody signs out. */
export async function forgetEveryLocalRoom(): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  keepList(await deleteRooms([...await everyRoom()]));
}

/**
 * A different person is using this device: the last person's rooms go, as
 * their kept screens do (lib/live/kept.ts), even if they never signed out.
 */
export async function forgetOtherPeoplesRooms(ownerId: string): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  const mine = `${PREFIX}:${ownerId}:`;
  const names = [...await everyRoom()];
  const left = await deleteRooms(names.filter((n) => !n.startsWith(mine) && !n.endsWith(':probe:probe')));
  keepList([...names.filter((n) => n.startsWith(mine)), ...left]);
}
