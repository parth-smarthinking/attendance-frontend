import { Directory, File, Paths } from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

import { syncPunches, type UploadFile } from '@/lib/api/endpoints';
import { ApiError, toApiError } from '@/lib/api/errors';
import { refreshAttendance } from '@/lib/api/queries';
import type { PunchFix } from '@/types/api';

/**
 * OFF-01..04: with no internet, a check-in / check-out is saved on the phone with its GPS fix and selfie, then sent
 * to POST /attendance/sync when the phone is back online. The punch details live in the encrypted keystore
 * (SecureStore); the selfie is a file in the app's private documents folder. Breaks are never queued (the server
 * refuses offline breaks).
 */

export type QueuedPunch = PunchFix & { punch_type: 'CHECK_IN' | 'CHECK_OUT'; selfie_path: string };
export type SyncOutcome = { ok: number; failed: { punch_type: string; message: string }[] };

const KEY = 'offline.punch_queue';
const dir = () => new Directory(Paths.document, 'offline-selfies');

async function load(): Promise<QueuedPunch[]> {
  try {
    return JSON.parse((await SecureStore.getItemAsync(KEY)) ?? '[]') as QueuedPunch[];
  } catch {
    return [];
  }
}

async function save(items: QueuedPunch[]) {
  await SecureStore.setItemAsync(KEY, JSON.stringify(items));
  useOfflineQueue.setState({ items });
}

function removeFile(path: string) {
  try {
    const f = new File(path);
    if (f.exists) f.delete();
  } catch {
    // already gone
  }
}

type QueueState = {
  items: QueuedPunch[];
  syncing: boolean;
  /** Rejections from the last sync, shown once on Home. */
  lastFailed: SyncOutcome['failed'];
  load: () => Promise<void>;
  add: (type: 'CHECK_IN' | 'CHECK_OUT', fix: PunchFix, selfie: UploadFile) => Promise<void>;
  sync: () => Promise<SyncOutcome | null>;
  clearFailed: () => void;
  clear: () => Promise<void>;
};

export const useOfflineQueue = create<QueueState>((set, get) => ({
  items: [],
  syncing: false,
  lastFailed: [],
  load: async () => set({ items: await load() }),

  add: async (punch_type, fix, selfie) => {
    const d = dir();
    d.create({ intermediates: true, idempotent: true });
    const target = new File(d, `${fix.idempotency_key}.jpg`);
    await new File(selfie.uri).copy(target);
    await save([...get().items, { ...fix, punch_type, selfie_path: target.uri }]);
  },

  sync: async () => {
    const items = get().items;
    if (!items.length || get().syncing) return null;
    set({ syncing: true });
    try {
      const batch = items.slice(0, 20);
      const payload = batch.map(({ selfie_path: _s, ...p }) => p);
      const selfies = batch.map((p) => ({ uri: p.selfie_path, name: 'selfie.jpg', type: 'image/jpeg' }));
      const results = await syncPunches(payload, selfies);
      // Every item got an answer (accepted or refused for good): drop them all from the queue.
      const failed = results.filter((r) => r.error).map((r) => ({ punch_type: batch[r.index]?.punch_type ?? 'PUNCH', message: r.error!.message }));
      batch.forEach((p) => removeFile(p.selfie_path));
      await save(get().items.slice(batch.length));
      set({ lastFailed: failed });
      refreshAttendance();
      return { ok: results.length - failed.length, failed };
    } catch (e) {
      const err = toApiError(e);
      // No connection yet: keep everything for the next try.
      if (err.code === 'NETWORK_ERROR' || (err instanceof ApiError && (err.status ?? 0) >= 500)) return null;
      throw err;
    } finally {
      set({ syncing: false });
    }
  },

  clearFailed: () => set({ lastFailed: [] }),
  clear: async () => {
    get().items.forEach((p) => removeFile(p.selfie_path));
    await save([]);
  },
}));
