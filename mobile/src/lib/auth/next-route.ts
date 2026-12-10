import * as Location from 'expo-location';

import type { Me } from '@/types/api';

/** After sign-in or at launch: the first screen this employee still needs (M4 device, M5 consent + location, M6 home). */
export async function nextRoute(me: Me): Promise<'/device-pending' | '/location-permission' | '/home'> {
  if (me.device_status !== 'APPROVED') return '/device-pending';
  const perm = await Location.getForegroundPermissionsAsync().catch(() => null);
  if (!me.privacy_consent.accepted_at || perm?.status !== 'granted') return '/location-permission';
  return '/home';
}
