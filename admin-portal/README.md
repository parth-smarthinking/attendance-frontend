# WorkTrack Admin Portal

Admin web portal for the Geo-Fenced Attendance Platform (Phase 1, BRD section 8.2).
For Super Admin, Admin (HR) and Managers. Employees use the mobile app in the repo root.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Leaflet + OpenStreetMap · Recharts · lucide-react

> Frontend only. All pages run on demo data from `src/lib/mock-data.ts` until the backend API exists.

## Run
```bash
export PATH="/opt/homebrew/opt/node@22/bin:$PATH"   # if node isn't on your PATH
npm install
npm run dev          # http://localhost:3000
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
| W1 Login | `/login` |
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

## Structure
```
src/
  app/(auth)/login        W1
  app/(portal)/...        W2–W17 (shared sidebar + top bar layout)
  components/ui           Button, Card, Badge, Table, Modal, form fields, status badges…
  components/layout       Sidebar, Topbar, PageHeader, Logo
  components/map          Leaflet map (fences, pins, polygon drawing)
  lib/                    types, mock data, formatting, session
```
