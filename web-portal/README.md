# WorkTrack Web Portal

Web app for the Geo-Fenced Attendance Platform. One Next.js app on one port (3001) with two portals:

- **Admin portal** (BRD 8.2): Super Admin, Admin (HR) and Managers.
- **User portal** (BRD 8.1 as web pages): employees check in and out with a selfie and see their attendance.

`/login` lets people pick Admin / HR or Employee. The mobile app is in the repo root.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Leaflet + OpenStreetMap · Recharts · lucide-react

> Admin pages, Phase 2 included, call the backend through `/api/v1`; set its address with `API_URL` in `.env.local` (see `.env.example`).

## Run
```bash
export PATH="/opt/homebrew/opt/node@22/bin:$PATH"   # if node isn't on your PATH
npm install
npm run dev          # http://localhost:3001
npm run build        # production build
npm run lint
```

## Design system — "Cobalt & Porcelain"
One palette and font for every page (tokens in `src/app/globals.css`):

| Token | Value |
|---|---|
| Font | Inter |
| Primary (cobalt) | `#2864C5` |
| Navy | `#173B75` |
| Page background (porcelain) | `#F5F7FB` |
| Text | `#172338` |
| Success / Warning / Danger | `#16A477` / `#E9A23B` / `#D94B55` |
| Card radius / control radius | 12px / 8px |

Attendance status colours follow the BRD: Present green, Late amber, Half Day orange, Absent red,
Missed Checkout purple, Week Off grey, Holiday blue.

## Pages
| BRD | Route |
|---|---|
| Sign-in chooser | `/login` |
| W1 Admin login | `/login/admin` |
| W2 Today dashboard | `/dashboard` |
| W3 Attendance list | `/attendance` |
| W4 Attendance day detail | `/attendance/[id]` |
| W5 Punches | `/punches` |
| W6 Blocked attempts | `/blocked-attempts` |
| W7 Users list | `/users` |
| W8 User form / detail | `/users/new`, `/users/[id]` |
| W9 Bulk import | `/users/import` |
| W10 Devices | `/devices` |
| W11 Sites list | `/sites` |
| W12 Site form | `/sites/new`, `/sites/[id]` |
| W13 Shifts | `/shifts` |
| W14 Holidays | `/holidays` |
| W15 Reports | `/reports` |
| W16 Settings | `/settings` |
| W17 Audit log | `/audit-log` |
| Phase 2: Live map | `/live-map` |
| Phase 2: Alerts | `/alerts` |
| Phase 2: Overtime requests | `/overtime` |

## User portal pages
| BRD | Route |
|---|---|
| M2–M3 Phone + OTP sign in | `/login/employee` |
| M4 Device waiting for approval | `/me/device-pending` |
| M5 Location permission | `/me/location` |
| M6 Dashboard | `/me` |
| M7 Check in / check out with selfie | `/me/punch` |
| M8 My attendance | `/me/attendance` |
| M9 My profile | `/me/profile` |

Demo (mock API): phone `+91 98258 23746`, OTP `123456`.

## Structure
Folders named `(admin-portal)` and `(user-portal)` are route groups: they separate the files
and do not appear in the URL.
```
src/
  app/
    (auth)/login                 Sign-in chooser (Admin / HR or Employee)
    (admin-portal)/login/admin   W1 admin login
    (admin-portal)/(portal)/...  W2–W17 (admin sidebar + top bar)
    (user-portal)/login/employee Employee phone + OTP login
    (user-portal)/me/...         Employee pages (employee sidebar + top bar)
  components/
    admin-portal/                Admin-only: attendance, users, sites, shifts, reports, layout (Sidebar, Topbar)…
    user-portal/                 Employee-only: EmployeeShell, LocationBanner, DemoPanel
    shared/                      Used by both: ui, map, auth (sign-in card), layout (Logo, PageHeader)
  lib/
    admin-portal/                Admin session
    user-portal/                 Employee session store, mock API, live location
    api/                         API request/response types for the backend
    types, format, geo, alerts-store, cn
```
