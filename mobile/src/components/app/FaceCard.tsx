import { router } from 'expo-router';
import { ChevronRight, Hourglass, ScanFace } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { Txt } from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import type { FaceVerification } from '@/types/api';

/** Home: what is still missing before this person can check in: send face photos, or wait for the admin. */
export function FaceCard({ face }: { face: FaceVerification }) {
  const waiting = face.status === 'PENDING';
  const rejected = face.status === 'REJECTED';
  const ink = rejected ? colors.dangerInk : colors.warningInk;
  const Icon = waiting ? Hourglass : ScanFace;
  return (
    <Pressable
      onPress={() => router.push('/face')}
      disabled={waiting}
      accessibilityRole={waiting ? undefined : 'button'}
      style={[styles.card, rejected && { backgroundColor: colors.dangerSoft }]}
    >
      <Icon size={18} color={ink} />
      <View style={{ flex: 1, gap: 2 }}>
        <Txt size={13.5} weight="semibold" color={ink}>
          {waiting ? 'Face photos waiting for approval' : rejected ? 'Your face photos were rejected' : 'Verify your face'}
        </Txt>
        <Txt size={12.5}>
          {waiting
            ? 'You can check in after your admin approves them.'
            : rejected
              ? `${face.remark ? `Reason: ${face.remark}. ` : ''}Tap to take new photos.`
              : 'Take 3 photos of your face. You can check in after your admin approves them.'}
        </Txt>
      </View>
      {!waiting && <ChevronRight size={16} color={ink} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.warningSoft, borderRadius: radius.lg, padding: 14, marginBottom: 12 },
});
