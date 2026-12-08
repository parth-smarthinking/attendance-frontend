import Constants from 'expo-constants';

export const env = {
  apiUrl: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1',
  appVersion: Constants.expoConfig?.version ?? '0.0.0',
} as const;
