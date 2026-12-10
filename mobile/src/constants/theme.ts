import type { AttendanceStatus } from '@/types/api';

/**
 * "Cobalt & Porcelain": the same palette as the web portal (web-portal/src/app/globals.css),
 * so the app and the portals read as one product.
 */
export const colors = {
  primary: '#2864C5',
  primaryPressed: '#2156AB',
  primarySoft: '#E8EFFA',
  navy: '#173B75',
  porcelain: '#F5F7FB',
  surface: '#FFFFFF',
  ink: '#172338',
  muted: '#5F6B7E',
  subtle: '#8A94A6',
  line: '#E4E8F0',
  lineStrong: '#D3D9E4',
  disabled: '#C5CCD8',

  success: '#16A477',
  successSoft: '#E3F6EF',
  successInk: '#0F7A58',
  warning: '#E9A23B',
  warningSoft: '#FDF3E3',
  warningInk: '#8F5A0C',
  danger: '#D94B55',
  dangerSoft: '#FBE9EA',
  dangerInk: '#B3343E',
  orange: '#EA7A2E',
  purple: '#7C5CD6',
  purpleSoft: '#EFEAFB',

  // kept for older imports
  background: '#F5F7FB',
  text: '#172338',
  textMuted: '#5F6B7E',
  border: '#E4E8F0',
} as const;

/** Status colours from BRD section 8.1 (same as the web portal). */
export const statusColors: Record<AttendanceStatus, string> = {
  PRESENT: '#16A477',
  LATE: '#E9A23B',
  HALF_DAY: '#EA7A2E',
  ABSENT: '#D94B55',
  MISSED_CHECKOUT: '#7C5CD6',
  WEEK_OFF: '#8A94A6',
  HOLIDAY: '#2864C5',
  ON_LEAVE: '#0E8FA8',
};

export const statusLabels: Record<AttendanceStatus, string> = {
  PRESENT: 'Present',
  LATE: 'Late',
  HALF_DAY: 'Half day',
  ABSENT: 'Absent',
  MISSED_CHECKOUT: 'Missed checkout',
  WEEK_OFF: 'Week off',
  HOLIDAY: 'Holiday',
  ON_LEAVE: 'On leave',
};

/** Inter, as on the web portal. Loaded in src/app/_layout.tsx. */
export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, xl: 20, full: 999 } as const;

/** Content never grows wider than this, so tablets and iPads get a centred phone-like column. */
export const MAX_CONTENT_WIDTH = 560;

export const shadow = {
  shadowColor: '#172338',
  shadowOpacity: 0.06,
  shadowRadius: 4,
  shadowOffset: { width: 0, height: 1 },
  elevation: 1,
} as const;
