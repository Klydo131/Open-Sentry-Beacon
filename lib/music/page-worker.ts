// The page reader's own thread, so that the screen keeps moving while a page
// is read. It is given a picture as grey levels and answers with what it saw.
// It asks for nothing and sends nothing anywhere else.

import { openNet, type Net } from '@/lib/music/page-net';
import { PAGE_NET } from '@/lib/music/page-net-numbers';
import { darkness, readPage, type PageReading } from '@/lib/music/page-read';

export interface PageAsk { width: number; height: number; grey: Uint8Array }
export type PageAnswer = { done: number } | { read: PageReading | null } | { failed: true };

const here = self as unknown as { onmessage: ((e: MessageEvent<PageAsk>) => void) | null; postMessage(m: PageAnswer): void };
let net: Net | null = null;

here.onmessage = async ({ data }) => {
  try {
    net ??= openNet(PAGE_NET);
    const read = await readPage(net, darkness(data.grey, data.width, data.height), async (done) => here.postMessage({ done }));
    here.postMessage({ read });
  } catch {
    here.postMessage({ failed: true });
  }
};
