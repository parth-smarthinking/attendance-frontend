import { LinearGradient } from 'expo-linear-gradient';
import { X } from 'lucide-react-native';
import type { ReactElement, ReactNode } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  type TextProps,
  View,
  type ViewStyle,
  type RefreshControlProps,
  type StyleProp,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MAX_CONTENT_WIDTH, colors, fonts, radius, shadow, statusColors, statusLabels } from '@/constants/theme';
import type { AttendanceStatus } from '@/types/api';

// ------------------------------------------------------------------------ text --

type Weight = keyof typeof fonts;
export function Txt({ size = 14, weight = 'regular', color = colors.ink, style, ...rest }: TextProps & { size?: number; weight?: Weight; color?: string }) {
  return <Text {...rest} style={[{ fontFamily: fonts[weight], fontSize: size, color, lineHeight: Math.round(size * 1.38) }, style]} />;
}

// ---------------------------------------------------------------------- layout --

/**
 * A scrolling page. Content is centred and capped at MAX_CONTENT_WIDTH so it fits every phone and stays a
 * readable column on tablets and iPads.
 */
export function Screen({
  children,
  header,
  scroll = true,
  padded = true,
  bottomInset = false,
  style,
  refreshControl,
}: {
  children: ReactNode;
  header?: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  bottomInset?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Pull to refresh. */
  refreshControl?: ReactElement<RefreshControlProps>;
}) {
  const insets = useSafeAreaInsets();
  const inner = [styles.column, padded && styles.padded, { paddingBottom: (bottomInset ? insets.bottom : 0) + 24 }, style];
  return (
    <View style={styles.page}>
      {header}
      {scroll ? (
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} refreshControl={refreshControl}>
          <View style={inner}>{children}</View>
        </ScrollView>
      ) : (
        <View style={[styles.scrollContent, { flex: 1 }]}>
          <View style={[inner, { flex: 1 }]}>{children}</View>
        </View>
      )}
    </View>
  );
}

/** Rounded white card, as on the web portal. */
export function Card({ children, style, padded = true }: { children: ReactNode; style?: StyleProp<ViewStyle>; padded?: boolean }) {
  return <View style={[styles.card, padded && { padding: 16 }, style]}>{children}</View>;
}

/** Card title row: icon, title, optional subtitle and an action on the right. */
export function CardHeader({ title, subtitle, icon, action }: { title: string; subtitle?: string; icon?: ReactNode; action?: ReactNode }) {
  return (
    <View style={styles.cardHeader}>
      {icon && <View style={styles.cardHeaderIcon}>{icon}</View>}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt size={15} weight="semibold">
          {title}
        </Txt>
        {subtitle && (
          <Txt size={12.5} color={colors.muted} numberOfLines={2}>
            {subtitle}
          </Txt>
        )}
      </View>
      {action}
    </View>
  );
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: colors.line }, style]} />;
}

export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12, marginBottom: 16 }}>
      <View style={{ flex: 1 }}>
        <Txt size={22} weight="semibold" style={{ letterSpacing: -0.3 }}>
          {title}
        </Txt>
        {subtitle && (
          <Txt size={13} color={colors.muted} style={{ marginTop: 2 }}>
            {subtitle}
          </Txt>
        )}
      </View>
      {action}
    </View>
  );
}

// --------------------------------------------------------------------- buttons --

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  loading,
  disabled,
  style,
}: {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  size?: 'sm' | 'md' | 'lg';
  icon?: ReactNode;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const v = BUTTONS[variant];
  const h = size === 'lg' ? 52 : size === 'md' ? 44 : 36;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading }}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        { height: h, paddingHorizontal: size === 'sm' ? 14 : 20, backgroundColor: pressed ? v.pressed : v.bg, borderColor: v.border },
        (disabled || loading) && { opacity: 0.55 },
        style,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={v.fg} /> : icon}
      <Txt size={size === 'sm' ? 13 : 15} weight="semibold" color={v.fg}>
        {title}
      </Txt>
    </Pressable>
  );
}

const BUTTONS: Record<Variant, { bg: string; pressed: string; fg: string; border: string }> = {
  primary: { bg: colors.primary, pressed: colors.primaryPressed, fg: '#fff', border: colors.primary },
  secondary: { bg: colors.surface, pressed: colors.porcelain, fg: colors.ink, border: colors.lineStrong },
  ghost: { bg: 'transparent', pressed: colors.line, fg: colors.muted, border: 'transparent' },
  danger: { bg: colors.danger, pressed: '#C03E48', fg: '#fff', border: colors.danger },
  success: { bg: colors.success, pressed: '#12906A', fg: '#fff', border: colors.success },
};

/** Round icon button (header bell, close). */
export function IconButton({ onPress, children, label, badge }: { onPress?: () => void; children: ReactNode; label: string; badge?: number }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6} style={({ pressed }) => [styles.iconButton, pressed && { backgroundColor: colors.porcelain }]}>
      {children}
      {!!badge && (
        <View style={styles.iconBadge}>
          <Txt size={10} weight="bold" color="#fff" style={{ lineHeight: 13 }}>
            {badge > 9 ? '9+' : badge}
          </Txt>
        </View>
      )}
    </Pressable>
  );
}

// ---------------------------------------------------------------------- badges --

export type Tone = 'green' | 'amber' | 'red' | 'blue' | 'grey' | 'purple' | 'orange' | 'navy';
export const TONES: Record<Tone, { bg: string; fg: string; dot: string }> = {
  green: { bg: colors.successSoft, fg: colors.successInk, dot: colors.success },
  amber: { bg: colors.warningSoft, fg: colors.warningInk, dot: colors.warning },
  red: { bg: colors.dangerSoft, fg: colors.dangerInk, dot: colors.danger },
  blue: { bg: colors.primarySoft, fg: colors.primary, dot: colors.primary },
  grey: { bg: '#EEF1F6', fg: colors.muted, dot: colors.subtle },
  purple: { bg: colors.purpleSoft, fg: '#5B3FB0', dot: colors.purple },
  orange: { bg: '#FDEEE3', fg: '#B4561A', dot: colors.orange },
  navy: { bg: '#E3E9F3', fg: colors.navy, dot: colors.navy },
};

export function Badge({ label, tone = 'grey', dot }: { label: string; tone?: Tone; dot?: boolean }) {
  const t = TONES[tone];
  return (
    <View style={[styles.badge, { backgroundColor: t.bg }]}>
      {dot && <View style={[styles.dot, { backgroundColor: t.dot }]} />}
      <Txt size={11.5} weight="semibold" color={t.fg} style={{ lineHeight: 15 }}>
        {label}
      </Txt>
    </View>
  );
}

export function StatusBadge({ status }: { status: AttendanceStatus }) {
  const c = statusColors[status];
  return (
    <View style={[styles.badge, { backgroundColor: c + '1F' }]}>
      <View style={[styles.dot, { backgroundColor: c }]} />
      <Txt size={11.5} weight="semibold" color={c === statusColors.WEEK_OFF ? colors.muted : c} style={{ lineHeight: 15 }}>
        {statusLabels[status]}
      </Txt>
    </View>
  );
}

export const requestTone = { PENDING: 'amber', APPROVED: 'green', REJECTED: 'red', CANCELLED: 'grey' } as const;
export function RequestBadge({ status }: { status: keyof typeof requestTone }) {
  return <Badge label={status[0] + status.slice(1).toLowerCase()} tone={requestTone[status]} dot />;
}

// ------------------------------------------------------------------- KPI tiles --

const KPI_TONES: Record<Tone, { bg: string; fg: string }> = {
  green: { bg: colors.successSoft, fg: colors.success },
  amber: { bg: colors.warningSoft, fg: colors.warning },
  red: { bg: colors.dangerSoft, fg: colors.danger },
  blue: { bg: colors.primarySoft, fg: colors.primary },
  grey: { bg: '#EEF1F6', fg: colors.subtle },
  purple: { bg: colors.purpleSoft, fg: colors.purple },
  orange: { bg: '#FDEEE3', fg: colors.orange },
  navy: { bg: '#E3E9F3', fg: colors.navy },
};

export function KpiCard({ label, value, sub, icon, tone = 'blue', style }: { label: string; value: string; sub?: string; icon: (color: string) => ReactNode; tone?: Tone; style?: StyleProp<ViewStyle> }) {
  const t = KPI_TONES[tone];
  return (
    <View style={[styles.card, styles.kpi, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Txt size={12.5} weight="medium" color={colors.muted}>
          {label}
        </Txt>
        <View style={[styles.kpiIcon, { backgroundColor: t.bg }]}>{icon(t.fg)}</View>
      </View>
      <Txt size={20} weight="semibold" style={{ marginTop: 6, letterSpacing: -0.3 }} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Txt>
      {sub && (
        <Txt size={11.5} color={colors.muted} numberOfLines={2} style={{ marginTop: 2 }}>
          {sub}
        </Txt>
      )}
    </View>
  );
}

/** Two equal columns that wrap, used for KPI and stat tiles. */
export function Grid2({ children, gap = 12 }: { children: ReactNode; gap?: number }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>{children}</View>;
}
export const half = (gap = 12): ViewStyle => ({ flexBasis: '47%', flexGrow: 1, minWidth: 140 - gap });

// --------------------------------------------------------------------- misc UI --

export function Avatar({ name, size = 40, uri }: { name: string; size?: number; uri?: string | null }) {
  if (uri) return <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.primarySoft }} />;
  const initials = name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return (
    <LinearGradient colors={[colors.primary, colors.navy]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
      <Txt size={size * 0.38} weight="semibold" color="#fff" style={{ lineHeight: size * 0.5 }}>
        {initials}
      </Txt>
    </LinearGradient>
  );
}

export function Logo({ tagline = 'Employee', size = 36 }: { tagline?: string; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ width: size, height: size, borderRadius: size * 0.28, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M12 21s-6.5-5.6-6.5-11A6.5 6.5 0 0 1 18.5 10c0 5.4-6.5 11-6.5 11Z" />
          <Path d="m9.5 10 1.8 1.8L14.8 8.3" />
        </Svg>
      </View>
      <View>
        <Txt size={16} weight="bold" style={{ letterSpacing: -0.2, lineHeight: 19 }}>
          WorkTrack
        </Txt>
        <Txt size={10.5} weight="medium" color={colors.subtle} style={{ letterSpacing: 1.3, lineHeight: 13 }}>
          {tagline.toUpperCase()}
        </Txt>
      </View>
    </View>
  );
}

export function EmptyState({ title, text, icon }: { title: string; text?: string; icon?: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 32, paddingHorizontal: 16 }}>
      {icon && <View style={[styles.round, { width: 52, height: 52, backgroundColor: colors.porcelain, marginBottom: 12 }]}>{icon}</View>}
      <Txt size={14.5} weight="semibold" style={{ textAlign: 'center' }}>
        {title}
      </Txt>
      {text && (
        <Txt size={13} color={colors.muted} style={{ textAlign: 'center', marginTop: 4 }}>
          {text}
        </Txt>
      )}
    </View>
  );
}

/** Label on the left, value on the right. */
export function Row({ label, value, icon, onPress, last }: { label: string; value?: ReactNode; icon?: ReactNode; onPress?: () => void; last?: boolean }) {
  const body = (
    <>
      {icon && <View style={{ width: 20, alignItems: 'center' }}>{icon}</View>}
      <Txt size={13.5} color={colors.muted}>
        {label}
      </Txt>
      <View style={{ flex: 1, alignItems: 'flex-end', minWidth: 0 }}>
        {typeof value === 'string' || typeof value === 'number' ? (
          <Txt size={13.5} weight="medium" style={{ textAlign: 'right' }} numberOfLines={2}>
            {value}
          </Txt>
        ) : (
          value
        )}
      </View>
    </>
  );
  const style = [styles.row, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line }];
  return onPress ? (
    <Pressable onPress={onPress} style={({ pressed }) => [...style, pressed && { backgroundColor: colors.porcelain }]}>
      {body}
    </Pressable>
  ) : (
    <View style={style}>{body}</View>
  );
}

/** Two-way or more switch between views (Leave / Corrections). */
export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <View style={styles.segmented}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} style={[styles.segment, active && styles.segmentActive]} accessibilityRole="tab" accessibilityState={{ selected: active }}>
            <Txt size={13.5} weight={active ? 'semibold' : 'medium'} color={active ? colors.ink : colors.muted}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Selectable pill (leave type, half day). */
export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, selected && { backgroundColor: colors.primary, borderColor: colors.primary }]} accessibilityRole="radio" accessibilityState={{ selected }}>
      <Txt size={13} weight="medium" color={selected ? '#fff' : colors.ink}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function FieldLabel({ children, hint }: { children: string; hint?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 6, marginTop: 18 }}>
      <Txt size={13.5} weight="medium">
        {children}
      </Txt>
      {hint && (
        <Txt size={12} color={colors.subtle}>
          {hint}
        </Txt>
      )}
    </View>
  );
}

export function Input(props: TextInputProps) {
  return <TextInput placeholderTextColor={colors.subtle} {...props} style={[styles.input, props.multiline && { height: 96, paddingTop: 12, textAlignVertical: 'top' }, props.style]} />;
}

/** Tappable field that opens a picker. */
export function SelectField({ value, placeholder, onPress, icon }: { value: string | null; placeholder: string; onPress: () => void; icon?: ReactNode }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.input, { flexDirection: 'row', alignItems: 'center', gap: 10 }, pressed && { borderColor: colors.primary }]}>
      {icon}
      <Txt size={15} color={value ? colors.ink : colors.subtle}>
        {value ?? placeholder}
      </Txt>
    </Pressable>
  );
}

export function ErrorText({ children }: { children: string | null }) {
  if (!children) return null;
  return (
    <View style={{ marginTop: 14, borderRadius: radius.sm, backgroundColor: colors.dangerSoft, paddingHorizontal: 12, paddingVertical: 9 }}>
      <Txt size={13} color={colors.dangerInk}>
        {children}
      </Txt>
    </View>
  );
}

// ------------------------------------------------------------------ bottom sheet --

/** Slide-up sheet, as on the web portal's phone layout. */
export function BottomSheet({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetTitle}>
            <Txt size={16} weight="semibold" style={{ flex: 1 }}>
              {title}
            </Txt>
            <IconButton label="Close" onPress={onClose}>
              <X size={18} color={colors.muted} />
            </IconButton>
          </View>
          <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 8 }} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
          {footer && <View style={{ paddingHorizontal: 20, paddingTop: 12 }}>{footer}</View>}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.porcelain },
  scrollContent: { flexGrow: 1, alignItems: 'center' },
  column: { width: '100%', maxWidth: MAX_CONTENT_WIDTH },
  padded: { paddingHorizontal: 16, paddingTop: 16 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, ...shadow },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  cardHeaderIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: radius.full, borderWidth: 1 },
  iconButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  iconBadge: { position: 'absolute', top: 4, right: 3, minWidth: 17, height: 17, borderRadius: 9, paddingHorizontal: 4, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  badge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 5, paddingHorizontal: 9, paddingVertical: 3, borderRadius: radius.full },
  dot: { width: 6, height: 6, borderRadius: 3 },
  kpi: { padding: 14, flexBasis: '47%', flexGrow: 1 },
  kpiIcon: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  round: { borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 13 },
  segmented: { flexDirection: 'row', backgroundColor: '#EBEEF4', borderRadius: radius.md, padding: 3 },
  segment: { flex: 1, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
  segmentActive: { backgroundColor: colors.surface, ...shadow },
  chip: { paddingHorizontal: 14, height: 36, borderRadius: radius.full, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.surface, justifyContent: 'center' },
  input: { height: 48, borderRadius: radius.md, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.surface, paddingHorizontal: 14, fontFamily: fonts.regular, fontSize: 15, color: colors.ink },
  backdrop: { flex: 1, backgroundColor: 'rgba(23,35,56,0.4)' },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, maxHeight: '88%', width: '100%', maxWidth: MAX_CONTENT_WIDTH + 40, alignSelf: 'center' },
  sheetHandle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.lineStrong, marginTop: 10 },
  sheetTitle: { flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 10, paddingTop: 6, paddingBottom: 4 },
});
