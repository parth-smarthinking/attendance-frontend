import { useQuery } from '@tanstack/react-query';
import * as SecureStore from 'expo-secure-store';

import { useAuthStore } from '@/stores/auth-store';
import type { Today } from '@/types/api';

import * as ep from './endpoints';
import { ApiError } from './errors';
import { queryClient } from './query-client';

export const keys = {
  me: ['me'] as const,
  today: ['today'] as const,
  month: (m: string) => ['month', m] as const,
  day: (d: string) => ['day', d] as const,
  holidays: (from: string, to: string) => ['holidays', from, to] as const,
  profile: ['profile'] as const,
  leaveTypes: ['leave-types'] as const,
  balances: (y: number) => ['leave-balances', y] as const,
  leaveRequests: ['leave-requests'] as const,
  regularizations: ['regularizations'] as const,
  travel: ['travel-requests'] as const,
  travelToday: ['travel-today'] as const,
  travelSites: ['travel-sites'] as const,
  issues: ['my-issues'] as const,
  notifications: ['notifications'] as const,
  signedUrl: (k: string) => ['signed-url', k] as const,
};

export function useMe() {
  return useQuery({
    queryKey: keys.me,
    queryFn: async () => {
      const me = await ep.getMe();
      useAuthStore.getState().setMe(me);
      return me;
    },
  });
}

export const useToday = () =>
  useQuery({
    queryKey: keys.today,
    queryFn: async () => {
      const today = await ep.getToday();
      void cacheToday(today);
      return today;
    },
    refetchInterval: 60_000,
  });
export const useMonth = (month: string) => useQuery({ queryKey: keys.month(month), queryFn: () => ep.getMonth(month) });
export const useHolidays = (from: string, to: string) =>
  useQuery({ queryKey: keys.holidays(from, to), queryFn: () => ep.getHolidays(from, to), staleTime: 60 * 60_000 });

/** null when nothing was recorded on that date (404). */
export const useDay = (date: string | null) =>
  useQuery({
    queryKey: keys.day(date ?? ''),
    enabled: !!date,
    queryFn: async () => {
      try {
        return await ep.getDay(date!);
      } catch (e) {
        if (e instanceof ApiError && e.code === 'NOT_FOUND') return null;
        throw e;
      }
    },
  });

export const useProfile = () => useQuery({ queryKey: keys.profile, queryFn: ep.getProfile });
export const useLeaveTypes = () => useQuery({ queryKey: keys.leaveTypes, queryFn: ep.getLeaveTypes, staleTime: 10 * 60_000 });
export const useLeaveBalances = (year: number) => useQuery({ queryKey: keys.balances(year), queryFn: () => ep.getLeaveBalances(year) });
export const useLeaveRequests = () => useQuery({ queryKey: keys.leaveRequests, queryFn: ep.getLeaveRequests });
export const useTravelRequests = () => useQuery({ queryKey: keys.travel, queryFn: ep.getTravelRequests });
export const useMyIssues = () => useQuery({ queryKey: keys.issues, queryFn: ep.getMyIssues });
export const useTravelSites = () => useQuery({ queryKey: keys.travelSites, queryFn: ep.getTravelSites, staleTime: 10 * 60_000 });
export const useTravelToday = () => useQuery({ queryKey: keys.travelToday, queryFn: ep.getTravelToday, staleTime: 5 * 60_000 });
export const useRegularizations = () => useQuery({ queryKey: keys.regularizations, queryFn: ep.getRegularizations });
export const useNotifications = () => useQuery({ queryKey: keys.notifications, queryFn: ep.getNotifications, refetchInterval: 60_000 });

/** Signed links last 300 s; refresh them a little before that. */
export const useSignedUrl = (key: string | null | undefined) =>
  useQuery({
    queryKey: keys.signedUrl(key ?? ''),
    enabled: !!key,
    queryFn: () => ep.getSignedUrl(key!).then((r) => r.url),
    staleTime: 240_000,
    refetchInterval: 240_000,
  });

/** After a punch: today's card, the month list and the day sheet all change. */
export function refreshAttendance() {
  void queryClient.invalidateQueries({ queryKey: keys.today });
  void queryClient.invalidateQueries({ queryKey: ['month'] });
  void queryClient.invalidateQueries({ queryKey: ['day'] });
}

/* Last known /me/today, kept on the phone so Home and location readings still work after a cold start without internet. */
const TODAY_CACHE = 'cache.me_today';

export async function cacheToday(today: Today) {
  await SecureStore.setItemAsync(TODAY_CACHE, JSON.stringify(today)).catch(() => undefined);
}

export async function restoreToday() {
  try {
    const raw = await SecureStore.getItemAsync(TODAY_CACHE);
    if (raw && !queryClient.getQueryData(keys.today)) queryClient.setQueryData(keys.today, JSON.parse(raw) as Today);
  } catch {
    // nothing cached
  }
}
