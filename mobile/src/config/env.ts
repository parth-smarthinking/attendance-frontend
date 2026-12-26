import Constants from 'expo-constants';

export const env = {
  apiUrl: process.env.EXPO_PUBLIC_API_URL ?? 'https://d3f1v4y4c3hddn.cloudfront.net/api/v1',
  appVersion: Constants.expoConfig?.version ?? '0.0.0',
} as const;
