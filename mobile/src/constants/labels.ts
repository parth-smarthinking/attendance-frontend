import type { RegType } from '@/types/api';

export const regTypeLabels: Record<RegType, string> = {
  MISSED_CHECK_IN: 'Missed check-in',
  MISSED_CHECK_OUT: 'Missed check-out',
  WRONG_TIME: 'Wrong time recorded',
};

export const punchTitles = { CHECK_IN: 'Check in', CHECK_OUT: 'Check out', BREAK_OUT: 'Start break', BREAK_IN: 'End break' } as const;

/** Title of the success card after a punch. */
export const punchDoneTitles = { CHECK_IN: 'Checked in', CHECK_OUT: 'Checked out', BREAK_OUT: 'Break started', BREAK_IN: 'Break ended' } as const;
