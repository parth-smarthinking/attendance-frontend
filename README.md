# WorkTrack Attendance — Frontend

Frontend for the Geo-Fenced Attendance Platform. Two apps, one folder each:

| Folder | App | Stack |
| --- | --- | --- |
| [`mobile/`](mobile/) | Employee app for Android and iOS | Expo SDK 58 · React Native · Expo Router |
| [`web-portal/`](web-portal/) | Admin / HR portal and employee web portal | Next.js 16 · React 19 · Tailwind CSS |

Both talk to the backend API (`attendance-backend`). Each app has its own `package.json`,
`node_modules`, `.env.local` and README, so install and run them from their own folder.

## Mobile app

```bash
cd mobile
npm install
cp .env.example .env.local     # set EXPO_PUBLIC_API_URL
npx expo run:android           # or: npx expo run:ios
```

See [mobile/README.md](mobile/README.md).

## Web portal

```bash
cd web-portal
npm install
cp .env.example .env.local     # set API_URL
npm run dev                    # http://localhost:3001
```

See [web-portal/README.md](web-portal/README.md).
