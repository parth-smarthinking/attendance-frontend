import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Bell, BellOff, CalendarCheck2, ClipboardCheck, LifeBuoy, Plane, ScanFace, Timer, TriangleAlert, Users } from 'lucide-react-native';
import { type ReactNode, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { StackHeader } from '@/components/app/StackHeader';
import { Card, EmptyState, ErrorText, Screen, Txt } from '@/components/ui';
import { colors } from '@/constants/theme';
import { useNow } from '@/hooks/use-now';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { markNotificationRead } from '@/lib/api/endpoints';
import { errorMessage } from '@/lib/api/errors';
import { keys, useNotifications } from '@/lib/api/queries';
import { fmtAgo } from '@/lib/format';
import type { Notice, NoticePage } from '@/types/api';

type Look = { icon: (c: string) => ReactNode; bg: string; fg: string };
const LOOKS: Record<string, Look> = {
  LEAVE_DECIDED: { icon: (c) => <CalendarCheck2 size={18} color={c} />, bg: colors.primarySoft, fg: colors.primary },
  REGULARIZATION_DECIDED: { icon: (c) => <ClipboardCheck size={18} color={c} />, bg: colors.successSoft, fg: colors.success },
  OVERTIME_DECIDED: { icon: (c) => <Timer size={18} color={c} />, bg: colors.purpleSoft, fg: colors.purple },
  ALERT: { icon: (c) => <TriangleAlert size={18} color={c} />, bg: colors.dangerSoft, fg: colors.danger },
  TRAVEL_DECIDED: { icon: (c) => <Plane size={18} color={c} />, bg: colors.purpleSoft, fg: colors.purple },
  ISSUE_UPDATED: { icon: (c) => <LifeBuoy size={18} color={c} />, bg: colors.successSoft, fg: colors.successInk },
  FACE_DECIDED: { icon: (c) => <ScanFace size={18} color={c} />, bg: colors.primarySoft, fg: colors.primary },
  TEAM_ABSENT: { icon: (c) => <Users size={18} color={c} />, bg: colors.warningSoft, fg: colors.warning },
};
const DEFAULT_LOOK: Look = { icon: (c) => <Bell size={18} color={c} />, bg: '#E3E9F3', fg: colors.navy };

/** Where a tap on a notification goes. */
function target(n: Notice) {
  if (n.type === 'LEAVE_DECIDED' || n.type === 'REGULARIZATION_DECIDED' || n.type === 'TRAVEL_DECIDED') return '/requests' as const;
  if (n.type === 'ISSUE_UPDATED') return '/issue/report' as const;
  if (n.type === 'FACE_DECIDED') return '/home' as const;
  return null;
}

/** Phase 2: Notification inbox. Tap marks one read; "Mark all read" in the header. */
export default function NotificationsScreen() {
  const qc = useQueryClient();
  const q = useNotifications();
  const pull = usePullRefresh(() => q.refetch());
  const items = q.data?.data ?? [];
  const unread = q.data?.unread_count ?? 0;
  const now = useNow(60_000);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Mark read on the phone right away, then on the server. */
  function markLocal(ids: string[]) {
    const at = new Date().toISOString();
    qc.setQueryData<NoticePage>(keys.notifications, (old) =>
      old ? { ...old, unread_count: Math.max(0, old.unread_count - old.data.filter((n) => ids.includes(n.id) && !n.read_at).length), data: old.data.map((n) => (ids.includes(n.id) && !n.read_at ? { ...n, read_at: at } : n)) } : old,
    );
  }

  async function open(n: Notice) {
    if (!n.read_at) {
      markLocal([n.id]);
      markNotificationRead(n.id).catch(() => void q.refetch());
    }
    const to = target(n);
    if (to) router.navigate(to);
  }

  async function markAll() {
    // The server has no "mark all" call: mark each unread one.
    const ids = items.filter((n) => !n.read_at).map((n) => n.id);
    setBusy(true);
    setError(null);
    markLocal(ids);
    try {
      await Promise.all(ids.map((id) => markNotificationRead(id)));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
      void q.refetch();
    }
  }

  return (
    <Screen
      header={
        <StackHeader
          title="Notifications"
          action={
            unread > 0 ? (
              <Pressable onPress={() => void markAll()} disabled={busy} hitSlop={8} style={{ paddingHorizontal: 8 }}>
                <Txt size={13} weight="semibold" color={colors.primary}>
                  Mark all read
                </Txt>
              </Pressable>
            ) : undefined
          }
        />
      }
      bottomInset
      refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} tintColor={colors.primary} />}
    >
      <ErrorText>{error}</ErrorText>
      <Card padded={false}>
        {q.isLoading ? (
          <ActivityIndicator color={colors.primary} style={{ padding: 32 }} />
        ) : q.isError ? (
          <EmptyState title="Couldn't load notifications" text={errorMessage(q.error)} />
        ) : items.length === 0 ? (
          <EmptyState title="No notifications" text="Leave and correction decisions will show here." icon={<BellOff size={22} color={colors.subtle} />} />
        ) : (
          items.map((n, i) => {
            const k = LOOKS[n.type] ?? DEFAULT_LOOK;
            const read = !!n.read_at;
            return (
              <Pressable
                key={n.id}
                onPress={() => void open(n)}
                style={({ pressed }) => [styles.item, i < items.length - 1 && styles.line, !read && { backgroundColor: '#F7FAFF' }, pressed && { backgroundColor: colors.porcelain }]}
              >
                <View style={[styles.icon, { backgroundColor: k.bg }]}>{k.icon(k.fg)}</View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
                    <Txt size={14} weight={read ? 'medium' : 'semibold'} style={{ flex: 1 }}>
                      {n.title}
                    </Txt>
                    <Txt size={11.5} color={colors.subtle} style={{ marginTop: 2 }}>
                      {fmtAgo(n.created_at, now)}
                    </Txt>
                  </View>
                  <Txt size={13} color={colors.muted} style={{ marginTop: 2 }}>
                    {n.body}
                  </Txt>
                </View>
                {!read && <View style={styles.unread} />}
              </Pressable>
            );
          })
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  line: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  icon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  unread: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary, marginTop: 6 },
});
