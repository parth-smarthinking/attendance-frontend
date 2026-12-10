import { router } from 'expo-router';
import { Bell } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar, IconButton, Logo } from '@/components/ui';
import { MAX_CONTENT_WIDTH, colors } from '@/constants/theme';
import { useNotifications, useProfile, useSignedUrl } from '@/lib/api/queries';
import { useAuthStore } from '@/stores/auth-store';

/** Top bar of the signed-in screens: logo, notification bell with unread count, avatar. */
export function AppHeader() {
  const insets = useSafeAreaInsets();
  const name = useAuthStore((s) => s.user?.full_name ?? '');
  const unread = useNotifications().data?.unread_count ?? 0;
  const photo = useSignedUrl(useProfile().data?.profile_photo_key).data;
  return (
    <View style={[styles.bar, { paddingTop: insets.top }]}>
      <View style={styles.inner}>
        <Logo />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <IconButton label={`Notifications, ${unread} unread`} badge={unread} onPress={() => router.push('/notifications')}>
            <Bell size={21} color={colors.muted} />
          </IconButton>
          <Pressable accessibilityRole="button" accessibilityLabel="My profile" onPress={() => router.navigate('/profile')} hitSlop={6} style={{ marginLeft: 4 }}>
            <Avatar name={name || '?'} size={34} uri={photo} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.surface, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line, alignItems: 'center' },
  inner: { height: 60, width: '100%', maxWidth: MAX_CONTENT_WIDTH, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
