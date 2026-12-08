import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from '@/constants/theme';

/** Temporary stand-in until the real screen is built. */
export function ScreenPlaceholder({ code, title }: { code: string; title: string }) {
  return (
    <View style={styles.container}>
      <Text style={styles.code}>{code}</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.note}>Not implemented yet</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.background,
  },
  code: { fontSize: 14, color: colors.textMuted, fontWeight: '600' },
  title: { fontSize: 22, color: colors.text, fontWeight: '700' },
  note: { fontSize: 13, color: colors.textMuted },
});
