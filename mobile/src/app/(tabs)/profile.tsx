import Constants from 'expo-constants';
import * as LocalAuthentication from 'expo-local-authentication';
import { router } from 'expo-router';
import { Briefcase, Building2, CalendarDays, ChevronRight, Clock3, Fingerprint, LifeBuoy, LogOut, Mail, MapPin, Phone, ShieldCheck, Smartphone, UserRound } from 'lucide-react-native';
import { type ReactNode, useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, StyleSheet, Switch, View } from 'react-native';

import { AppHeader } from '@/components/app/AppHeader';
import { Avatar, Badge, Button, Card, CardHeader, ErrorText, Row, Screen, Txt } from '@/components/ui';
import { colors } from '@/constants/theme';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { errorMessage } from '@/lib/api/errors';
import { useMe, useProfile, useSignedUrl } from '@/lib/api/queries';
import { signOut } from '@/lib/auth/sign-out';
import { WEEKDAYS, fmtDate, fmtHm } from '@/lib/format';
import { useAuthStore } from '@/stores/auth-store';
import type { DeviceStatus } from '@/types/api';

const version = Constants.expoConfig?.version ?? '1.0.0';

const DEVICE: Record<DeviceStatus, { label: string; tone: 'green' | 'amber' | 'red' }> = {
  APPROVED: { label: 'Approved', tone: 'green' },
  PENDING: { label: 'Waiting for approval', tone: 'amber' },
  REJECTED: { label: 'Rejected', tone: 'red' },
  REVOKED: { label: 'Revoked', tone: 'red' },
};

const phoneLabel = (p: string) => {
  const d = p.replace(/^\+91/, '');
  return d.length === 10 ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : p;
};

/** M9: Profile. Photo, code, department, manager, sites, shift, device status, app version, Logout. */
export default function ProfileScreen() {
  const q = useProfile();
  const meQ = useMe();
  const pull = usePullRefresh(() => Promise.all([q.refetch(), meQ.refetch()]));
  const p = q.data;
  const me = meQ.data;
  const photo = useSignedUrl(p?.profile_photo_key).data;
  const deviceUid = useAuthStore((s) => s.deviceUid);

  function confirmSignOut() {
    Alert.alert('Log out?', "You'll need an OTP to sign in again. This device stays registered to you.", [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => void signOut() },
    ]);
  }

  if (!p) {
    return (
      <Screen header={<AppHeader />}>
        <View style={{ padding: 40, alignItems: 'center', gap: 12 }}>
          {q.isError ? (
            <>
              <Txt size={13.5} color={colors.muted} style={{ textAlign: 'center' }}>
                {errorMessage(q.error)}
              </Txt>
              <Button title="Try again" variant="secondary" onPress={() => void q.refetch()} />
              <Button title="Log out" variant="ghost" onPress={confirmSignOut} />
            </>
          ) : (
            <ActivityIndicator color={colors.primary} />
          )}
        </View>
      </Screen>
    );
  }

  const shift = me?.shift;
  const weekOffs = p.shift?.week_off_override ?? shift?.week_off_days ?? [];
  const device = DEVICE[p.device?.status ?? me?.device_status ?? 'PENDING'];

  return (
    <Screen
      header={<AppHeader />}
      refreshControl={
        <RefreshControl
          refreshing={pull.refreshing}
          onRefresh={pull.onRefresh}
          tintColor={colors.primary}
        />
      }
    >
      <Card style={{ alignItems: 'center', paddingVertical: 24 }}>
        <View style={styles.ring}>
          <Avatar name={p.full_name} size={88} uri={photo} />
        </View>
        <Txt size={20} weight="semibold" style={{ marginTop: 14, letterSpacing: -0.3, textAlign: 'center' }}>
          {p.full_name}
        </Txt>
        {p.designation && (
          <Txt size={13.5} color={colors.muted}>
            {p.designation}
          </Txt>
        )}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: 10 }}>
          <Badge label={p.employee_code} tone="blue" />
          {p.department && <Badge label={p.department.name} />}
        </View>
      </Card>

      <Section title="Work" icon={<Briefcase size={18} color={colors.primary} />}>
        <Row icon={<Building2 size={17} color={colors.subtle} />} label="Department" value={p.department?.name ?? '–'} />
        <Row icon={<UserRound size={17} color={colors.subtle} />} label="Manager" value={p.manager?.full_name ?? '–'} />
        <Row icon={<Briefcase size={17} color={colors.subtle} />} label="Joined" value={p.date_of_joining ? `${fmtDate(p.date_of_joining.slice(0, 10))} ${p.date_of_joining.slice(0, 4)}` : '–'} last />
      </Section>

      <Section title="Shift and sites" icon={<Clock3 size={18} color={colors.primary} />}>
        <Row icon={<Clock3 size={17} color={colors.subtle} />} label="Shift" value={p.shift ? `${p.shift.name} · ${fmtHm(p.shift.start)} – ${fmtHm(p.shift.end)}` : 'Not assigned'} />
        {shift && <Row icon={<Clock3 size={17} color={colors.subtle} />} label="Grace" value={`${shift.grace_min} min`} />}
        <Row icon={<CalendarDays size={17} color={colors.subtle} />} label="Week off" value={weekOffs.length ? weekOffs.map((d) => WEEKDAYS[d]).join(', ') : '–'} />
        <Row
          icon={<MapPin size={17} color={colors.subtle} />}
          label="Sites"
          value={
            p.sites.length ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 6 }}>
                {p.sites.map((s) => (
                  <Badge key={s.id} label={s.is_primary ? `${s.name} · primary` : s.name} tone={s.is_primary ? 'blue' : 'grey'} />
                ))}
              </View>
            ) : (
              'Not assigned'
            )
          }
          last
        />
      </Section>

      <Section title="Contact" icon={<Phone size={18} color={colors.primary} />}>
        <Row icon={<Phone size={17} color={colors.subtle} />} label="Mobile" value={phoneLabel(p.phone)} />
        <Row icon={<Mail size={17} color={colors.subtle} />} label="Email" value={p.email ?? '–'} last />
      </Section>

      <Section title="This device" icon={<Smartphone size={18} color={colors.primary} />}>
        <Row icon={<Smartphone size={17} color={colors.subtle} />} label="Device" value={p.device?.model ?? '–'} />
        <Row icon={<ShieldCheck size={17} color={colors.subtle} />} label="Status" value={<Badge label={device.label} tone={device.tone} dot />} />
        <Row icon={<Fingerprint size={17} color={colors.subtle} />} label="Device ID" value={deviceUid ? `${deviceUid.slice(0, 13)}…` : '–'} />
        <Row label="App version" value={version} last />
      </Section>

      <BiometricCard />

      <Section title="Help" icon={<LifeBuoy size={18} color={colors.primary} />}>
        <Row icon={<LifeBuoy size={17} color={colors.subtle} />} label="Report an issue" value={<ChevronRight size={17} color={colors.subtle} />} onPress={() => router.push('/issue/report')} last />
      </Section>

      <Button title="Log out" variant="secondary" size="lg" icon={<LogOut size={18} color={colors.danger} />} onPress={confirmSignOut} style={{ marginTop: 16 }} />
      <Txt size={11.5} color={colors.subtle} style={{ textAlign: 'center', marginTop: 10 }}>
        Your location is read when you check in or out, and at regular intervals while you are checked in.
      </Txt>
    </Screen>
  );
}

/** AUTH-08: unlock the app with fingerprint or face instead of signing in again. */
function BiometricCard() {
  const on = useAuthStore((s) => s.biometric);
  const [error, setError] = useState<string | null>(null);

  async function toggle(next: boolean) {
    setError(null);
    if (next) {
      if (!(await LocalAuthentication.hasHardwareAsync()) || !(await LocalAuthentication.isEnrolledAsync())) {
        return setError('Set up a fingerprint or face unlock in your phone settings first.');
      }
      const res = await LocalAuthentication.authenticateAsync({ promptMessage: 'Turn on biometric unlock', cancelLabel: 'Cancel' });
      if (!res.success) return;
    }
    await useAuthStore.getState().setBiometric(next);
  }

  return (
    <Card padded={false} style={{ marginTop: 16 }}>
      <CardHeader title="Security" icon={<Fingerprint size={18} color={colors.primary} />} />
      <View style={styles.switchRow}>
        <View style={{ flex: 1 }}>
          <Txt size={14} weight="medium">
            Biometric unlock
          </Txt>
          <Txt size={12.5} color={colors.muted}>
            Ask for fingerprint or face when the app opens
          </Txt>
        </View>
        <Switch value={on} onValueChange={(v) => void toggle(v)} trackColor={{ true: colors.primary, false: colors.lineStrong }} />
      </View>
      {error && (
        <View style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
          <ErrorText>{error}</ErrorText>
        </View>
      )}
    </Card>
  );
}

function Section({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <Card padded={false} style={{ marginTop: 16 }}>
      <CardHeader title={title} icon={icon} />
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  ring: { padding: 4, borderRadius: 999, backgroundColor: colors.primarySoft },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
});
