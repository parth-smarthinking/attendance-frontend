import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { CalendarPlus, ChevronRight, ClipboardPen, FileClock, MapPin, Paperclip, Plane, PlaneTakeoff } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/app/AppHeader';
import { BottomSheet, Button, Card, CardHeader, EmptyState, ErrorText, PageTitle, RequestBadge, Row, Screen, Segmented, Txt } from '@/components/ui';
import { regTypeLabels } from '@/constants/labels';
import { colors, radius, shadow } from '@/constants/theme';
import { cancelLeave, cancelTravelRequest, getSignedUrl } from '@/lib/api/endpoints';
import { errorMessage } from '@/lib/api/errors';
import { keys, useLeaveBalances, useLeaveRequests, useRegularizations, useTravelRequests } from '@/lib/api/queries';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { fmtDate, fmtLongDate, fmtTime, todayYmd, toYmd } from '@/lib/format';
import type { LeaveRequest, Regularization, TravelRequest } from '@/types/api';

const range = (r: LeaveRequest) => (r.from_date === r.to_date ? fmtDate(r.from_date) : `${fmtDate(r.from_date)} – ${fmtDate(r.to_date)}`);
const daysLabel = (n: number) => `${n} day${n === 1 ? '' : 's'}`;
const half = (r: LeaveRequest) => (r.half_day_part === 'FIRST_HALF' ? 'first' : 'second');

/** Phase 2: Leave home (balances + list) and Regularization list, with Apply / New buttons. */
export default function RequestsScreen() {
  const [tab, setTab] = useState<'leave' | 'corrections' | 'travel'>('leave');
  const year = new Date().getFullYear();
  const balances = useLeaveBalances(year);
  const requests = useLeaveRequests();
  const regs = useRegularizations();
  const travel = useTravelRequests();
  const pull = usePullRefresh(() => Promise.all([balances.refetch(), requests.refetch(), regs.refetch(), travel.refetch()]));
  return (
    <Screen
      header={<AppHeader />}
      refreshControl={
        <RefreshControl
          refreshing={pull.refreshing}
          onRefresh={pull.onRefresh}
          tintColor={colors.primary}
        />
      }
    >
      <PageTitle title="Requests" subtitle="Apply for leave, correct a day's attendance, or ask to travel." />
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: 'leave', label: 'Leave' },
          { value: 'corrections', label: 'Corrections' },
          { value: 'travel', label: 'Travel' },
        ]}
      />
      <View style={{ height: 16 }} />
      {tab === 'leave' ? <LeaveTab year={year} /> : tab === 'corrections' ? <CorrectionsTab /> : <TravelTab />}
    </Screen>
  );
}

function LeaveTab({ year }: { year: number }) {
  const balancesQ = useLeaveBalances(year);
  const requestsQ = useLeaveRequests();
  const balances = (balancesQ.data ?? []).filter((b) => b.leave_type.is_active && (b.leave_type.yearly_quota > 0 || b.balance !== 0));
  const requests = requestsQ.data ?? [];
  const [open, setOpen] = useState<LeaveRequest | null>(null);

  return (
    <>
      <Txt size={14} weight="semibold" style={{ marginBottom: 10 }}>
        Balances {year}
      </Txt>
      {balancesQ.isLoading ? (
        <ActivityIndicator color={colors.primary} style={{ paddingVertical: 24 }} />
      ) : balancesQ.isError ? (
        <ErrorText>{errorMessage(balancesQ.error)}</ErrorText>
      ) : balances.length === 0 ? (
        <Txt size={13} color={colors.muted}>
          No leave types are set up yet. Ask HR.
        </Txt>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingRight: 4, paddingBottom: 4 }} style={{ marginHorizontal: -16 }}>
          <View style={{ width: 6 }} />
          {balances.map((b) => {
            const total = b.opening + b.credited + b.adjusted;
            return (
              <View key={b.id} style={styles.balance}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  <Txt size={12.5} weight="medium" color={colors.muted} numberOfLines={1} style={{ flex: 1 }}>
                    {b.leave_type.name}
                  </Txt>
                  <Txt size={11} weight="semibold" color={colors.primary}>
                    {b.leave_type.code}
                  </Txt>
                </View>
                <Txt size={26} weight="semibold" style={{ marginTop: 4, letterSpacing: -0.5, lineHeight: 32 }}>
                  {b.balance}
                  <Txt size={13} color={colors.subtle}> / {total}</Txt>
                </Txt>
                <View style={styles.bar}>
                  <View style={[styles.barFill, { width: `${Math.min(100, (b.used / Math.max(1, total)) * 100)}%` }]} />
                </View>
                <Txt size={11.5} color={colors.muted} style={{ marginTop: 6 }}>
                  {b.used} used
                </Txt>
              </View>
            );
          })}
        </ScrollView>
      )}

      <Button title="Apply leave" size="lg" icon={<CalendarPlus size={18} color="#fff" />} onPress={() => router.push('/leave/apply')} style={{ marginTop: 16 }} />

      <Card padded={false} style={{ marginTop: 16 }}>
        <CardHeader title="My leave requests" subtitle={`${requests.length} request${requests.length === 1 ? '' : 's'}`} icon={<Plane size={18} color={colors.primary} />} />
        {requestsQ.isLoading ? (
          <ActivityIndicator color={colors.primary} style={{ padding: 24 }} />
        ) : requests.length === 0 ? (
          <EmptyState title="No leave requests yet" text="Requests you apply for will show here." />
        ) : (
          requests.map((r, i) => (
            <Pressable key={r.id} onPress={() => setOpen(r)} style={({ pressed }) => [styles.item, i < requests.length - 1 && styles.line, pressed && { backgroundColor: colors.porcelain }]}>
              <View style={{ flex: 1, gap: 3 }}>
                <Txt size={14} weight="semibold">
                  {r.leave_type.name}
                </Txt>
                <Txt size={12.5} color={colors.muted}>
                  {range(r)} · {r.is_half_day ? `Half day (${half(r)} half)` : daysLabel(r.days)}
                </Txt>
              </View>
              <RequestBadge status={r.status} />
              <ChevronRight size={16} color={colors.subtle} />
            </Pressable>
          ))
        )}
      </Card>

      <LeaveSheet request={open} onClose={() => setOpen(null)} />
    </>
  );
}

function LeaveSheet({ request: r, onClose }: { request: LeaveRequest | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const cancel = useMutation({
    mutationFn: (id: string) => cancelLeave(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: keys.leaveRequests });
      void qc.invalidateQueries({ queryKey: ['leave-balances'] });
      onClose();
    },
    onError: (e) => setError(errorMessage(e)),
  });
  const cancellable = !!r && (r.status === 'PENDING' || (r.status === 'APPROVED' && r.from_date > todayYmd()));

  function confirmCancel() {
    if (!r) return;
    Alert.alert('Cancel this leave?', 'Your admin will be told. Approved days go back to your balance.', [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Cancel leave', style: 'destructive', onPress: () => cancel.mutate(r.id) },
    ]);
  }

  async function openAttachment(key: string) {
    try {
      const { url } = await getSignedUrl(key);
      if (url) await Linking.openURL(url);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <BottomSheet
      open={!!r}
      onClose={() => {
        setError(null);
        onClose();
      }}
      title={r?.leave_type.name ?? ''}
      footer={cancellable ? <Button title="Cancel leave" variant="secondary" size="lg" onPress={confirmCancel} loading={cancel.isPending} /> : undefined}
    >
      {r && (
        <View style={{ gap: 14 }}>
          <RequestBadge status={r.status} />
          <View style={styles.box}>
            <Row label="From" value={fmtLongDate(r.from_date)} />
            <Row label="To" value={fmtLongDate(r.to_date)} />
            <Row label="Days" value={r.is_half_day ? `0.5 (${half(r)} half)` : String(r.days)} />
            <Row label="Applied on" value={fmtDate(toYmd(new Date(r.created_at)))} />
            <Row label="Reason" value={r.reason} last={!r.approver && !r.attachment_key} />
            {r.attachment_key && (
              <Row
                icon={<Paperclip size={16} color={colors.subtle} />}
                label="Attachment"
                value={
                  <Txt size={13.5} weight="semibold" color={colors.primary}>
                    Open
                  </Txt>
                }
                onPress={() => void openAttachment(r.attachment_key!)}
                last={!r.approver}
              />
            )}
            {r.approver && <Row label={r.status === 'REJECTED' ? 'Rejected by' : 'Decided by'} value={r.approver.fullName} last={!r.approver_remark} />}
            {r.approver_remark && <Row label="Remark" value={r.approver_remark} last />}
          </View>
          <ErrorText>{error}</ErrorText>
        </View>
      )}
    </BottomSheet>
  );
}

function CorrectionsTab() {
  const q = useRegularizations();
  const items = q.data ?? [];
  const [open, setOpen] = useState<Regularization | null>(null);
  return (
    <>
      <View style={styles.explain}>
        <FileClock size={20} color={colors.primary} />
        <Txt size={13} color={colors.ink} style={{ flex: 1 }}>
          Forgot to punch, or a wrong time was recorded? Ask your admin to correct that day (last 7 days, up to 3 a month). Approved corrections update your attendance.
        </Txt>
      </View>
      <Button title="New correction" size="lg" icon={<ClipboardPen size={18} color="#fff" />} onPress={() => router.push('/regularization/new')} style={{ marginTop: 14 }} />

      <Card padded={false} style={{ marginTop: 16 }}>
        <CardHeader title="My corrections" subtitle={`${items.length} request${items.length === 1 ? '' : 's'}`} icon={<ClipboardPen size={18} color={colors.primary} />} />
        {q.isLoading ? (
          <ActivityIndicator color={colors.primary} style={{ padding: 24 }} />
        ) : items.length === 0 ? (
          <EmptyState title="No corrections yet" />
        ) : (
          items.map((r, i) => (
            <Pressable key={r.id} onPress={() => setOpen(r)} style={({ pressed }) => [styles.item, i < items.length - 1 && styles.line, pressed && { backgroundColor: colors.porcelain }]}>
              <View style={{ flex: 1, gap: 3 }}>
                <Txt size={14} weight="semibold">
                  {regTypeLabels[r.reg_type]}
                </Txt>
                <Txt size={12.5} color={colors.muted}>
                  {fmtDate(r.attendance_date)} · {[r.requested_check_in && `In ${fmtTime(r.requested_check_in)}`, r.requested_check_out && `Out ${fmtTime(r.requested_check_out)}`].filter(Boolean).join(', ')}
                </Txt>
              </View>
              <RequestBadge status={r.status} />
              <ChevronRight size={16} color={colors.subtle} />
            </Pressable>
          ))
        )}
      </Card>

      <BottomSheet open={!!open} onClose={() => setOpen(null)} title={open ? regTypeLabels[open.reg_type] : ''}>
        {open && (
          <View style={{ gap: 14 }}>
            <RequestBadge status={open.status} />
            <View style={styles.box}>
              <Row label="Date" value={fmtLongDate(open.attendance_date)} />
              {open.requested_check_in && <Row label="Check in" value={fmtTime(open.requested_check_in)} />}
              {open.requested_check_out && <Row label="Check out" value={fmtTime(open.requested_check_out)} />}
              <Row label="Site" value={open.site?.name ?? '–'} />
              <Row label="Requested on" value={fmtDate(toYmd(new Date(open.created_at)))} />
              <Row label="Reason" value={open.reason} last={!open.approver} />
              {open.approver && <Row label="Decided by" value={open.approver.fullName} last={!open.approver_remark} />}
              {open.approver_remark && <Row label="Remark" value={open.approver_remark} last />}
            </View>
          </View>
        )}
      </BottomSheet>
    </>
  );
}

const tripRange = (t: TravelRequest) => (t.start_date === t.end_date ? fmtDate(t.start_date) : `${fmtDate(t.start_date)} – ${fmtDate(t.end_date)}`);
const placeSub = (d: TravelRequest['destinations'][number]) =>
  d.site ? `Site ${d.site.code}` : `${d.address ?? 'Picked place'} · within ${d.radius_m >= 1000 ? `${d.radius_m / 1000} km` : `${d.radius_m} m`}`;

function TravelTab() {
  const q = useTravelRequests();
  const items = q.data ?? [];
  const [open, setOpen] = useState<TravelRequest | null>(null);
  return (
    <>
      <View style={styles.explain}>
        <PlaneTakeoff size={20} color={colors.primary} />
        <Txt size={13} color={colors.ink} style={{ flex: 1 }}>
          Going to a client or another city? Ask first, with the places you will visit. Once your admin approves, you can check in and out at those places on the trip&apos;s days.
        </Txt>
      </View>
      <Button title="New travel request" size="lg" icon={<Plane size={18} color="#fff" />} onPress={() => router.push('/travel/new')} style={{ marginTop: 14 }} />

      <Card padded={false} style={{ marginTop: 16 }}>
        <CardHeader title="My trips" subtitle={`${items.length} request${items.length === 1 ? '' : 's'}`} icon={<Plane size={18} color={colors.primary} />} />
        {q.isLoading ? (
          <ActivityIndicator color={colors.primary} style={{ padding: 24 }} />
        ) : q.isError ? (
          <View style={{ padding: 16 }}>
            <ErrorText>{errorMessage(q.error)}</ErrorText>
          </View>
        ) : items.length === 0 ? (
          <EmptyState title="No travel requests yet" text="Trips you ask for will show here." />
        ) : (
          items.map((t, i) => (
            <Pressable key={t.id} onPress={() => setOpen(t)} style={({ pressed }) => [styles.item, i < items.length - 1 && styles.line, pressed && { backgroundColor: colors.porcelain }]}>
              <View style={{ flex: 1, gap: 3 }}>
                <Txt size={14} weight="semibold" numberOfLines={1}>
                  {t.destinations.map((d) => d.name).join(' → ')}
                </Txt>
                <Txt size={12.5} color={colors.muted}>
                  {tripRange(t)}
                </Txt>
              </View>
              <RequestBadge status={t.status} />
              <ChevronRight size={16} color={colors.subtle} />
            </Pressable>
          ))
        )}
      </Card>

      <TravelSheet trip={open} onClose={() => setOpen(null)} />
    </>
  );
}

function TravelSheet({ trip: t, onClose }: { trip: TravelRequest | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const cancel = useMutation({
    mutationFn: (id: string) => cancelTravelRequest(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: keys.travel });
      void qc.invalidateQueries({ queryKey: keys.travelToday });
      onClose();
    },
    onError: (e) => setError(errorMessage(e)),
  });
  const cancellable = !!t && (t.status === 'PENDING' || (t.status === 'APPROVED' && t.end_date >= todayYmd()));

  function confirmCancel() {
    if (!t) return;
    Alert.alert('Cancel this trip?', 'Your admin will see it as cancelled. Check-in at its places stops.', [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Cancel trip', style: 'destructive', onPress: () => cancel.mutate(t.id) },
    ]);
  }

  return (
    <BottomSheet
      open={!!t}
      onClose={() => {
        setError(null);
        onClose();
      }}
      title="Travel request"
      footer={cancellable ? <Button title="Cancel trip" variant="secondary" size="lg" onPress={confirmCancel} loading={cancel.isPending} /> : undefined}
    >
      {t && (
        <View style={{ gap: 14 }}>
          <RequestBadge status={t.status} />
          <View style={styles.box}>
            <Row label="From" value={fmtLongDate(t.start_date)} />
            <Row label="To" value={fmtLongDate(t.end_date)} />
            <Row label="Purpose" value={t.purpose} />
            <Row label="Asked on" value={fmtDate(toYmd(new Date(t.created_at)))} last={!t.approver} />
            {t.approver && <Row label={t.status === 'REJECTED' ? 'Rejected by' : 'Decided by'} value={t.approver.full_name} last={!t.approver_remark} />}
            {t.approver_remark && <Row label="Remark" value={t.approver_remark} last />}
          </View>
          <View style={styles.box}>
            {t.destinations.map((d, i) => (
              <Row
                key={d.id}
                icon={<MapPin size={16} color={colors.primary} />}
                label={`${i + 1}. ${d.name}`}
                value={
                  <Txt size={12} color={colors.muted} numberOfLines={2} style={{ maxWidth: 170, textAlign: 'right' }}>
                    {placeSub(d)}
                  </Txt>
                }
                onPress={d.lat !== null && d.lng !== null ? () => void Linking.openURL(`https://www.google.com/maps?q=${d.lat},${d.lng}`) : undefined}
                last={i === t.destinations.length - 1}
              />
            ))}
          </View>
          <ErrorText>{error}</ErrorText>
        </View>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  balance: { width: 168, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, padding: 14, ...shadow },
  bar: { height: 5, borderRadius: 3, backgroundColor: colors.primarySoft, marginTop: 10, overflow: 'hidden' },
  barFill: { height: 5, borderRadius: 3, backgroundColor: colors.primary },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 13 },
  line: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  box: { borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, overflow: 'hidden' },
  explain: { flexDirection: 'row', gap: 12, backgroundColor: colors.primarySoft, borderRadius: radius.lg, padding: 14 },
});
