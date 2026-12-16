// The relay's shared-secret password (coturn use-auth-secret, and most hosted
// relays): user name "<expiry>:<anything>", password base64(HMAC-SHA1(secret,
// user name)). Pure, so tests/a-call-stays-inside-the-lines.mjs runs it.
// No backslashes in this file: functions are deployed as JSON.

/** Only addresses of the kinds asked for; anything else in the setting is dropped. */
export function addressesFrom(setting: string | undefined, schemes: string[]): string[] {
  return (setting ?? '')
    .split(',')
    .map((u) => u.trim())
    .filter((u) => u.length > 0 && u.length < 300 && schemes.some((s) => u.toLowerCase().startsWith(s)));
}

/** A user name that expires, carrying a random word rather than who is calling. */
export function relayUser(nowMs: number, lifetimeSeconds: number): string {
  return `${Math.floor(nowMs / 1000) + lifetimeSeconds}:${crypto.randomUUID().slice(0, 8)}`;
}

export async function relayPassword(secret: string, username: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(username)));
  let text = '';
  for (const b of mac) text += String.fromCharCode(b);
  return btoa(text);
}
