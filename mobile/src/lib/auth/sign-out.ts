import { router } from 'expo-router';

import { logout } from '@/lib/api/endpoints';
import { useOfflineQueue } from '@/lib/attendance/offline-queue';
import { queryClient } from '@/lib/api/query-client';
import { stopPings } from '@/lib/location/ping-task';
import { useAuthStore } from '@/stores/auth-store';

/** AUTH-07: revoke the refresh token on the server, forget the session here, back to sign-in. */
export async function signOut() {
  const { refreshToken } = useAuthStore.getState();
  if (refreshToken) await logout(refreshToken).catch(() => undefined);
  await stopPings();
  // Unsent offline punches belong to this employee: never send them under the next sign-in.
  await useOfflineQueue.getState().clear();
  await useAuthStore.getState().signOut();
  queryClient.clear();
  router.replace('/phone');
}
