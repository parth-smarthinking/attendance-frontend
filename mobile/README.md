# Attendance — Employee App

Employee mobile app for the Geo-Fenced Attendance Platform (Phase 1).
Expo SDK 58 · React Native · TypeScript · Expo Router.

## Requirements

- Node.js 22 (`brew install node@22`, then add `/opt/homebrew/opt/node@22/bin` to your PATH)
- Xcode (iOS) and/or Android Studio (Android) for local development builds
- This app uses native modules (camera, location, jail-monkey), so it **does not run in Expo Go**. Use a development build.

## Getting started

```bash
npm install
cp .env.example .env.local     # set EXPO_PUBLIC_API_URL
npx expo run:ios               # or: npx expo run:android
npm start                      # Metro, after the first build
```

## Scripts

| Script              | What it does                           |
| ------------------- | -------------------------------------- |
| `npm start`         | Start Metro (dev client)               |
| `npm run lint`      | ESLint (eslint-config-expo + prettier) |
| `npm run typecheck` | `tsc --noEmit`                         |
| `npm run format`    | Prettier                               |
| `npm run doctor`    | `expo-doctor`                          |

## Structure

```
src/
  app/                      Expo Router routes (every file is a screen)
    index.tsx               M1 Splash / integrity check
    (auth)/phone.tsx        M2 Login: phone
    (auth)/otp.tsx          M3 Login: OTP
    (gate)/device-pending   M4 Device pending
    (gate)/location-permission  M5 Location permission
    (tabs)/home.tsx         M6 Home
    selfie.tsx              M7 Selfie capture (full-screen modal)
    (tabs)/attendance.tsx   M8 My attendance
    (tabs)/profile.tsx      M9 Profile
  components/ui/            Shared UI components
  config/env.ts             Environment (API URL, app version)
  constants/theme.ts        Colours (incl. BRD status colours), spacing
  features/                 Feature modules (auth, attendance, location, ...)
  hooks/                    Shared hooks
  lib/api/                  Axios client (auth, X-Device-Id, refresh), errors, React Query
  lib/device/               Device ID (Android ID / iOS IDFV)
  lib/storage/              Secure token storage
  stores/                   Zustand stores
  types/api.ts              API enums and response types from the BRD
```

All screens are placeholders. Nothing is implemented yet.
