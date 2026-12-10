import { CircleCheck, LocateOff, MapPinOff, Navigation, ShieldAlert, SignalLow } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from 'react-native';

import { Txt } from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import type { Presence } from '@/lib/location/presence';

const m = (n: number) => `${n.toLocaleString('en-IN')} m`;

/** LOC-02 / LOC-10: Location OFF / Outside X m / Inside <site>. Same wording as the web portal. */
export function LocationBanner({ presence: p, onRetry }: { presence: Presence; onRetry: () => void }) {
  switch (p.kind) {
    case 'checking':
      return (
        <Banner tone="grey" icon={<ActivityIndicator size="small" color={colors.muted} />} title="Checking your location…">
          Getting a GPS fix. Keep this screen open.
        </Banner>
      );
    case 'denied':
      return (
        <Banner
          tone="red"
          icon={<LocateOff size={20} color={TONES.red.fg} />}
          title={p.approximate ? 'Precise location is off' : 'Location permission is off'}
          action={{ label: 'Settings', onPress: () => void Linking.openSettings() }}>
          {p.approximate
            ? 'This app has only approximate location. In Settings → Permissions → Location, turn on “Use precise location”.'
            : 'Allow location for this app (“While using the app”) to mark attendance.'}
        </Banner>
      );
    case 'off':
      return (
        <Banner tone="red" icon={<LocateOff size={20} color={TONES.red.fg} />} title="Location is OFF" action={{ label: 'Retry', onPress: onRetry }}>
          Turn on Location from your phone&apos;s quick settings, then tap Retry.
        </Banner>
      );
    case 'mocked':
      return (
        <Banner tone="red" icon={<ShieldAlert size={20} color={TONES.red.fg} />} title="Fake location detected">
          Turn off any mock-location or GPS spoofing app. Attendance can&apos;t be marked with a fake location.
        </Banner>
      );
    case 'no-site':
      return (
        <Banner tone="amber" icon={<MapPinOff size={20} color={TONES.amber.fg} />} title="No site assigned">
          You don&apos;t have a work site yet. Ask HR to assign one.
        </Banner>
      );
    case 'weak':
      return (
        <Banner tone="amber" icon={<SignalLow size={20} color={TONES.amber.fg} />} title={`Weak GPS signal (±${p.accuracy} m)`}>
          Needs ±{p.limit} m or better. Move near a window or step outside for a moment.
        </Banner>
      );
    case 'outside':
      return (
        <Banner tone="amber" icon={<Navigation size={20} color={TONES.amber.fg} />} title={`Outside site · ${m(p.distance)} away`}>
          You are {m(p.distance)} from {p.site}. Go inside the site to mark attendance.
        </Banner>
      );
    case 'inside':
      return (
        <Banner tone="green" icon={<CircleCheck size={20} color={TONES.green.fg} />} title={`Inside ${p.site}`}>
          GPS accuracy ±{p.accuracy} m. You can mark attendance.
        </Banner>
      );
  }
}

const TONES = {
  green: { bg: colors.successSoft, border: '#BFE6D8', fg: colors.successInk },
  amber: { bg: colors.warningSoft, border: '#F5DDB4', fg: colors.warningInk },
  red: { bg: colors.dangerSoft, border: '#F3C7CA', fg: colors.dangerInk },
  grey: { bg: colors.surface, border: colors.line, fg: colors.muted },
} as const;

function Banner({ tone, icon, title, action, children }: { tone: keyof typeof TONES; icon: ReactNode; title: string; action?: { label: string; onPress: () => void }; children: ReactNode }) {
  const t = TONES[tone];
  return (
    <View accessibilityRole="summary" style={[styles.banner, { backgroundColor: t.bg, borderColor: t.border }]}>
      <View style={{ marginTop: 1 }}>{icon}</View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt size={14.5} weight="semibold" color={t.fg}>
          {title}
        </Txt>
        <Txt size={12.5} color={t.fg} style={{ marginTop: 2, opacity: 0.9 }}>
          {children}
        </Txt>
      </View>
      {action && (
        <Pressable onPress={action.onPress} style={styles.action}>
          <Txt size={12.5} weight="semibold" color={colors.danger}>
            {action.label}
          </Txt>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, borderRadius: radius.lg, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 13 },
  action: { alignSelf: 'center', backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 },
});
