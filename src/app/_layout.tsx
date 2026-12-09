import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';


import { queryClient } from '@/lib/api/query-client';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(gate)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="selfie" options={{ presentation: 'fullScreenModal' }} />
        </Stack>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
