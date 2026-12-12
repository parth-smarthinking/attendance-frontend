import * as Location from 'expo-location';
import { useSegments } from 'expo-router';
import { LocateOff, MapPinOff } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, Modal, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Txt } from '@/components/ui';
import { colors } from '@/constants/theme';
import { sendClientEvent } from '@/lib/api/endpoints';
import { checkLocationOff } from '@/lib/location/ping-task';
import { useAuthStore } from '@/stores/auth-store';

type Block = 'off' | 'denied' | 'approximate' | null;

/** Screens that work without location: signing in, the first permission screen, the splash and blocked pages. */
const FREE = new Set(['(auth)', '(gate)', 'blocked']);

async function blockOf(): Promise<Block> {
  const perm = await Location.getForegroundPermissionsAsync().catch(() => null);
  if (perm && perm.status !== 'granted') return 'denied';
  if (perm?.android?.accuracy === 'coarse') return 'approximate';
  return (await Location.hasServicesEnabledAsync().catch(() => true)) ? null : 'off';
}

/** While a system box we opened is up (and just after), the app "coming back" is that box closing, not the user. */
let promptingUntil = 0;

/** Android's "Turn on location" box. */
async function askToTurnOn() {
  promptingUntil = Number.POSITIVE_INFINITY;
  try {
    if (Platform.OS !== 'android') await Linking.openSettings();
    else await Location.enableNetworkProviderAsync().catch(() => undefined);
  } finally {
    promptingUntil = Date.now() + 2_000;
  }
}

/**
 * The app does not work while location is off: this covers every screen of a signed-in employee until location is
 * on, allowed and precise. It brings up Android's "Turn on location" box when it appears and each time the user comes
 * back to the app (not when that box itself closes: saying "No thanks" leaves the lock screen up), and re-checks every
 * few seconds.
 */
export function LocationLock() {
  const signedIn = useAuthStore((s) => !!s.accessToken);
  const segment = useSegments()[0];
  const active = signedIn && !!segment && !FREE.has(segment);
  const [block, setBlock] = useState<Block>(null);
  const asked = useRef(false);

  const check = useCallback(async (prompt: boolean) => {
    const b = await blockOf();
    setBlock(b);
    if (!b) {
      asked.current = false;
      return;
    }
    // Store the "location off" mark and the reminder right away (when checked in).
    void checkLocationOff().catch(() => undefined);
    if (b === 'off' && prompt && !asked.current) {
      asked.current = true;
      sendClientEvent({ event: 'LOCATION_OFF', attempt_type: 'CHECK_IN', device_time: new Date().toISOString() }).catch(() => undefined);
      await askToTurnOn();
      setBlock(await blockOf());
    }
  }, []);

  useEffect(() => {
    if (!active) return;
    const first = setTimeout(() => void check(true), 0);
    const tick = setInterval(() => void check(false), 3_000);
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active' || Date.now() < promptingUntil) return;
      asked.current = false; // the user came back to the app: ask again
      void check(true);
    });
    return () => {
      clearTimeout(first);
      clearInterval(tick);
      sub.remove();
    };
  }, [active, check]);

  async function fix() {
    if (block === 'off') await askToTurnOn();
    else if (block === 'denied') {
      const res = await Location.requestForegroundPermissionsAsync().catch(() => null);
      if (!res || (res.status !== 'granted' && !res.canAskAgain)) await Linking.openSettings();
    } else await Linking.openSettings();
    void check(false);
  }

  // `block` may be stale from before signing out: only shown while active.
  if (!active || !block) return null;
  const text = {
    off: { title: 'Turn on location', body: 'This app works only with location on. Turn it on to continue.', button: 'Turn on location' },
    denied: { title: 'Allow location', body: 'This app works only when it may use your location. Choose "Allow all the time" or "While using the app".', button: 'Allow location' },
    approximate: { title: 'Use precise location', body: 'Approximate location can be kilometres off. In Settings → Location, turn on "Use precise location".', button: 'Open settings' },
  }[block];

  return (
    <Modal visible animationType="fade" statusBarTranslucent onRequestClose={() => undefined}>
      <SafeAreaView style={styles.page}>
        <View style={styles.center}>
          <View style={styles.icon}>{block === 'off' ? <LocateOff size={44} color={colors.danger} /> : <MapPinOff size={44} color={colors.danger} />}</View>
          <Txt size={24} weight="semibold" style={styles.title}>
            {text.title}
          </Txt>
          <Txt size={14} color={colors.muted} style={styles.text}>
            {text.body}
          </Txt>
          <Txt size={13} color={colors.muted} style={[styles.text, { marginTop: 14 }]}>
            While you are checked in, your admin is told when location is off.
          </Txt>
        </View>
        <Button title={text.button} size="lg" onPress={() => void fix()} />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.porcelain, padding: 24 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  icon: { width: 100, height: 100, borderRadius: 50, backgroundColor: colors.dangerSoft, alignItems: 'center', justifyContent: 'center' },
  title: { marginTop: 24, textAlign: 'center', letterSpacing: -0.4 },
  text: { marginTop: 8, textAlign: 'center', maxWidth: 330 },
});
