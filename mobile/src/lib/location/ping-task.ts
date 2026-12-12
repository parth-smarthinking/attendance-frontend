import * as BackgroundTask from 'expo-background-task';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import * as TaskManager from 'expo-task-manager';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

import { batteryPct } from '@/lib/device/battery';
import { isDevSimulator } from '@/lib/device/integrity';
import { clearPingQueue, flushPings, queuePings } from '@/lib/location/ping-queue';
import { DEFAULT_CHANNEL_ID } from '@/lib/notifications/push';
import { useAuthStore } from '@/stores/auth-store';
import type { Ping, Today } from '@/types/api';

/**
 * PING-01: while checked in, the app sends its location every `ping_interval_min` (15) minutes, in the background
 * too. Started at check-in, stopped at check-out or when the server says there is no open shift.
 *
 * Two things keep it going when the employee is not using the app:
 * - The location task (a foreground service on Android, with its notification) delivers fixes even with the app
 *   swiped away.
 * - A backup system task (WorkManager on Android, BGTaskScheduler on iOS) runs about every 15 minutes, also after the
 *   phone restarts. It sends a ping if the location task has gone quiet and tries to restart it.
 * Every ping goes into a queue on the phone first, so pings taken without network are sent once it is back.
 *
 * This module must be imported at startup (src/app/_layout.tsx) so both tasks exist when the OS wakes the app.
 */
export const PING_TASK = 'attendance-location-ping';
export const HEARTBEAT_TASK = 'attendance-ping-heartbeat';

const LAST_KEY = 'ping.last_at';
const INTERVAL_KEY = 'ping.interval_min';
/** Set while checked in, so the backup task knows whether to ping after a restart. */
const ACTIVE_KEY = 'ping.active';
const REMIND_KEY = 'ping.off_reminded_at';
/** The "Turn on location" notification; replaced, never stacked. */
const OFF_NOTICE = 'location-off';

const intervalMs = async () => Number((await SecureStore.getItemAsync(INTERVAL_KEY)) ?? 3) * 60_000;
const lastAt = async () => Number((await SecureStore.getItemAsync(LAST_KEY)) ?? 0);

/** Location can be read: allowed for this app (precise) and switched on in the phone. */
export async function locationUsable() {
  const perm = await Location.getForegroundPermissionsAsync().catch(() => null);
  if (perm?.status !== 'granted' || perm.android?.accuracy === 'coarse') return false;
  return Location.hasServicesEnabledAsync().catch(() => true);
}

async function remindLocationOff() {
  // Once per reading interval, so it keeps coming back without ringing every few seconds.
  const last = Number((await SecureStore.getItemAsync(REMIND_KEY)) ?? 0);
  if (Date.now() - last < (await intervalMs()) - 10_000) return;
  await SecureStore.setItemAsync(REMIND_KEY, String(Date.now()));
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(DEFAULT_CHANNEL_ID, { name: 'Attendance', importance: AndroidImportance.HIGH }).catch(() => undefined);
  }
  await Notifications.scheduleNotificationAsync({
    identifier: OFF_NOTICE,
    content: {
      title: 'Turn on location',
      body: 'You are checked in. Location is off, and your admin can see that. Tap to turn it on.',
      sticky: true,
      autoDismiss: false,
      data: { type: 'LOCATION_OFF' },
    },
    trigger: Platform.OS === 'android' ? { channelId: DEFAULT_CHANNEL_ID } : null,
  }).catch(() => undefined);
}

async function clearLocationReminder() {
  if (!(await SecureStore.getItemAsync(REMIND_KEY))) return;
  await SecureStore.deleteItemAsync(REMIND_KEY).catch(() => undefined);
  await Notifications.dismissNotificationAsync(OFF_NOTICE).catch(() => undefined);
}

/**
 * While checked in with location off: a "location off" mark is stored at every reading interval (sent now, or
 * later without network) and the "Turn on location" notification keeps coming back. Clears it once location is on.
 * The phone gives no position while location is off, so a mark has the time only.
 */
export async function checkLocationOff() {
  if (!(await SecureStore.getItemAsync(ACTIVE_KEY))) return clearLocationReminder();
  if (await locationUsable()) return clearLocationReminder();
  await remindLocationOff();
  if (Date.now() - (await lastAt()) >= (await intervalMs()) - 30_000) {
    // Off in the phone, not allowed for the app, or only approximate: no usable position either way.
    await record({ is_mocked: false, location_enabled: false, captured_at: new Date().toISOString() });
  }
}

async function stop() {
  await clearLocationReminder();
  // Forget the last ping so the next check-in (or the next person on this phone) pings straight away.
  await SecureStore.deleteItemAsync(LAST_KEY).catch(() => undefined);
  await SecureStore.deleteItemAsync(ACTIVE_KEY).catch(() => undefined);
  try {
    if (await Location.hasStartedLocationUpdatesAsync(PING_TASK)) await Location.stopLocationUpdatesAsync(PING_TASK);
  } catch {
    // not running
  }
  try {
    if (await TaskManager.isTaskRegisteredAsync(HEARTBEAT_TASK)) await BackgroundTask.unregisterTaskAsync(HEARTBEAT_TASK);
  } catch {
    // not registered
  }
}

/** Queue one ping and send everything queued. Woken in the background, the session is loaded first. */
async function record(ping: Ping) {
  await SecureStore.setItemAsync(LAST_KEY, String(Date.now()));
  await queuePings([{ ...ping, battery_pct: ping.battery_pct ?? (await batteryPct()) }]);
  await useAuthStore.getState().hydrate();
  if (!useAuthStore.getState().accessToken) return stop();
  const res = await flushPings();
  if (res.stop) {
    clearPingQueue();
    await stop();
  }
}

const fromFix = (loc: Location.LocationObject): Ping => ({
  lat: loc.coords.latitude,
  lng: loc.coords.longitude,
  accuracy_m: Math.round((loc.coords.accuracy ?? 999) * 100) / 100,
  is_mocked: isDevSimulator ? false : !!loc.mocked,
  location_enabled: true,
  captured_at: new Date(loc.timestamp).toISOString(),
});

TaskManager.defineTask<{ locations: Location.LocationObject[] }>(PING_TASK, async ({ data, error }) => {
  if (error || !data?.locations?.length) return;
  const loc = data.locations[data.locations.length - 1];
  // The OS may deliver locations more often than asked (iOS ignores timeInterval): keep to the interval.
  if (Date.now() - (await lastAt()) < (await intervalMs()) - 30_000) return;
  await record(fromFix(loc)).catch(() => undefined);
});

/** Backup: runs every ~15 min while checked in, even after the app was closed or the phone restarted. */
TaskManager.defineTask(HEARTBEAT_TASK, async () => {
  try {
    if (!(await SecureStore.getItemAsync(ACTIVE_KEY))) return BackgroundTask.BackgroundTaskResult.Success;
    const interval = await intervalMs();
    if (!(await locationUsable())) {
      await checkLocationOff();
    } else if (Date.now() - (await lastAt()) >= interval - 60_000) {
      await clearLocationReminder();
      // The location task has gone quiet (stopped by the phone, or the phone restarted): ping from here.
      const fix =
        (await Location.getLastKnownPositionAsync({ maxAge: interval }).catch(() => null)) ??
        (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }).catch(() => null));
      if (fix) await record(fromFix(fix));
      // Bring the regular updates back. Android may refuse while the app is in the background; the next app
      // open restarts them then.
      if (await SecureStore.getItemAsync(ACTIVE_KEY)) await startUpdates(interval / 60_000).catch(() => undefined);
    } else {
      await flushPings(); // send anything left over from a network gap
    }
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

async function startUpdates(intervalMin: number) {
  if (await Location.hasStartedLocationUpdatesAsync(PING_TASK)) return;
  await Location.startLocationUpdatesAsync(PING_TASK, {
    accuracy: Location.Accuracy.Balanced,
    timeInterval: intervalMin * 60_000,
    distanceInterval: 0,
    pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: 'You are checked in',
      notificationBody: `Your location is recorded every ${intervalMin} minutes until you check out, also without internet.`,
      notificationColor: '#2864C5',
      killServiceOnDestroy: false,
    },
  });
}

let askedBackground = false;

async function start(intervalMin: number) {
  await SecureStore.setItemAsync(INTERVAL_KEY, String(intervalMin));
  await SecureStore.setItemAsync(ACTIVE_KEY, '1');
  if (!(await TaskManager.isTaskRegisteredAsync(HEARTBEAT_TASK))) {
    await BackgroundTask.registerTaskAsync(HEARTBEAT_TASK, { minimumInterval: Math.max(15, intervalMin) }).catch(() => undefined);
  }
  const fg = await Location.getForegroundPermissionsAsync();
  if (fg.status !== 'granted') return;
  // "Allow all the time" lets pings continue with the app closed; without it they still run while it is open.
  const bg = await Location.getBackgroundPermissionsAsync();
  // Ask once per app run: on Android the request opens a Settings page.
  if (bg.status !== 'granted' && bg.canAskAgain && !askedBackground) {
    askedBackground = true;
    await Location.requestBackgroundPermissionsAsync();
  }
  await startUpdates(intervalMin);
}

/**
 * Keeps the ping task in step with today's state. Mounted on the tabs layout, so opening the app on any tab while
 * checked in restarts pings that the phone stopped, and sends pings queued without network.
 */
export function usePingTracking(today: Today | undefined) {
  const checkedIn = today?.state === 'CHECKED_IN';
  const interval = today?.limits.ping_interval_min ?? 3;
  const loaded = !!today;
  useEffect(() => {
    if (!loaded) return;
    (checkedIn ? start(interval) : stop()).catch((e) => console.warn('Location ping setup failed', e));
    void flushPings().catch(() => undefined);
  }, [loaded, checkedIn, interval]);
  // Back to the front: restart a stopped service and send what was queued. While the app is alive (open or in the
  // background), check every 30 s whether location was turned off.
  useEffect(() => {
    if (!loaded || !checkedIn) return;
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        start(interval).catch(() => undefined);
        void flushPings().catch(() => undefined);
      }
    });
    const tick = setInterval(() => void checkLocationOff().catch(() => undefined), 30_000);
    return () => {
      sub.remove();
      clearInterval(tick);
    };
  }, [loaded, checkedIn, interval]);
}

export const stopPings = stop;
