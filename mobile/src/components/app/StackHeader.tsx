import { router } from 'expo-router';
import { ArrowLeft, X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton, Txt } from '@/components/ui';
import { MAX_CONTENT_WIDTH, colors } from '@/constants/theme';

/** Header for pushed screens and forms: back (or close) button, title, optional action. */
export function StackHeader({ title, close, action, modal }: { title: string; close?: boolean; action?: ReactNode; modal?: boolean }) {
  const insets = useSafeAreaInsets();
  // iOS page sheets start below the status bar; everything else needs the inset.
  const top = modal && process.env.EXPO_OS === 'ios' ? 8 : insets.top;
  return (
    <View style={[styles.bar, { paddingTop: top }]}>
      <View style={styles.inner}>
        <IconButton label={close ? 'Close' : 'Back'} onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}>
          {close ? <X size={22} color={colors.ink} /> : <ArrowLeft size={22} color={colors.ink} />}
        </IconButton>
        <Txt size={17} weight="semibold" style={{ flex: 1 }} numberOfLines={1}>
          {title}
        </Txt>
        {action}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.surface, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line, alignItems: 'center' },
  inner: { height: 56, width: '100%', maxWidth: MAX_CONTENT_WIDTH, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 6 },
});
