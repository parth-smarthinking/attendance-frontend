import * as LocalAuthentication from 'expo-local-authentication';
import { router } from 'expo-router';
import { Fingerprint, ShieldCheck } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Logo, Txt } from '@/components/ui';
import { env } from '@/config/env';
import { colors } from '@/constants/theme';
import { getMe, getMobileConfig } from '@/lib/api/endpoints';
import { toApiError } from '@/lib/api/errors';
import { keys, restoreToday } from '@/lib/api/queries';
import { queryClient } from '@/lib/api/query-client';
import { nextRoute } from '@/lib/auth/next-route';
import { checkIntegrity, isOlderVersion } from '@/lib/device/integrity';
import { useAuthStore } from '@/stores/auth-store';

type Step = 'device' | 'version' | 'account' | 'unlock';
const LABELS: Record<Step, string> = {
  device: 'Checking this device',
  version: 'Checking app version',
  account: 'Loading your account',
  unlock: 'Unlock to continue',
};

/** AUTH-08: fingerprint / face unlock of the stored session, when the employee turned it on in Profile. */
async function biometricUnlock() {
  const { biometric, unlocked } = useAuthStore.getState();
  if (!biometric || unlocked) return true;
  if (!(await LocalAuthentication.hasHardwareAsync()) || !(await LocalAuthentication.isEnrolledAsync())) return true;
  const res = await LocalAuthentication.authenticateAsync({ promptMessage: 'Unlock Attendance', cancelLabel: 'Cancel' });
  if (res.success) useAuthStore.getState().setUnlocked();
  return res.success;
}

/** M1: Splash / integrity check (emulator, root, app version), then the first screen this user needs. */
export default function SplashScreen() {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<Step>('device');
  const [locked, setLocked] = useState(false);

  const run = useCallback(async () => {
    const { isRooted, isEmulator } = checkIntegrity();
    if (isRooted || isEmulator) return router.replace({ pathname: '/blocked', params: { reason: 'compromised' } });

    setStep('version');
    await useAuthStore.getState().hydrate();
    try {
      const config = await getMobileConfig();
      if (isOlderVersion(env.appVersion, config.min_app_version))
        return router.replace({ pathname: '/blocked', params: { reason: 'update', min: config.min_app_version } });
    } catch {
      // Offline: the server checks the version again on every punch.
    }

    if (!useAuthStore.getState().accessToken) return router.replace('/phone');

    setStep('unlock');
    if (!(await biometricUnlock())) return setLocked(true);

    setStep('account');
    try {
      const me = await getMe();
      useAuthStore.getState().setMe(me);
      queryClient.setQueryData(keys.me, me);
      router.replace(await nextRoute(me));
    } catch (e) {
      const err = toApiError(e);
      if (err.code === 'APP_UPDATE_REQUIRED') return router.replace({ pathname: '/blocked', params: { reason: 'update' } });
      // No internet: open Home with what we have, so a checked-in employee's location readings go on.
      if (err.code === 'NETWORK_ERROR' && useAuthStore.getState().accessToken) {
        await restoreToday();
        return router.replace('/home');
      }
      await useAuthStore.getState().signOut();
      router.replace('/phone');
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => void run(), 0);
    return () => clearTimeout(t);
  }, [run]);

  return (
    <View style={[styles.page, { paddingTop: insets.top, paddingBottom: insets.bottom + 32 }]}>
      <View style={styles.center}>
        <Logo tagline="Attendance" size={52} />
      </View>
      {locked ? (
        <View style={{ alignItems: 'center', gap: 12, alignSelf: 'stretch', paddingHorizontal: 24 }}>
          <Txt size={13.5} color={colors.muted}>
            The app is locked.
          </Txt>
          <Button title="Unlock" size="lg" icon={<Fingerprint size={18} color="#fff" />} onPress={() => {
            setLocked(false);
            setStep('device');
            void run();
          }} style={{ alignSelf: 'stretch' }} />
        </View>
      ) : (
        <View style={{ alignItems: 'center', gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {step === 'unlock' ? <ShieldCheck size={18} color={colors.primary} /> : <ActivityIndicator size="small" color={colors.primary} />}
            <Txt size={13.5} color={colors.muted}>
              {LABELS[step]}…
            </Txt>
          </View>
          <Txt size={11.5} color={colors.subtle}>
            Version {env.appVersion}
          </Txt>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.porcelain, alignItems: 'center' },
  center: { flex: 1, justifyContent: 'center' },
});
