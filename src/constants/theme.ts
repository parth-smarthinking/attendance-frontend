import type { AttendanceStatus } from '@/types/api';

export const colors = {
  primary: '#1F6FEB',
  background: '#FFFFFF',
  surface: '#F5F7FA',
  border: '#E1E4E8',
  text: '#1B1F24',
  textMuted: '#6A737D',
  success: '#2DA44E',
  warning: '#D4A72C',
  danger: '#CF222E',
} as const;

/** Status colours from BRD section 8.1 (shared with the admin web). */
export const statusColors: Record<AttendanceStatus, string> = {
  PRESENT: '#2DA44E', // green
  LATE: '#D4A72C', // amber
  HALF_DAY: '#E36209', // orange
  ABSENT: '#CF222E', // red
  MISSED_CHECKOUT: '#8250DF', // purple
  WEEK_OFF: '#8C959F', // grey
  HOLIDAY: '#0969DA', // blue
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;
export const radius = { sm: 6, md: 12, lg: 20, full: 999 } as const;
