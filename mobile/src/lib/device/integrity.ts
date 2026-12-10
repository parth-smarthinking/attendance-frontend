import * as Device from 'expo-device';
import JailMonkey from 'jail-monkey';
import { Platform } from 'react-native';

import { env } from '@/config/env';
import type { DeviceInfo } from '@/types/api';

import { getDeviceUid } from './device-id';

/**
 * Development builds running on a simulator or emulator. The server blocks emulators and rooted phones for good
 * (DEV-04, DEVICE_COMPROMISED), so a debug build on the simulator reports itself as a normal phone to let the team
 * test punches. Release builds always report the truth.
 */
export const isDevSimulator = __DEV__ && !Device.isDevice;

export type Integrity = { isRooted: boolean; isEmulator: boolean };

/** M1 integrity check: root / jailbreak and emulator. */
export function checkIntegrity(): Integrity {
  if (isDevSimulator) return { isRooted: false, isEmulator: false };
  let isRooted = false;
  try {
    isRooted = JailMonkey.isJailBroken();
  } catch {
    isRooted = false;
  }
  return { isRooted, isEmulator: !Device.isDevice };
}

let cached: DeviceInfo | null = null;

/** The device block sent with POST /auth/otp/verify (DEV-01). */
export async function getDeviceInfo(): Promise<DeviceInfo> {
  if (cached) return cached;
  const { isRooted, isEmulator } = checkIntegrity();
  cached = {
    device_uid: await getDeviceUid(),
    platform: Platform.OS === 'ios' ? 'IOS' : 'ANDROID',
    model: (Device.modelName ?? undefined)?.slice(0, 100),
    os_version: (Device.osVersion ?? undefined)?.slice(0, 30),
    app_version: env.appVersion,
    is_rooted: isRooted,
    is_emulator: isEmulator,
  };
  return cached;
}

/** 'x.y.z' compare: true when `version` is older than `min`. */
export function isOlderVersion(version: string, min: string) {
  const a = version.split('.').map((n) => parseInt(n, 10) || 0);
  const b = min.split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) < (b[i] ?? 0);
  }
  return false;
}
