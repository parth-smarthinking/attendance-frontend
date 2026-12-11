import * as Location from 'expo-location';
import * as SecureStore from 'expo-secure-store';
import * as TaskManager from 'expo-task-manager';
import { useEffect } from 'react';

import { sendPings } from '@/lib/api/endpoints';
import { toApiError } from '@/lib/api/errors';
import { isDevSimulator } from '@/lib/device/integrity';
import { useAuthStore } from '@/stores/auth-store';
import type { Today } from '@/types/api';

/**
 * PING-01: while checked in, the app sends its location every `ping_interval_min` (15) minutes, in the background
 * too. Started at check-in, stopped at check-out or when the server says there is no open shift.
 * This module must be imported at startup (src/app/_layout.tsx) so the task exists when the OS wakes the app.
 */
export const PING_TASK = 'attendance-location-ping';

const LAST_KEY = 'ping.last_at';
const INTERVAL_KEY = 'ping.interval_min';

async function stop() {
  // Forget the last ping so the next check-in (or the next person on this phone) pings straight away.
  await SecureStore.deleteItemAsync(LAST_KEY).catch(() => undefined);
  try {
    if (await Location.hasStartedLocationUpdatesAsync(PING_TASK)) await Location.stopLocationUpdatesAsync(PING_TASK);
  } catch {
    // not running
  }
}

TaskManager.defineTask<{ locations: Location.LocationObject[] }>(PING_TASK, async ({ data, error }) => {
  if (error || !data?.locations?.length) return;
  const loc = data.locations[data.locations.length - 1];
  const intervalMin = Number((await SecureStore.getItemAsync(INTERVAL_KEY)) ?? 15);
  const last = Number((await SecureStore.getItemAsync(LAST_KEY)) ?? 0);
  // The OS may deliver locations more often than asked (iOS ignores timeInterval): keep to the interval.
  if (Date.now() - last < intervalMin * 60_000 - 30_000) return;
  // Woken in the background with a fresh JS context: load the session first.
  await useAuthStore.getState().hydrate();
  if (!useAuthStore.getState().accessToken) return stop();
  try {
    await sendPings([
      {
        lat: loc.coords.latitude,
        lng: loc.coords.longitude,
        accuracy_m: Math.round((loc.coords.accuracy ?? 999) * 100) / 100,
        is_mocked: isDevSimulator ? false : !!loc.mocked,
        location_enabled: true,
        captured_at: new Date(loc.timestamp).toISOString(),
      },
    ]);
    await SecureStore.setItemAsync(LAST_KEY, String(Date.now()));
  } catch (e) {
    const code = toApiError(e).code;
    if (code === 'NOT_CHECKED_IN' || code === 'UNAUTHORIZED' || code === 'DEVICE_NOT_APPROVED') await stop();
  }
});

let askedBackground = false;

async function start(intervalMin: number) {
  await SecureStore.setItemAsync(INTERVAL_KEY, String(intervalMin));
  if (await Location.hasStartedLocationUpdatesAsync(PING_TASK)) return;
  const fg = await Location.getForegroundPermissionsAsync();
  if (fg.status !== 'granted') return;
  // "Allow all the time" lets pings continue with the app closed; without it they still run while it is open.
  const bg = await Location.getBackgroundPermissionsAsync();
  // Ask once per app run: on Android the request opens a Settings page.
  if (bg.status !== 'granted' && bg.canAskAgain && !askedBackground) {
    askedBackground = true;
    await Location.requestBackgroundPermissionsAsync();
  }
  await Location.startLocationUpdatesAsync(PING_TASK, {
    accuracy: Location.Accuracy.Balanced,
    timeInterval: intervalMin * 60_000,
    distanceInterval: 0,
    pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: 'You are checked in',
      notificationBody: 'Your location is shared every 15 minutes until you check out.',
      notificationColor: '#2864C5',
    },
  });
}

/** Keeps the ping task in step with today's state. Mount on Home. */
export function usePingTracking(today: Today | undefined) {
  const checkedIn = today?.state === 'CHECKED_IN';
  const interval = today?.limits.ping_interval_min ?? 15;
  const loaded = !!today;
  useEffect(() => {
    if (!loaded) return;
    (checkedIn ? start(interval) : stop()).catch((e) => console.warn('Location ping setup failed', e));
  }, [loaded, checkedIn, interval]);
}

export const stopPings = stop;
