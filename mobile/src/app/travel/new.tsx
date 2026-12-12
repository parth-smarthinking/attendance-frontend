import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Building2, CalendarDays, Check } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { MonthCalendar } from '@/components/app/MonthCalendar';
import { StackHeader } from '@/components/app/StackHeader';
import { BottomSheet, Button, Chip, ErrorText, FieldLabel, Input, Screen, SelectField, Txt } from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import { useFormError } from '@/hooks/use-form-error';
import { createTravelRequest } from '@/lib/api/endpoints';
import { errorMessage } from '@/lib/api/errors';
import { keys, useTravelSites } from '@/lib/api/queries';
import { addDays, fmtLongDate, todayYmd } from '@/lib/format';

/** How far ahead a visit can be asked for. */
const MAX_AHEAD_DAYS = 31;

/**
 * Travel request: the admin sends the employee to another site. The employee picks the site, the day and why; their
 * admin is told and approves. On that day the app shows "On travel" and check-in works at that site.
 */
export default function NewTravelScreen() {
  const qc = useQueryClient();
  const sites = useTravelSites();
  const today = todayYmd();
  const tomorrow = addDays(today, 1);
  const [siteId, setSiteId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [date, setDate] = useState(today);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [picking, setPicking] = useState(false);
  const [purpose, setPurpose] = useState('');
  const [error, setError] = useFormError([siteId, date, purpose]);
  const [busy, setBusy] = useState(false);

  const list = (sites.data ?? []).filter((s) => {
    const q = query.trim().toLowerCase();
    return !q || s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q) || (s.address ?? '').toLowerCase().includes(q);
  });

  async function submit() {
    if (!siteId) return setError('Pick the site you are going to.');
    if (!purpose.trim()) return setError('Say why you are going, for example who sent you.');
    setError(null);
    setBusy(true);
    try {
      await createTravelRequest({ start_date: date, end_date: date, purpose: purpose.trim(), destinations: [{ site_id: siteId }] });
      void qc.invalidateQueries({ queryKey: keys.travel });
      void qc.invalidateQueries({ queryKey: keys.travelToday });
      router.back();
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <Screen header={<StackHeader title="Request travel" close modal />} bottomInset>
      <View style={styles.explain}>
        <Txt size={13} color={colors.ink}>
          Going to another site? Ask here. Your admin is told, and once they approve you can check in at that site on that day.
        </Txt>
      </View>

      <FieldLabel>Site you are going to</FieldLabel>
      {(sites.data?.length ?? 0) > 6 && (
        <View style={{ marginBottom: 8 }}>
          <Input value={query} onChangeText={setQuery} placeholder="Search sites" />
        </View>
      )}
      {sites.isPending ? (
        <ActivityIndicator color={colors.primary} style={{ marginVertical: 16 }} />
      ) : sites.isError ? (
        <Txt size={13} color={colors.danger}>Couldn&apos;t load the sites. Check the internet and try again.</Txt>
      ) : list.length === 0 ? (
        <View style={styles.empty}>
          <Building2 size={16} color={colors.subtle} />
          <Txt size={12.5} color={colors.muted}>{query ? 'No site matches your search.' : 'There are no other sites to visit.'}</Txt>
        </View>
      ) : (
        list.map((s) => {
          const on = s.id === siteId;
          return (
            <Pressable key={s.id} onPress={() => setSiteId(s.id)} style={[styles.site, on && styles.siteOn]} accessibilityRole="radio" accessibilityState={{ selected: on }}>
              <Building2 size={18} color={on ? colors.primary : colors.subtle} />
              <View style={{ flex: 1 }}>
                <Txt size={14} weight="semibold" numberOfLines={1}>
                  {s.name}
                </Txt>
                <Txt size={12} color={colors.muted} numberOfLines={1}>
                  {s.address || `Site ${s.code}`}
                </Txt>
              </View>
              {on && <Check size={18} color={colors.primary} />}
            </Pressable>
          );
        })
      )}

      <FieldLabel>Day</FieldLabel>
      <View style={styles.wrap}>
        <Chip label="Today" selected={date === today} onPress={() => setDate(today)} />
        <Chip label="Tomorrow" selected={date === tomorrow} onPress={() => setDate(tomorrow)} />
      </View>
      <View style={{ marginTop: 8 }}>
        <SelectField icon={<CalendarDays size={18} color={colors.subtle} />} value={fmtLongDate(date)} placeholder="Pick a day" onPress={() => setPicking(true)} />
      </View>

      <FieldLabel>Reason</FieldLabel>
      <Input value={purpose} onChangeText={setPurpose} placeholder="For example: sent by my admin for stock count" multiline maxLength={500} />

      <ErrorText>{error}</ErrorText>
      <Button title="Send request" size="lg" onPress={() => void submit()} loading={busy} style={{ marginTop: 24 }} />

      <BottomSheet open={picking} onClose={() => setPicking(false)} title="Pick a day" footer={<Button title="Done" size="lg" onPress={() => setPicking(false)} />}>
        <MonthCalendar
          month={month}
          onMonthChange={setMonth}
          minMonth={today.slice(0, 7)}
          today={today}
          selected={{ from: date, to: null }}
          isDisabled={(d) => d < today || d > addDays(today, MAX_AHEAD_DAYS)}
          onPress={setDate}
        />
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  explain: { backgroundColor: colors.primarySoft, borderRadius: radius.lg, padding: 14 },
  site: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, backgroundColor: colors.surface, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 8 },
  siteOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  empty: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.porcelain, borderRadius: radius.md, padding: 12 },
});
