import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { LocationLock } from '@/components/app/LocationLock';
import { colors } from '@/constants/theme';
import { queryClient } from '@/lib/api/query-client';
// Registers the background location task before anything else runs (PING-01).
import '@/lib/location/ping-task';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });

  useEffect(() => {
    if (loaded || error) void SplashScreen.hideAsync();
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.porcelain } }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(gate)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="selfie" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="face" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="notifications" />
          <Stack.Screen name="leave/apply" options={{ presentation: 'modal' }} />
          <Stack.Screen name="regularization/new" options={{ presentation: 'modal' }} />
          <Stack.Screen name="travel/new" options={{ presentation: 'modal' }} />
          <Stack.Screen name="issue/report" options={{ presentation: 'modal' }} />
          <Stack.Screen name="blocked" options={{ gestureEnabled: false }} />
        </Stack>
        <LocationLock />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
