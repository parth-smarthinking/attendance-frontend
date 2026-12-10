import { useLocalSearchParams } from 'expo-router';
import { CloudDownload, ShieldX } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AuthLayout } from '@/components/app/AuthLayout';
import { Txt } from '@/components/ui';
import { colors } from '@/constants/theme';

/** M1 result when the app can't be used: a rooted / emulated phone (DEV-04), or an app older than the minimum. */
export default function BlockedScreen() {
  const { reason = 'compromised', min } = useLocalSearchParams<{ reason?: 'compromised' | 'update'; min?: string }>();
  const update = reason === 'update';
  return (
    <AuthLayout>
      <View style={styles.center}>
        <View style={[styles.icon, { backgroundColor: update ? colors.primarySoft : colors.dangerSoft }]}>
          {update ? <CloudDownload size={42} color={colors.primary} /> : <ShieldX size={42} color={colors.danger} />}
        </View>
        <Txt size={24} weight="semibold" style={styles.title}>
          {update ? 'Update the app' : 'This phone is not allowed'}
        </Txt>
        <Txt size={14} color={colors.muted} style={styles.text}>
          {update
            ? `This version of the app is too old. Install the latest version${min ? ` (${min} or newer)` : ''} from your company, then open it again.`
            : 'Attendance can’t be marked from a rooted or jailbroken phone, or from an emulator. Use your own unmodified phone, or contact HR.'}
        </Txt>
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
