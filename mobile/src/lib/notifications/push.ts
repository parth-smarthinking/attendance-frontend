import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { api } from '@/lib/api/client';
import { useAuthStore } from '@/stores/auth-store';

/** Must match the backend's FCM android.notification.channel_id. */
export const DEFAULT_CHANNEL_ID = 'default';

// Show pushes that arrive while the app is open, too.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let lastSent: string | null = null;

async function sendToken(token: string) {
  if (token === lastSent) return;
  await api.patch('/me/device/push-token', { push_token: token });
  lastSent = token;
}

/**
 * Asks for notification permission and gives this phone's Firebase (FCM) token to the backend, which pushes
 * missed check-out reminders, leave / correction / overtime decisions and alerts through Firebase.
 *
 * Android only for now: on iOS the native token is an APNs token, which needs an Apple push key in Firebase first.
 * Needs a development build (remote push is not available in Expo Go). Errors are swallowed: push is optional.
 */
async function register(): Promise<void> {
  if (Platform.OS !== 'android' || !Device.isDevice) return;
  // Android 13+: the permission prompt only appears once a channel exists.
  await Notifications.setNotificationChannelAsync(DEFAULT_CHANNEL_ID, {
    name: 'Attendance',
    importance: AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
  });
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== 'granted') return;
  const token = await Notifications.getDevicePushTokenAsync();
  if (typeof token.data === 'string') await sendToken(token.data);
}

/** Mount once inside the signed-in part of the app. */
export function usePushRegistration() {
  const signedIn = useAuthStore((s) => !!s.accessToken);
  const approved = useAuthStore((s) => s.deviceStatus === 'APPROVED');

  useEffect(() => {
    if (!signedIn || !approved) {
      lastSent = null;
      return;
    }
    register().catch((err) => console.warn('Push registration failed', err));
    // FCM can rotate the token; keep the backend current.
    const rotated = Notifications.addPushTokenListener((token) => {
      if (typeof token.data === 'string') sendToken(token.data).catch(() => undefined);
    });
    return () => rotated.remove();
  }, [signedIn, approved]);
}
