import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { CalendarDays, Clock3 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { MonthCalendar } from '@/components/app/MonthCalendar';
import { StackHeader } from '@/components/app/StackHeader';
import { BottomSheet, Button, Chip, ErrorText, FieldLabel, Input, Screen, SelectField, Txt } from '@/components/ui';
import { regTypeLabels } from '@/constants/labels';
import { colors, radius } from '@/constants/theme';
import { useFormError } from '@/hooks/use-form-error';
import { createRegularization } from '@/lib/api/endpoints';
import { errorMessage } from '@/lib/api/errors';
import { keys, refreshAttendance, useMe } from '@/lib/api/queries';
import { addDays, fmtHm, fmtLongDate, fromYmd, todayYmd } from '@/lib/format';
import type { RegType } from '@/types/api';

const SLOTS = Array.from({ length: 18 * 4 }, (_, i) => {
  const m = 6 * 60 + i * 15;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
});
/** How far back a correction can be asked for (setting regularization_window_days). */
const WINDOW_DAYS = 7;

/** 'YYYY-MM-DD' + 'HH:mm' in the phone's time zone -> ISO with offset, as the server expects. */
function at(date: string, hm: string) {
  const [h, m] = hm.split(':').map(Number);
  const d = fromYmd(date);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}

/** Phase 2: Regularization form. Date, type, requested in/out, site, reason. */
export default function NewCorrectionScreen() {
  const qc = useQueryClient();
  const params = useLocalSearchParams<{ date?: string; type?: RegType }>();
  const today = todayYmd();
  const sites = useMe().data?.sites ?? [];
  const [date, setDate] = useState<string | null>(params.date ?? null);
  const [type, setType] = useState<RegType>(params.type ?? 'MISSED_CHECK_IN');
  const [checkIn, setCheckIn] = useState<string | null>(null);
  const [checkOut, setCheckOut] = useState<string | null>(null);
  const [siteId, setSiteId] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [sheet, setSheet] = useState<null | 'date' | 'in' | 'out'>(null);
  const [month, setMonth] = useState((params.date ?? today).slice(0, 7));
  const [error, setError] = useFormError([date, type, checkIn, checkOut, siteId, reason]);
  const [busy, setBusy] = useState(false);

  const site = sites.find((s) => s.id === siteId) ?? sites.find((s) => s.is_primary) ?? sites[0];
  const showIn = type !== 'MISSED_CHECK_OUT';
  const showOut = type !== 'MISSED_CHECK_IN';
  const minDate = addDays(today, -WINDOW_DAYS);

  async function submit() {
    if (!date) return setError('Pick the day to correct.');
    if (type === 'MISSED_CHECK_IN' && !checkIn) return setError('Pick the check-in time.');
    if (type === 'MISSED_CHECK_OUT' && !checkOut) return setError('Pick the check-out time.');
    if (type === 'WRONG_TIME' && !checkIn && !checkOut) return setError('Pick the correct check-in or check-out time.');
    if (checkIn && checkOut && checkOut <= checkIn) return setError('Check-out must be after check-in.');
    if (!site) return setError('You have no site assigned. Ask HR.');
    if (!reason.trim()) return setError('Explain what happened in a few words.');
    setError(null);
    setBusy(true);
    try {
      await createRegularization({
        attendance_date: date,
        reg_type: type,
        requested_check_in: showIn && checkIn ? at(date, checkIn) : undefined,
        requested_check_out: showOut && checkOut ? at(date, checkOut) : undefined,
        site_id: site.id,
        reason: reason.trim(),
      });
      void qc.invalidateQueries({ queryKey: keys.regularizations });
      refreshAttendance();
      router.back();
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <Screen header={<StackHeader title="New correction" close modal />} bottomInset>
      <FieldLabel hint={`Last ${WINDOW_DAYS} days`}>Day</FieldLabel>
      <SelectField icon={<CalendarDays size={18} color={colors.subtle} />} value={date ? fmtLongDate(date) : null} placeholder="Pick the day" onPress={() => setSheet('date')} />

      <FieldLabel>What happened</FieldLabel>
      <View style={styles.wrap}>
        {(Object.keys(regTypeLabels) as RegType[]).map((t) => (
          <Chip key={t} label={regTypeLabels[t]} selected={t === type} onPress={() => setType(t)} />
        ))}
      </View>

      <View style={{ flexDirection: 'row', gap: 12 }}>
        {showIn && (
          <View style={{ flex: 1 }}>
            <FieldLabel hint={type === 'WRONG_TIME' ? 'If wrong' : undefined}>Check in</FieldLabel>
            <SelectField icon={<Clock3 size={18} color={colors.subtle} />} value={checkIn ? fmtHm(checkIn) : null} placeholder="Time" onPress={() => setSheet('in')} />
          </View>
        )}
        {showOut && (
          <View style={{ flex: 1 }}>
            <FieldLabel hint={type === 'WRONG_TIME' ? 'If wrong' : undefined}>Check out</FieldLabel>
            <SelectField icon={<Clock3 size={18} color={colors.subtle} />} value={checkOut ? fmtHm(checkOut) : null} placeholder="Time" onPress={() => setSheet('out')} />
          </View>
        )}
      </View>

      <FieldLabel>Site</FieldLabel>
      <View style={styles.wrap}>
        {sites.map((s) => (
          <Chip key={s.id} label={s.name} selected={s.id === site?.id} onPress={() => setSiteId(s.id)} />
        ))}
      </View>

      <FieldLabel>Reason</FieldLabel>
      <Input value={reason} onChangeText={setReason} placeholder="For example: phone battery died before check-out" multiline maxLength={2000} />

      <ErrorText>{error}</ErrorText>
      <Button title="Send to manager" size="lg" onPress={() => void submit()} loading={busy} style={{ marginTop: 24 }} />

      <BottomSheet open={sheet === 'date'} onClose={() => setSheet(null)} title="Pick the day">
        <MonthCalendar
          month={month}
          onMonthChange={setMonth}
          minMonth={minDate.slice(0, 7)}
          maxMonth={today.slice(0, 7)}
          today={today}
          selected={{ from: date, to: date }}
          isDisabled={(d) => d < minDate || d >= today}
          onPress={(d) => {
            setDate(d);
            setSheet(null);
          }}
        />
        <Txt size={12} color={colors.muted} style={{ marginTop: 8 }}>
          Today can&apos;t be corrected. Use Check In on Home instead.
        </Txt>
      </BottomSheet>

      <BottomSheet open={sheet === 'in' || sheet === 'out'} onClose={() => setSheet(null)} title={sheet === 'in' ? 'Check-in time' : 'Check-out time'}>
        <View style={styles.slots}>
          {SLOTS.map((s) => {
            const selected = (sheet === 'in' ? checkIn : checkOut) === s;
            return (
              <Pressable
                key={s}
                onPress={() => {
                  if (sheet === 'in') setCheckIn(s);
                  else setCheckOut(s);
                  setSheet(null);
                }}
                style={[styles.slot, selected && { backgroundColor: colors.primary, borderColor: colors.primary }]}
              >
                <Txt size={13} weight="medium" color={selected ? '#fff' : colors.ink}>
                  {fmtHm(s)}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 8 },
  slot: { flexBasis: '22%', flexGrow: 1, height: 40, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.lineStrong, alignItems: 'center', justifyContent: 'center' },
});
