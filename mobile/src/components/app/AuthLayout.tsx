import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo } from '@/components/ui';
import { MAX_CONTENT_WIDTH, colors } from '@/constants/theme';

/** Full-screen frame for sign-in and pre-entry steps: logo on top, content, actions pinned at the bottom. */
export function AuthLayout({ children, footer, logo = true }: { children: ReactNode; footer?: ReactNode; logo?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.porcelain }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }]} keyboardShouldPersistTaps="handled">
        <View style={styles.column}>
          {logo && <Logo tagline="Attendance" />}
          <View style={{ flex: 1 }}>{children}</View>
          {footer && <View style={{ gap: 10, marginTop: 24 }}>{footer}</View>}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, alignItems: 'center', paddingHorizontal: 24 },
  column: { flex: 1, width: '100%', maxWidth: MAX_CONTENT_WIDTH - 140 },
});
