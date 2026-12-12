import { useNetworkState } from 'expo-network';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { CalendarCheck2, CalendarClock, Camera, ChevronRight, CloudOff, Coffee, LifeBuoy, LogIn, LogOut, MapPin, PartyPopper, Plane, Timer, TriangleAlert, X } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, StyleSheet, View, useWindowDimensions } from 'react-native';

import { AppHeader } from '@/components/app/AppHeader';
import { LocationBanner } from '@/components/app/LocationBanner';
import { Badge, Button, Card, CardHeader, Grid2, KpiCard, Screen, StatusBadge, Txt } from '@/components/ui';
import { MAX_CONTENT_WIDTH, colors, radius } from '@/constants/theme';
import { useNow } from '@/hooks/use-now';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { sendClientEvent } from '@/lib/api/endpoints';
import { errorMessage } from '@/lib/api/errors';
import { useMonth, useToday, useTravelRequests } from '@/lib/api/queries';
import { useOfflineQueue } from '@/lib/attendance/offline-queue';
import { fmtDate, fmtHm, fmtLongDate, fmtMinutes, fmtTime, fmtWeekday, greeting, todayYmd } from '@/lib/format';
import { usePresence } from '@/lib/location/presence';
import { useAuthStore } from '@/stores/auth-store';

/** M6: Home. Shift card, location status, big Check-In / Check-Out button, break, today's times and KPIs. */
export default function HomeScreen() {
  const todayQ = useToday();
  const today = todayQ.data;
  const date = today?.date ?? todayYmd();
  const monthQ = useMonth(date.slice(0, 7));
  const travelQ = useTravelRequests();
  const pull = usePullRefresh(() => Promise.all([todayQ.refetch(), monthQ.refetch(), travelQ.refetch()]));
  // The next trip still waiting for the admin, or approved for a later day.
  const nextTrip = (travelQ.data ?? [])
    .filter((t) => t.end_date >= date && (t.status === 'PENDING' || (t.status === 'APPROVED' && t.start_date > date)))
    .sort((a, b) => a.start_date.localeCompare(b.start_date))[0];
  const name = useAuthStore((s) => s.user?.full_name ?? '');
  const queued = useOfflineQueue((s) => s.items);
  const syncing = useOfflineQueue((s) => s.syncing);
  const lastFailed = useOfflineQueue((s) => s.lastFailed);
  const net = useNetworkState();
  const offline = net.isConnected === false || net.isInternetReachable === false;
  const { presence, retry } = usePresence(today);
  const now = useNow(15_000);
  const [hint, setHint] = useState<string | null>(null);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const { width } = useWindowDimensions();

  // Punches queued offline today count until the server has them (OFF-01).
  const qIn = queued.find((p) => p.punch_type === 'CHECK_IN' && p.location_time.slice(0, 10) <= date);
  // The newest queued punch decides the state until the server has it. Several sessions a day are allowed:
  // after a check-out the employee may check in again while today's check-in window is open.
  const lastQ = queued[queued.length - 1];
  const checkedIn = lastQ ? lastQ.punch_type === 'CHECK_IN' : today?.state === 'CHECKED_IN';
  const checkedOut = !checkedIn && (today?.state === 'CHECKED_OUT' || lastQ?.punch_type === 'CHECK_OUT');
  const canCheckInAgain = checkedOut && (lastQ?.punch_type === 'CHECK_OUT' || !!today?.can_check_in_again);
  const done = checkedOut && !canCheckInAgain;
  const checkInAt = today?.check_in_at ?? qIn?.location_time ?? null;
  const checkOutAt = checkedIn ? null : ((lastQ?.punch_type === 'CHECK_OUT' ? lastQ.location_time : today?.check_out_at) ?? null);
  // the current session's check-in (several sessions a day)
  const sessionInAt = (lastQ?.punch_type === 'CHECK_IN' ? lastQ.location_time : today?.sessions?.at(-1)?.check_in_at) ?? checkInAt;
  const sessions = today?.sessions?.length ?? 0;
  const onBreak = checkedIn && !!today?.on_break;
  const onLeave = today?.state === 'ON_LEAVE';
  const lateMinutes = today?.late_minutes ?? 0;
  const breakMin = today?.break_minutes ?? 0;
  const awayMin = today?.away_minutes ?? 0;
  const worked = checkedIn && checkInAt ? Math.max(today?.worked_minutes ?? 0, Math.round((now - +new Date(checkInAt)) / 60_000) - breakMin - awayMin) : (today?.worked_minutes ?? 0);
  const canPunch = presence.kind === 'inside';
  const shift = today?.shift;
  const month = monthQ.data;
  const recent = [...(month?.days ?? [])].filter((d) => d.date < date).reverse().slice(0, 5);
  // The button fits narrow phones (≈ 45% of the width) and stops growing on big screens.
  const size = Math.round(Math.min(184, Math.max(148, Math.min(width, MAX_CONTENT_WIDTH) * 0.46)));

  function blockedHint() {
    switch (presence.kind) {
      case 'off':
        return 'Turn on location to mark attendance.';
      case 'denied':
        return 'Allow location for this app to mark attendance.';
      case 'mocked':
        return 'Turn off the fake-location app to mark attendance.';
      case 'outside':
        return `You need to be inside ${presence.site} to ${checkedIn ? 'check out' : 'check in'}.`;
      case 'weak':
        return 'Waiting for a stronger GPS signal.';
      case 'no-site':
        return 'You have no work site assigned yet.';
      default:
        return 'Waiting for your location.';
    }
  }

  function onPunch() {
    const attempt = checkedIn ? 'CHECK_OUT' : 'CHECK_IN';
    if (!canPunch) {
      setHint(blockedHint());
      // LOC-08: tell the server about attempts the phone stops before any GPS fix.
      const event = presence.kind === 'off' ? 'LOCATION_OFF' : presence.kind === 'denied' ? 'PERMISSION_DENIED' : presence.kind === 'mocked' ? 'MOCK_LOCATION' : null;
      if (event) sendClientEvent({ event, attempt_type: attempt, device_time: new Date().toISOString() }).catch(() => undefined);
      return;
    }
    setHint(null);
    router.push({ pathname: '/selfie', params: { type: attempt } });
  }

  function onBreakPress() {
    if (offline) return setHint('Breaks need an internet connection.');
    if (!canPunch) return setHint('Breaks are marked from inside your site too.');
    setHint(null);
    router.push({ pathname: '/selfie', params: { type: onBreak ? 'BREAK_IN' : 'BREAK_OUT' } });
  }

  async function syncNow() {
    setSyncMsg(null);
    try {
      const res = await useOfflineQueue.getState().sync();
      if (!res) setSyncMsg('Still offline. They will be sent automatically.');
    } catch (e) {
      setSyncMsg(errorMessage(e));
    }
  }

  const status = today?.status;

  return (
    <Screen
      header={<AppHeader />}
      refreshControl={
        <RefreshControl
          refreshing={pull.refreshing}
          onRefresh={() => {
            pull.onRefresh();
            retry();
          }}
          tintColor={colors.primary}
        />
      }
    >
      <Txt size={22} weight="semibold" style={{ letterSpacing: -0.3 }}>
        {greeting(new Date(now))}
        {name ? `, ${name.split(' ')[0]}` : ''}
      </Txt>
      <Txt size={13} color={colors.muted} style={{ marginTop: 2, marginBottom: 16 }}>
        {fmtLongDate(date)}
      </Txt>

      {(queued.length > 0 || offline) && (
        <Pressable onPress={() => void syncNow()} disabled={offline || syncing} style={styles.sync}>
          <CloudOff size={18} color={colors.navy} />
          <View style={{ flex: 1 }}>
            <Txt size={13} weight="medium" color={colors.navy}>
              {queued.length > 0 ? `${queued.length} punch${queued.length === 1 ? '' : 'es'} waiting to sync` : 'You are offline. Check-in and check-out will sync later.'}
            </Txt>
            {syncMsg && (
              <Txt size={12} color={colors.muted} style={{ marginTop: 2 }}>
                {syncMsg}
              </Txt>
            )}
          </View>
          {syncing ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            queued.length > 0 &&
            !offline && (
              <Txt size={12.5} weight="semibold" color={colors.primary}>
                Sync now
              </Txt>
            )
          )}
        </Pressable>
      )}

      {today?.travel && (
        <Pressable onPress={() => router.navigate('/requests')} style={styles.trip}>
          <Plane size={18} color={colors.purple} />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt size={13} weight="semibold" color={colors.purple}>
              On travel to {today.travel.places.map((p) => p.name).join(', ')}
            </Txt>
            <Txt size={12.5} color={colors.ink} numberOfLines={2}>
              Approved{today.travel.start_date !== today.travel.end_date ? ` until ${fmtDate(today.travel.end_date)}` : ' for today'}. You can check in there.
            </Txt>
          </View>
          <ChevronRight size={16} color={colors.purple} />
        </Pressable>
      )}

      {nextTrip && (
        <Pressable onPress={() => router.navigate('/requests')} style={[styles.trip, nextTrip.status === 'PENDING' && styles.tripPending]}>
          <Plane size={18} color={nextTrip.status === 'PENDING' ? colors.warningInk : colors.purple} />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt size={13} weight="semibold" color={nextTrip.status === 'PENDING' ? colors.warningInk : colors.purple}>
              {nextTrip.status === 'PENDING' ? 'Travel request waiting for your admin' : 'Travel approved'}
            </Txt>
            <Txt size={12.5} color={colors.ink} numberOfLines={2}>
              {nextTrip.destinations.map((d) => d.name).join(', ')} · {nextTrip.start_date === date ? 'today' : fmtLongDate(nextTrip.start_date)}
            </Txt>
          </View>
          <ChevronRight size={16} color={colors.muted} />
        </Pressable>
      )}

      {!today?.travel && !nextTrip && (
        <Pressable onPress={() => router.push('/travel/new')} style={styles.travelAsk} accessibilityRole="button">
          <Plane size={18} color={colors.primary} />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt size={13.5} weight="semibold">Request travel</Txt>
            <Txt size={12.5} color={colors.muted}>Sent to another site? Ask your admin here.</Txt>
          </View>
          <ChevronRight size={16} color={colors.muted} />
        </Pressable>
      )}


      {lastFailed.length > 0 && (
        <View style={styles.failed}>
          <TriangleAlert size={18} color={colors.dangerInk} />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt size={13} weight="semibold" color={colors.dangerInk}>
              {lastFailed.length === 1 ? 'An offline punch was not accepted' : `${lastFailed.length} offline punches were not accepted`}
            </Txt>
            {lastFailed.map((f, i) => (
              <Txt key={i} size={12.5} color={colors.dangerInk}>
                {f.punch_type === 'CHECK_OUT' ? 'Check-out' : 'Check-in'}: {f.message}
              </Txt>
            ))}
          </View>
          <Pressable onPress={() => useOfflineQueue.getState().clearFailed()} hitSlop={8} accessibilityLabel="Dismiss">
            <X size={18} color={colors.dangerInk} />
          </Pressable>
        </View>
      )}

      {/* Mark attendance */}
      <Card padded={false}>
        <CardHeader
          title="Mark attendance"
          subtitle="With a selfie, from inside your site"
          icon={<Camera size={18} color={colors.primary} />}
          action={
            done && status ? (
              <StatusBadge status={status} />
            ) : checkedIn ? (
              <Badge label={onBreak ? 'On break' : 'Checked in'} tone={onBreak ? 'amber' : 'green'} dot />
            ) : onLeave ? (
              <StatusBadge status="ON_LEAVE" />
            ) : (
              <Badge label="Not checked in" />
            )
          }
        />
        {!today ? (
          <View style={{ padding: 32, alignItems: 'center', gap: 12 }}>
            {todayQ.isError ? (
              <>
                <Txt size={13.5} color={colors.muted} style={{ textAlign: 'center' }}>
                  {errorMessage(todayQ.error)}
                </Txt>
                <Button title="Try again" variant="secondary" onPress={() => void todayQ.refetch()} />
              </>
            ) : (
              <ActivityIndicator color={colors.primary} />
            )}
          </View>
        ) : (
          <View style={{ padding: 16, gap: 14 }}>
            <LinearGradient colors={[colors.navy, colors.primary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.shift}>
              <View style={styles.shiftIcon}>
                <CalendarClock size={19} color="#fff" />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Txt size={11} weight="medium" color="rgba(255,255,255,0.72)" style={{ letterSpacing: 0.6 }}>
                  TODAY&apos;S SHIFT
                </Txt>
                <Txt size={15} weight="semibold" color="#fff">
                  {shift ? `${shift.name} · ${fmtHm(shift.start)} – ${fmtHm(shift.end)}` : 'No shift assigned'}
                </Txt>
                {shift && (
                  <Txt size={11.5} color="rgba(255,255,255,0.78)">
                    Grace {shift.grace_min} min
                  </Txt>
                )}
              </View>
            </LinearGradient>

            {onLeave ? (
              <View style={{ alignItems: 'center', paddingVertical: 24 }}>
                <View style={[styles.doneIcon, { backgroundColor: '#E0F3F6' }]}>
                  <Plane size={28} color="#0E8FA8" />
                </View>
                <Txt size={18} weight="semibold" style={{ marginTop: 12 }}>
                  You&apos;re on leave today
                </Txt>
                <Txt size={13} color={colors.muted} style={{ marginTop: 4 }}>
                  Enjoy your day off. No check-in needed.
                </Txt>
              </View>
            ) : (
              <>
                {(today.is_week_off || today.holiday) && !checkInAt && (
                  <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                    <Coffee size={16} color={colors.muted} />
                    <Txt size={13} color={colors.muted} style={{ flex: 1 }}>
                      {today.holiday ? `Today is a holiday (${today.holiday.name}).` : 'Today is your week off.'} Check in only if you are working today.
                    </Txt>
                  </View>
                )}

                {!done && <LocationBanner presence={presence} onRetry={retry} />}

                {done ? (
                  <View style={{ alignItems: 'center', paddingVertical: 24 }}>
                    <View style={styles.doneIcon}>
                      <PartyPopper size={30} color={colors.success} />
                    </View>
                    <Txt size={18} weight="semibold" style={{ marginTop: 12 }}>
                      You&apos;re done for today
                    </Txt>
                    <Txt size={13} color={colors.muted} style={{ marginTop: 4 }}>
                      {fmtTime(checkInAt)} – {fmtTime(checkOutAt)} · worked {fmtMinutes(worked)}
                    </Txt>
                  </View>
                ) : (
                  <View style={{ alignItems: 'center', paddingTop: 8 }}>
                    <Pressable
                      onPress={onPunch}
                      accessibilityRole="button"
                      accessibilityLabel={checkedIn ? 'Check out' : 'Check in'}
                      accessibilityState={{ disabled: !canPunch }}
                      style={({ pressed }) => [{ transform: [{ scale: pressed && canPunch ? 0.97 : 1 }] }, canPunch && (checkedIn ? styles.glowOut : styles.glowIn)]}
                    >
                      <LinearGradient
                        colors={canPunch ? (checkedIn ? ['#F08A3C', '#D9622A'] : ['#22B98A', colors.success]) : [colors.disabled, colors.disabled]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={[styles.punch, { width: size, height: size, borderRadius: size / 2 }]}
                      >
                        {checkedIn ? <LogOut size={32} color="#fff" /> : <LogIn size={32} color="#fff" />}
                        <Txt size={19} weight="semibold" color="#fff" style={{ marginTop: 8 }}>
                          {checkedIn ? 'Check Out' : 'Check In'}
                        </Txt>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
                          <Camera size={13} color="rgba(255,255,255,0.85)" />
                          <Txt size={11.5} weight="medium" color="rgba(255,255,255,0.85)">
                            Selfie required
                          </Txt>
                        </View>
                      </LinearGradient>
                    </Pressable>
                    <Txt size={15} weight="semibold" style={{ marginTop: 18, textAlign: 'center' }}>
                      {checkedIn
                        ? `Checked in at ${fmtTime(sessionInAt)}${sessions > 1 ? ` · session ${sessions}` : ''}`
                        : canCheckInAgain
                          ? `Checked out at ${fmtTime(checkOutAt)} · ${fmtMinutes(worked)} worked`
                          : "You haven't checked in yet"}
                    </Txt>
                    <Txt size={13} color={hint ? colors.danger : colors.muted} style={{ marginTop: 4, textAlign: 'center', maxWidth: 300 }}>
                      {hint ?? (canPunch ? `Tap the button to take your selfie and ${checkedIn ? 'check out' : 'check in'}.` : 'The button turns on when you are inside your site.')}
                    </Txt>
                    {checkedIn && presence.kind === 'inside' && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
                        <MapPin size={14} color={colors.muted} />
                        <Txt size={12.5} color={colors.muted}>
                          {presence.site}
                        </Txt>
                      </View>
                    )}
                    {checkedIn && (
                      <Button
                        title={onBreak ? 'End break' : 'Start break'}
                        variant={onBreak ? 'primary' : 'secondary'}
                        icon={<Coffee size={17} color={onBreak ? '#fff' : colors.ink} />}
                        onPress={onBreakPress}
                        style={{ marginTop: 16, alignSelf: 'stretch' }}
                      />
                    )}
                  </View>
                )}
              </>
            )}
          </View>
        )}
      </Card>

      {/* KPIs */}
      <View style={{ marginTop: 16 }}>
        <Grid2>
          <KpiCard
            label="Check in"
            value={fmtTime(checkInAt)}
            sub={checkInAt ? (lateMinutes > 0 ? `Late by ${fmtMinutes(lateMinutes)}` : 'On time') : 'Not checked in yet'}
            icon={(c) => <LogIn size={17} color={c} />}
            tone={checkInAt ? (lateMinutes > 0 ? 'amber' : 'green') : 'grey'}
          />
          <KpiCard
            label="Check out"
            value={fmtTime(checkOutAt)}
            sub={checkedIn ? 'Still checked in' : done ? 'Finished for today' : canCheckInAgain ? 'You can check in again' : '–'}
            icon={(c) => <LogOut size={17} color={c} />}
            tone={done ? 'navy' : 'grey'}
          />
          <KpiCard
            label="Worked today"
            value={fmtMinutes(worked)}
            sub={checkedIn ? (breakMin ? `Live · ${fmtMinutes(breakMin)} break` : 'Live, updates every minute') : 'Hours on site'}
            icon={(c) => <Timer size={17} color={c} />}
            tone="blue"
          />
          <KpiCard
            label="This month"
            value={month ? `${month.summary.present + month.summary.late} day${month.summary.present + month.summary.late === 1 ? '' : 's'}` : '–'}
            sub={month ? `${month.summary.late} late · ${month.summary.absent} absent` : 'Loading…'}
            icon={(c) => <CalendarCheck2 size={17} color={c} />}
            tone="purple"
          />
        </Grid2>
      </View>

      {/* Recent days */}
      <Card padded={false} style={{ marginTop: 16 }}>
        <CardHeader
          title="Recent days"
          subtitle="Your last days this month"
          icon={<CalendarCheck2 size={18} color={colors.primary} />}
          action={
            <Pressable onPress={() => router.navigate('/attendance')} hitSlop={8}>
              <Txt size={13} weight="semibold" color={colors.primary}>
                View all
              </Txt>
            </Pressable>
          }
        />
        {recent.length === 0 ? (
          <Txt size={13} color={colors.muted} style={{ padding: 16, textAlign: 'center' }}>
            {monthQ.isLoading ? 'Loading…' : 'Your attendance will show here.'}
          </Txt>
        ) : (
          recent.map((d, i) => (
            <Pressable
              key={d.date}
              onPress={() => router.navigate({ pathname: '/attendance', params: { date: d.date } })}
              style={({ pressed }) => [styles.dayRow, i < recent.length - 1 && styles.rowLine, pressed && { backgroundColor: colors.porcelain }]}
            >
              <View style={{ width: 64 }}>
                <Txt size={13.5} weight="semibold">
                  {fmtDate(d.date)}
                </Txt>
                <Txt size={12} color={colors.muted}>
                  {fmtWeekday(d.date)}
                </Txt>
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <StatusBadge status={d.status} />
                {d.check_in_at && (
                  <Txt size={12} color={colors.muted}>
                    {fmtTime(d.check_in_at)} – {fmtTime(d.check_out_at)}
                    {d.is_auto_checkout ? ' · auto' : ''}
                  </Txt>
                )}
              </View>
              <Txt size={13} weight="medium" color={d.worked_minutes ? colors.ink : colors.subtle}>
                {fmtMinutes(d.worked_minutes)}
              </Txt>
              <ChevronRight size={16} color={colors.subtle} />
            </Pressable>
          ))
        )}
      </Card>

      <Pressable onPress={() => router.push('/issue/report')} style={styles.report} accessibilityRole="button">
        <LifeBuoy size={16} color={colors.muted} />
        <Txt size={13} weight="medium" color={colors.muted}>
          Something not working? Report an issue
        </Txt>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  trip: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.purpleSoft, borderRadius: radius.lg, padding: 14, marginBottom: 12 },
  tripPending: { backgroundColor: colors.warningSoft },
  report: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, marginTop: 4 },
  travelAsk: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: 14, marginBottom: 12 },
  sync: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#E3E9F3', borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 11, marginBottom: 12 },
  failed: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, backgroundColor: colors.dangerSoft, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 11, marginBottom: 12 },
  shift: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12 },
  shiftIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  punch: { alignItems: 'center', justifyContent: 'center' },
  glowIn: { shadowColor: '#16A477', shadowOpacity: 0.35, shadowRadius: 17, shadowOffset: { width: 0, height: 14 }, elevation: 10, borderRadius: 999 },
  glowOut: { shadowColor: '#D9622A', shadowOpacity: 0.35, shadowRadius: 17, shadowOffset: { width: 0, height: 14 }, elevation: 10, borderRadius: 999 },
  doneIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.successSoft, alignItems: 'center', justifyContent: 'center' },
  dayRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 12 },
  rowLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
});
