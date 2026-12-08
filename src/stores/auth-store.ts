import { create } from 'zustand';

import { tokenStorage } from '@/lib/storage/secure-store';
import type { AuthUser, DeviceStatus } from '@/types/api';

interface AuthState {
  hydrated: boolean;
  accessToken: string | null;
  refreshToken: string | null;
  user: AuthUser | null;
  deviceStatus: DeviceStatus | null;
  deviceUid: string | null;
  hydrate: () => Promise<void>;
  setTokens: (accessToken: string, refreshToken: string) => Promise<void>;
  setSession: (user: AuthUser, deviceStatus: DeviceStatus) => void;
  setDeviceUid: (uid: string) => void;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  hydrated: false,
  accessToken: null,
  refreshToken: null,
  user: null,
  deviceStatus: null,
  deviceUid: null,
  hydrate: async () => {
    const { accessToken, refreshToken } = await tokenStorage.get();
    set({ accessToken, refreshToken, hydrated: true });
  },
  setTokens: async (accessToken, refreshToken) => {
    await tokenStorage.set(accessToken, refreshToken);
    set({ accessToken, refreshToken });
  },
  setSession: (user, deviceStatus) => set({ user, deviceStatus }),
  setDeviceUid: (deviceUid) => set({ deviceUid }),
  signOut: async () => {
    await tokenStorage.clear();
    set({ accessToken: null, refreshToken: null, user: null, deviceStatus: null });
  },
}));
