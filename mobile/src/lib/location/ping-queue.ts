import { File, Paths } from 'expo-file-system';

import { sendPings } from '@/lib/api/endpoints';
import { toApiError } from '@/lib/api/errors';
import type { Ping } from '@/types/api';

/**
 * Pings taken without network wait here and go up later, oldest first, in batches of 50 (the server's limit). The
 * server files a late ping under the day it was taken on, even after check-out, so the admin's route has no gap.
 * Kept in a file in the app's private storage: a day of pings is more than the keystore holds.
 */
const BATCH = 50;
/** Over 2 days of pings at the default 3 minutes. Older ones go first when it is full. */
const MAX_ITEMS = 1000;
/** The server only takes pings for a day closed in the last 24 hours; older ones are useless. */
const MAX_AGE_MS = 26 * 3_600_000;

const file = () => new File(Paths.document, 'ping-queue.json');

async function read(): Promise<Ping[]> {
  try {
    const f = file();
    if (!f.exists) return [];
    const items = JSON.parse(await f.text()) as Ping[];
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

function write(items: Ping[]) {
  const f = file();
  if (!items.length) {
    if (f.exists) f.delete();
    return;
  }
  if (!f.exists) f.create();
  f.write(JSON.stringify(items));
}

const fresh = (items: Ping[]) => items.filter((p) => Date.now() - Date.parse(p.captured_at) < MAX_AGE_MS);

// One flush at a time: the location task and the background task can wake together.
let running: Promise<FlushResult> | null = null;

export type FlushResult = { sent: number; left: number; stop: boolean };

/** Adds pings to the end of the queue. */
export async function queuePings(pings: Ping[]) {
  if (running) await running.catch(() => undefined);
  write(fresh([...(await read()), ...pings]).slice(-MAX_ITEMS));
}

/**
 * Sends what is queued. Stops at the first network error and keeps the rest for next time. `stop` is true when the
 * server says this phone should stop tracking (signed out, device no longer approved).
 */
export function flushPings(): Promise<FlushResult> {
  running ??= (async () => {
    let items = fresh(await read());
    let sent = 0;
    try {
      while (items.length) {
        const batch = items.slice(0, BATCH);
        try {
          sent += (await sendPings(batch)).accepted;
        } catch (e) {
          const err = toApiError(e);
          if (err.code === 'NETWORK_ERROR' || (err.status ?? 0) >= 500 || err.code === 'RATE_LIMITED') break;
          if (err.code === 'UNAUTHORIZED' || err.code === 'DEVICE_NOT_APPROVED' || err.code === 'DEVICE_COMPROMISED') {
            items = [];
            return { sent, left: 0, stop: true };
          }
          // NOT_CHECKED_IN (pings from no open day) or a rejected batch: these pings can never be saved.
        }
        items = items.slice(batch.length);
      }
      return { sent, left: items.length, stop: false };
    } finally {
      write(items);
    }
  })().finally(() => {
    running = null;
  });
  return running;
}

/** Pings still waiting to be sent. */
export async function queuedPingCount() {
  return fresh(await read()).length;
}

export function clearPingQueue() {
  write([]);
}
