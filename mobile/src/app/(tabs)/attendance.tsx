import { router, useLocalSearchParams } from 'expo-router';
import { CalendarDays, ChevronRight, ListChecks } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/app/AppHeader';
import { MonthCalendar } from '@/components/app/MonthCalendar';
import { Badge, BottomSheet, Button, Card, CardHeader, EmptyState, Grid2, PageTitle, Row, Screen, StatusBadge, Txt } from '@/components/ui';
import { punchTitles } from '@/constants/labels';
import { colors, radius, statusColors, statusLabels } from '@/constants/theme';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { errorMessage } from '@/lib/api/errors';
import { useDay, useMe, useMonth, useSignedUrl } from '@/lib/api/queries';
import { addDays, fmtDate, fmtLongDate, fmtMinutes, fmtTime, fmtWeekday, fromYmd, todayYmd } from '@/lib/format';
import type { AttendanceStatus, DayPunch, MonthDay, MonthSummary } from '@/types/api';

const SUMMARY: { key: keyof MonthSummary; status: AttendanceStatus }[] = [
  { key: 'present', status: 'PRESENT' },
  { key: 'late', status: 'LATE' },
  { key: 'half_day', status: 'HALF_DAY' },
  { key: 'absent', status: 'ABSENT' },
  { key: 'missed_checkout', status: 'MISSED_CHECKOUT' },
  { key: 'on_leave', status: 'ON_LEAVE' },
  { key: 'week_off', status: 'WEEK_OFF' },
  { key: 'holiday', status: 'HOLIDAY' },
];

/** Days a correction can still be asked for (setting regularization_window_days). */
const CORRECTION_WINDOW = 7;

/** M8: My attendance. Month calendar coloured by status, summary counts, tap a day for detail. */
export default function AttendanceScreen() {
  const { date: linked } = useLocalSearchParams<{ date?: string }>();
  const today = todayYmd();
  const thisMonth = today.slice(0, 7);
  const [month, setMonth] = useState(linked?.slice(0, 7) ?? thisMonth);
  const [open, setOpen] = useState<string | null>(linked ?? null);
  const weekOffs = useMe().data?.shift?.week_off_days ?? [];

  // Opened from Home's "Recent days": follow the date once, then clear it from the URL.
  const [seen, setSeen] = useState(linked);
  if (linked !== seen) {
    setSeen(linked);
    if (linked) {
      setMonth(linked.slice(0, 7));
      setOpen(linked);
    }
  }
  useEffect(() => {
    if (linked) router.setParams({ date: undefined });
  }, [linked]);

  const q = useMonth(month);
  const pull = usePullRefresh(() => q.refetch());
  const days = useMemo(() => q.data?.days ?? [], [q.data]);
  const byDate = useMemo(() => new Map(days.map((d) => [d.date, d])), [days]);
  const summary = q.data?.summary;
  const list = [...days].reverse();

  return (
    <Screen header={<AppHeader />} refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} tintColor={colors.primary} />}>
      <PageTitle title="My attendance" subtitle="Your month at a glance. Tap a day to see its punches." />

      <Card>
        <MonthCalendar
          month={month}
          onMonthChange={setMonth}
          maxMonth={thisMonth}
          today={today}
          isDisabled={(d) => d > today}
          colorOf={(d) => {
            const day = byDate.get(d);
            return day ? statusColors[day.status] : null;
          }}
          mutedOf={(d) => !byDate.has(d) && weekOffs.includes(fromYmd(d).getDay())}
          onPress={setOpen}
        />
        <View style={styles.legend}>
          {(Object.keys(statusColors) as AttendanceStatus[]).map((s) => (
            <View key={s} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <View style={[styles.dot, { backgroundColor: statusColors[s] }]} />
              <Txt size={11.5} color={colors.muted}>
                {statusLabels[s]}
              </Txt>
            </View>
          ))}
        </View>
      </Card>

      {/* HIS-03 summary */}
      <View style={{ marginTop: 16 }}>
        {q.isError ? (
          <Card style={{ alignItems: 'center', gap: 10 }}>
            <Txt size={13.5} color={colors.muted} style={{ textAlign: 'center' }}>
              {errorMessage(q.error)}
            </Txt>
            <Button title="Try again" variant="secondary" onPress={() => void q.refetch()} />
          </Card>
        ) : (
          <Grid2 gap={10}>
            {SUMMARY.map((s) => (
              <View key={s.key} style={styles.stat}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View style={[styles.dot, { backgroundColor: statusColors[s.status] }]} />
                  <Txt size={12} weight="medium" color={colors.muted} numberOfLines={1}>
                    {statusLabels[s.status]}
                  </Txt>
                </View>
                <Txt size={22} weight="semibold" style={{ marginTop: 2 }}>
                  {summary ? summary[s.key] : '–'}
                </Txt>
              </View>
            ))}
            <View style={[styles.stat, { backgroundColor: colors.primarySoft, borderColor: '#CFDDF3' }]}>
              <Txt size={12} weight="medium" color={colors.primary}>
                Total hours
              </Txt>
              <Txt size={22} weight="semibold" color={colors.primary} style={{ marginTop: 2 }}>
                {summary ? fmtMinutes(summary.total_minutes) : '–'}
              </Txt>
            </View>
          </Grid2>
        )}
      </View>

      <Card padded={false} style={{ marginTop: 16 }}>
        <CardHeader title="Days" subtitle={`${list.length} day${list.length === 1 ? '' : 's'} recorded`} icon={<ListChecks size={18} color={colors.primary} />} />
        {q.isLoading ? (
          <ActivityIndicator color={colors.primary} style={{ padding: 24 }} />
        ) : list.length === 0 ? (
          <EmptyState title="No attendance this month yet" icon={<CalendarDays size={22} color={colors.subtle} />} />
        ) : (
          list.map((d, i) => <DayRow key={d.date} day={d} last={i === list.length - 1} onPress={() => setOpen(d.date)} />)
        )}
      </Card>

      <DaySheet date={open} onClose={() => setOpen(null)} />
    </Screen>
  );
}

function DayRow({ day: d, last, onPress }: { day: MonthDay; last: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, !last && styles.line, pressed && { backgroundColor: colors.porcelain }]}>
      <View style={{ width: 60 }}>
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
            {d.status === 'LATE' ? ` · late ${fmtMinutes(d.late_minutes)}` : ''}
          </Txt>
        )}
      </View>
      <Txt size={13} weight="medium" color={d.worked_minutes ? colors.ink : colors.subtle}>
        {fmtMinutes(d.worked_minutes)}
      </Txt>
      <ChevronRight size={16} color={colors.subtle} />
    </Pressable>
  );
}

const SOURCE: Record<DayPunch['source'], string | null> = { MOBILE: null, AUTO: 'Auto', MANUAL: 'Edited by HR', OFFLINE_SYNC: 'Offline', REGULARIZATION: 'Correction' };

/** HIS-02: check-in/out time, site, worked hours, status, late minutes, and every punch with its selfie. */
function DaySheet({ date, onClose }: { date: string | null; onClose: () => void }) {
  const q = useDay(date);
  const d = q.data;
  const canCorrect = !!d && !!date && date >= addDays(todayYmd(), -CORRECTION_WINDOW) && date < todayYmd() && (d.status === 'ABSENT' || d.status === 'MISSED_CHECKOUT' || d.is_auto_checkout);
  return (
    <BottomSheet open={!!date} onClose={onClose} title={date ? fmtLongDate(date) : ''}>
      {q.isLoading ? (
        <ActivityIndicator color={colors.primary} style={{ paddingVertical: 32 }} />
      ) : q.isError ? (
        <Txt size={13.5} color={colors.muted} style={{ textAlign: 'center', paddingVertical: 32 }}>
          {errorMessage(q.error)}
        </Txt>
      ) : !d ? (
        <Txt size={13.5} color={colors.muted} style={{ textAlign: 'center', paddingVertical: 32 }}>
          No attendance was recorded for this day.
        </Txt>
      ) : (
        <View style={{ gap: 14, paddingBottom: 8 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            <StatusBadge status={d.status} />
            {d.is_auto_checkout && <Badge label="Auto check-out" tone="purple" />}
            {d.is_manually_edited && <Badge label="Edited by HR" tone="blue" />}
            {d.worked_on_off_day && <Badge label="Worked on an off day" tone="orange" />}
          </View>
          <Grid2 gap={8}>
            <Stat label="Check in" value={fmtTime(d.check_in_at)} />
            <Stat label="Check out" value={fmtTime(d.check_out_at)} />
            <Stat label="Worked" value={fmtMinutes(d.worked_minutes)} />
            <Stat label="Late" value={fmtMinutes(d.late_minutes)} warn={d.late_minutes > 0} />
          </Grid2>
          <View style={styles.box}>
            <Row label="Check-in site" value={d.check_in_site?.name ?? '–'} />
            {d.check_out_site && d.check_out_site.id !== d.check_in_site?.id && <Row label="Check-out site" value={d.check_out_site.name} />}
            <Row label="Shift" value={d.shift?.name ?? '–'} />
            <Row label="Break" value={fmtMinutes(d.break_minutes)} />
            {d.early_exit_minutes > 0 && <Row label="Left early" value={`${d.early_exit_minutes} min`} />}
            <Row label="Remarks" value={d.remarks || (d.is_auto_checkout ? 'Closed automatically after shift end' : '–')} last />
          </View>
          {d.punches.length > 0 && (
            <View style={styles.box}>
              {d.punches.map((p, i) => (
                <PunchRow key={p.id} punch={p} last={i === d.punches.length - 1} />
              ))}
            </View>
          )}
          {canCorrect && (
            <Pressable
              onPress={() => {
                onClose();
                router.push({ pathname: '/regularization/new', params: { date: d.date, type: d.status === 'ABSENT' ? 'MISSED_CHECK_IN' : 'MISSED_CHECK_OUT' } });
              }}
              style={styles.fix}
            >
              <Txt size={13.5} weight="semibold" color={colors.primary} style={{ flex: 1 }}>
                Something wrong? Request a correction
              </Txt>
              <ChevronRight size={16} color={colors.primary} />
            </Pressable>
          )}
        </View>
      )}
    </BottomSheet>
  );
}

function PunchRow({ punch: p, last }: { punch: DayPunch; last: boolean }) {
  const selfie = useSignedUrl(p.selfie_key).data;
  const tag = p.is_offline ? 'Offline' : SOURCE[p.source];
  return (
    <View style={[styles.punch, !last && styles.line]}>
      {selfie ? <Image source={{ uri: selfie }} style={styles.thumb} /> : <View style={[styles.thumb, { backgroundColor: colors.porcelain }]} />}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt size={13.5} weight="semibold">
          {punchTitles[p.punch_type]}
        </Txt>
        <Txt size={12} color={colors.muted}>
          {fmtTime(p.server_time)}
          {p.site ? ` · ${p.site.name}` : ''}
        </Txt>
      </View>
      {tag && <Badge label={tag} tone={p.is_offline ? 'navy' : 'grey'} />}
    </View>
  );
}

function Stat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <View style={[styles.statBox, warn && { backgroundColor: colors.warningSoft }]}>
      <Txt size={12} color={colors.muted}>
        {label}
      </Txt>
      <Txt size={16} weight="semibold" color={warn ? colors.warningInk : colors.ink} style={{ marginTop: 2 }}>
        {value}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, paddingTop: 12, marginTop: 8 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  stat: { flexBasis: '30%', flexGrow: 1, minWidth: 100, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingHorizontal: 12, paddingVertical: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 12 },
  line: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  box: { borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, overflow: 'hidden' },
  statBox: { flexBasis: '47%', flexGrow: 1, backgroundColor: colors.porcelain, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10 },
  fix: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primarySoft, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12 },
  punch: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 10 },
  thumb: { width: 40, height: 40, borderRadius: 20 },
});
