import { useState } from 'react';

/**
 * Pull-to-refresh state that is true only while a refresh the user pulled is running.
 * Tying RefreshControl to a query's isRefetching also shows the spinner on background
 * refetches (tab focus, invalidation), and on iOS the content can then stay pushed down.
 */
export function usePullRefresh(run: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = () => {
    setRefreshing(true);
    void run().finally(() => setRefreshing(false));
  };
  return { refreshing, onRefresh };
}
