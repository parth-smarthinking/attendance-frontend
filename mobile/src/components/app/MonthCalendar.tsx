import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { Txt } from '@/components/ui';
import { colors } from '@/constants/theme';
import { WEEKDAYS, fmtMonth, shiftMonth } from '@/lib/format';

/**
 * Month grid. Used for My attendance (days coloured by status) and as the date picker in the leave and
 * correction forms (selected range highlighted). Cells size to the available width, so it fits any phone.
 */
export function MonthCalendar({
  month,
  onMonthChange,
  colorOf,
  mutedOf,
  selected,
  isDisabled,
  today,
  onPress,
  minMonth,
  maxMonth,
}: {
  month: string;
  onMonthChange: (m: string) => void;
  colorOf?: (date: string) => string | null;
  /** Days shown greyed out but still selectable (week offs and holidays in a leave range). */
  mutedOf?: (date: string) => boolean;
  selected?: { from: string | null; to: string | null };
  isDisabled?: (date: string) => boolean;
  today: string;
  onPress: (date: string) => void;
  minMonth?: string;
  maxMonth?: string;
}) {
  const [y, m] = month.split('-').map(Number);
  const first = new Date(y, m - 1, 1).getDay();
  const count = new Date(y, m, 0).getDate();
  const cells: (string | null)[] = [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)];
  while (cells.length % 7) cells.push(null);

  const canPrev = !minMonth || month > minMonth;
  const canNext = !maxMonth || month < maxMonth;
  const inRange = (d: string) => !!selected?.from && d >= selected.from && d <= (selected.to ?? selected.from);
  const isEdge = (d: string) => d === selected?.from || d === selected?.to;

  return (
    <View>
      <View style={styles.head}>
        <Pressable accessibilityLabel="Previous month" disabled={!canPrev} onPress={() => onMonthChange(shiftMonth(month, -1))} style={[styles.nav, !canPrev && { opacity: 0.3 }]}>
          <ChevronLeft size={20} color={colors.muted} />
        </Pressable>
        <Txt size={15} weight="semibold">
          {fmtMonth(month)}
        </Txt>
        <Pressable accessibilityLabel="Next month" disabled={!canNext} onPress={() => onMonthChange(shiftMonth(month, 1))} style={[styles.nav, !canNext && { opacity: 0.3 }]}>
          <ChevronRight size={20} color={colors.muted} />
        </Pressable>
      </View>
      <View style={styles.week}>
        {WEEKDAYS.map((d) => (
          <Txt key={d} size={11} weight="semibold" color={colors.subtle} style={styles.weekday}>
            {d.toUpperCase()}
          </Txt>
        ))}
      </View>
      {Array.from({ length: cells.length / 7 }, (_, r) => (
        <View key={r} style={styles.week}>
          {cells.slice(r * 7, r * 7 + 7).map((date, i) => {
            if (!date) return <View key={`b${i}`} style={styles.cell} />;
            const disabled = isDisabled?.(date) ?? false;
            const fill = colorOf?.(date) ?? null;
            const range = inRange(date);
            const edge = isEdge(date);
            const muted = !edge && !fill && (mutedOf?.(date) ?? false);
            const bg = edge ? colors.primary : fill ?? (range ? colors.primarySoft : muted ? colors.porcelain : 'transparent');
            const fg = disabled ? colors.lineStrong : edge || fill ? '#fff' : muted ? colors.subtle : colors.ink;
            return (
              <Pressable key={date} style={styles.cell} disabled={disabled} onPress={() => onPress(date)} accessibilityLabel={date}>
                <View style={[styles.day, { backgroundColor: bg }, date === today && styles.today]}>
                  <Txt size={13.5} weight="semibold" color={fg} style={{ lineHeight: 18 }}>
                    {Number(date.slice(8))}
                  </Txt>
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  nav: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.porcelain },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', paddingVertical: 6, letterSpacing: 0.6 },
  cell: { flex: 1, aspectRatio: 1, alignItems: 'center', justifyContent: 'center', maxHeight: 52 },
  day: { width: '82%', maxWidth: 40, aspectRatio: 1, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  today: { borderWidth: 2, borderColor: colors.primary },
});
