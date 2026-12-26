import { Directory, Paths } from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';

/**
 * Earlier versions saved check-ins and check-outs made without internet and sent them later. Attendance now needs a live
 * connection, so anything such a version left on the phone (with its selfies) is removed.
 */
export async function removeOfflinePunches() {
  try {
    await SecureStore.deleteItemAsync('offline.punch_queue');
    const selfies = new Directory(Paths.document, 'offline-selfies');
    if (selfies.exists) selfies.delete();
  } catch {
    // tried again the next time the app opens
  }
}
