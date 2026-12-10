import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

import { getDeviceUid } from '@/lib/device/device-id';
import { tokenStorage } from '@/lib/storage/secure-store';
import type { AuthUser, DeviceStatus, Me } from '@/types/api';

const BIOMETRIC_KEY = 'settings.biometric_unlock';

interface AuthState {
  hydrated: boolean;
  accessToken: string | null;
  refreshToken: string | null;
  deviceUid: string | null;
  user: AuthUser | null;
  me: Me | null;
  deviceStatus: DeviceStatus | null;
  /** AUTH-08: unlock the stored session with fingerprint / face. */
  biometric: boolean;
  /** Set once the biometric prompt has passed in this app run. */
  unlocked: boolean;
  hydrate: () => Promise<void>;
  setTokens: (accessToken: string, refreshToken: string) => Promise<void>;
  setSession: (user: AuthUser, deviceStatus: DeviceStatus) => void;
  setMe: (me: Me) => void;
  setBiometric: (on: boolean) => Promise<void>;
  setUnlocked: () => void;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  hydrated: false,
  accessToken: null,
  refreshToken: null,
  deviceUid: null,
  user: null,
  me: null,
  deviceStatus: null,
  biometric: false,
  unlocked: false,
  hydrate: async () => {
    if (get().hydrated) return;
    const [{ accessToken, refreshToken }, deviceUid, biometric] = await Promise.all([
      tokenStorage.get(),
      getDeviceUid(),
      SecureStore.getItemAsync(BIOMETRIC_KEY),
    ]);
    set({ accessToken, refreshToken, deviceUid, biometric: biometric === '1', hydrated: true });
  },
  setTokens: async (accessToken, refreshToken) => {
    await tokenStorage.set(accessToken, refreshToken);
    set({ accessToken, refreshToken });
  },
  setSession: (user, deviceStatus) => set({ user, deviceStatus, unlocked: true }),
  setMe: (me) =>
    set({ me, deviceStatus: me.device_status, user: { id: me.id, full_name: me.full_name, employee_code: me.employee_code, role: me.role } }),
  setBiometric: async (on) => {
    await SecureStore.setItemAsync(BIOMETRIC_KEY, on ? '1' : '0');
    set({ biometric: on });
  },
  setUnlocked: () => set({ unlocked: true }),
  signOut: async () => {
    await tokenStorage.clear();
    set({ accessToken: null, refreshToken: null, user: null, me: null, deviceStatus: null, unlocked: false });
  },
}));
