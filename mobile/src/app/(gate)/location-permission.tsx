import * as Location from 'expo-location';
import { router } from 'expo-router';
import { CircleCheck, LocateFixed, MapPin, ShieldCheck, ShieldX } from 'lucide-react-native';
import { type ReactNode, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { AuthLayout } from '@/components/app/AuthLayout';
import { Button, Card, ErrorText, Txt } from '@/components/ui';
import { colors, radius, shadow } from '@/constants/theme';
import { acceptConsent, sendClientEvent } from '@/lib/api/endpoints';
import { errorMessage } from '@/lib/api/errors';
import { useAuthStore } from '@/stores/auth-store';

/** M5: why location is needed, privacy consent, Allow, and a link to Settings if it was denied. */
export default function LocationPermissionScreen() {
  const policyUrl = useAuthStore((s) => s.me?.app.privacy_policy_url ?? null);
  const consented = useAuthStore((s) => !!s.me?.privacy_consent.accepted_at);
  const [state, setState] = useState<'idle' | 'asking' | 'denied'>('idle');
  const [error, setError] = useState<string | null>(null);

  async function allow() {
    setState('asking');
    setError(null);
    try {
      // Continuing here accepts the privacy policy (location and selfie use), recorded on the server.
      if (!consented) await acceptConsent();
      const res = await Location.requestForegroundPermissionsAsync();
      if (res.status === 'granted') return router.replace('/home');
      setState('denied');
      sendClientEvent({ event: 'PERMISSION_DENIED', attempt_type: 'CHECK_IN', device_time: new Date().toISOString() }).catch(() => undefined);
    } catch (e) {
      setError(errorMessage(e));
      setState('idle');
    }
  }

  const denied = state === 'denied';
  return (
    <AuthLayout
      footer={
        denied ? (
          <>
            <Button title="Open Settings" size="lg" onPress={() => void Linking.openSettings()} />
            <Button title="Try again" size="lg" variant="secondary" onPress={() => void allow()} />
            <Button title="Not now" size="lg" variant="ghost" onPress={() => router.replace('/home')} />
          </>
        ) : (
          <Button title="Agree and allow location" size="lg" onPress={() => void allow()} loading={state === 'asking'} />
        )
      }
    >
      <View style={styles.center}>
        <View style={[styles.icon, { backgroundColor: denied ? colors.dangerSoft : colors.primarySoft }]}>
          {denied ? <ShieldX size={42} color={colors.danger} /> : <LocateFixed size={42} color={colors.primary} />}
        </View>
        <Txt size={24} weight="semibold" style={styles.title}>
          {denied ? 'Location is blocked' : 'Allow location access'}
        </Txt>
        <Txt size={14} color={colors.muted} style={styles.text}>
          {denied
            ? "You can't mark attendance until location is allowed for this app."
            : 'We check that you are inside your work site when you check in or out, and every 15 minutes while you are checked in.'}
        </Txt>

        {denied ? (
          <Card style={{ width: '100%', marginTop: 28 }}>
            <Txt size={13.5} weight="semibold">
              How to turn it back on
            </Txt>
            <Txt size={13} color={colors.muted} style={{ marginTop: 8 }}>
              1. Tap Open Settings below.{'\n'}2. Tap Location (or Permissions → Location).{'\n'}3. Choose “While using the app”, then come back and tap Try again.
            </Txt>
          </Card>
        ) : (
          <View style={{ width: '100%', gap: 10, marginTop: 28 }}>
            <Point icon={<MapPin size={17} color={colors.primary} />} text="Your check-in counts only inside an assigned site." />
            <Point icon={<ShieldCheck size={17} color={colors.primary} />} text="Location is read at check-in and check-out, and every 15 minutes while you are checked in. Never after you check out." />
            <Point icon={<CircleCheck size={17} color={colors.primary} />} text="A selfie is taken at every punch to confirm it is you." />
            {!consented && (
              <Txt size={12} color={colors.muted} style={{ textAlign: 'center', marginTop: 6 }}>
                By continuing you agree to the{' '}
                {policyUrl ? (
                  <Txt size={12} weight="semibold" color={colors.primary} onPress={() => void Linking.openURL(policyUrl)}>
                    privacy policy
                  </Txt>
                ) : (
                  'privacy policy'
                )}
                .
              </Txt>
            )}
          </View>
        )}
        <ErrorText>{error}</ErrorText>
      </View>
    </AuthLayout>
  );
}

function Point({ icon, text }: { icon: ReactNode; text: string }) {
  return (
    <View style={styles.point}>
      <View style={{ marginTop: 1 }}>{icon}</View>
      <Txt size={13.5} style={{ flex: 1 }}>
        {text}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 32 },
  icon: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  title: { marginTop: 24, textAlign: 'center', letterSpacing: -0.4, lineHeight: 30 },
  text: { marginTop: 8, textAlign: 'center', maxWidth: 330 },
  point: { flexDirection: 'row', gap: 12, backgroundColor: colors.surface, borderRadius: radius.lg - 2, paddingHorizontal: 16, paddingVertical: 12, ...shadow },
});
