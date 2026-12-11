import { router } from 'expo-router';
import { Hourglass, LogOut, RefreshCcw, ShieldX } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AuthLayout } from '@/components/app/AuthLayout';
import { Button, Card, ErrorText, Row, Txt } from '@/components/ui';
import { colors } from '@/constants/theme';
import { getMe } from '@/lib/api/endpoints';
import { errorMessage } from '@/lib/api/errors';
import { signOut } from '@/lib/auth/sign-out';
import { nextRoute } from '@/lib/auth/next-route';
import { getDeviceInfo } from '@/lib/device/integrity';
import { useAuthStore } from '@/stores/auth-store';
import type { DeviceInfo } from '@/types/api';

/** M4: Device pending. Shown until an admin approves this phone; Refresh asks the server again. */
export default function DevicePendingScreen() {
  const status = useAuthStore((s) => s.deviceStatus);
  const name = useAuthStore((s) => s.user?.full_name ?? '');
  const [device, setDevice] = useState<DeviceInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rejected = status === 'REJECTED' || status === 'REVOKED';

  useEffect(() => {
    void getDeviceInfo().then(setDevice);
  }, []);

  async function refresh() {
    setBusy(true);
    setError(null);
    try {
      const me = await getMe();
      useAuthStore.getState().setMe(me);
      if (me.device_status === 'APPROVED') return router.replace(await nextRoute(me));
      setChecked(true);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      footer={
        <>
          {!rejected && <Button title="Refresh" size="lg" icon={<RefreshCcw size={18} color="#fff" />} onPress={() => void refresh()} loading={busy} />}
          <Button title="Log out" size="lg" variant="ghost" icon={<LogOut size={18} color={colors.muted} />} onPress={() => void signOut()} />
        </>
      }
    >
      <View style={styles.center}>
        <View style={[styles.icon, { backgroundColor: rejected ? colors.dangerSoft : colors.warningSoft }]}>
          {rejected ? <ShieldX size={40} color={colors.danger} /> : <Hourglass size={40} color={colors.warning} />}
        </View>
        <Txt size={24} weight="semibold" style={styles.title}>
          {rejected ? 'Device not allowed' : 'Waiting for approval'}
        </Txt>
        <Txt size={14} color={colors.muted} style={styles.text}>
          {rejected
            ? 'Your admin has not allowed this device. Contact HR to use a different phone.'
            : 'This is a new device for your account. Your admin needs to approve it before you can mark attendance.'}
        </Txt>
        <Card padded={false} style={{ width: '100%', marginTop: 28 }}>
          <Row label="Device" value={device?.model ?? '–'} />
          <Row label="Device ID" value={<Txt size={12} style={{ fontVariant: ['tabular-nums'] }}>{device ? `${device.device_uid.slice(0, 18)}…` : '–'}</Txt>} />
          <Row label="Signed in as" value={name || '–'} last />
        </Card>
        {checked && !rejected && !error && (
          <Txt size={13} color={colors.warningInk} style={[styles.text, { marginTop: 16 }]}>
            Still waiting for approval. Try again in a little while.
          </Txt>
        )}
        <ErrorText>{error}</ErrorText>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 32 },
  icon: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  title: { marginTop: 24, textAlign: 'center', letterSpacing: -0.4, lineHeight: 30 },
  text: { marginTop: 8, textAlign: 'center', maxWidth: 330 },
});
