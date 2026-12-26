import { Redirect, Tabs } from 'expo-router';
import { CalendarDays, ClipboardList, LayoutDashboard, type LucideIcon, UserRound } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts } from '@/constants/theme';
import { useMe, useToday } from '@/lib/api/queries';
import { removeOfflinePunches } from '@/lib/attendance/offline-cleanup';
import { usePingTracking } from '@/lib/location/ping-task';
import { usePushRegistration } from '@/lib/notifications/push';
import { useAuthStore } from '@/stores/auth-store';

function icon(Icon: LucideIcon) {
  function TabIcon({ focused }: { focused: boolean }) {
    return (
      <View style={[styles.pill, focused && { backgroundColor: colors.primarySoft }]}>
        <Icon size={20} strokeWidth={focused ? 2.4 : 2} color={focused ? colors.primary : colors.subtle} />
      </View>
    );
  }
  return TabIcon;
}

/** Bottom tabs, as on the web portal's phone layout. */
export default function TabsLayout() {
  usePushRegistration();
  useEffect(() => void removeOfflinePunches(), []);
  useMe();
  usePingTracking(useToday().data);
  const insets = useSafeAreaInsets();
  const signedIn = useAuthStore((s) => !!s.accessToken);
  // null = not known yet (opened offline); anything but APPROVED goes back through the device screen.
  const blocked = useAuthStore((s) => s.deviceStatus !== null && s.deviceStatus !== 'APPROVED');
  if (!signedIn) return <Redirect href="/phone" />;
  if (blocked) return <Redirect href="/device-pending" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.subtle,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 11.5 },
        tabBarStyle: { borderTopColor: colors.line, backgroundColor: colors.surface, height: 64 + insets.bottom, paddingTop: 6, paddingBottom: Math.max(insets.bottom, 8) },
        tabBarLabelPosition: 'below-icon',
        sceneStyle: { backgroundColor: colors.porcelain },
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarIcon: icon(LayoutDashboard) }} />
      <Tabs.Screen name="attendance" options={{ title: 'Attendance', tabBarIcon: icon(CalendarDays) }} />
      <Tabs.Screen name="requests" options={{ title: 'Requests', tabBarIcon: icon(ClipboardList) }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon(UserRound) }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  pill: { width: 48, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
