# API payloads

Request and response types for every backend call the admin portal makes, taken from BRD section 7.
The wire format is snake_case JSON under `/api/v1`.

- One file per module (`users.ts`, `sites.ts`, …) holds its query, request and response types.
- `endpoints.ts` maps every call to its method, path and payload types, so a fetch helper can infer them.
- `mappers.ts` converts API objects to the UI types in `lib/types.ts`, and form data to request bodies.

Admin pages call these through `lib/admin-portal/api.ts`, which maps each result with a `from…` mapper.

## Pages and their endpoints

| Page | Endpoints |
| --- | --- |
| W1 Login | `POST /auth/login`, `POST /auth/login/otp/verify`\*, `POST /auth/login/otp/resend`\*, `POST /auth/password/forgot`\*, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me` |
| W2 Dashboard | `GET /dashboard/today`, `GET /dashboard/trend`\* |
| W3 Attendance | `GET /attendance` |
| W4 Attendance day | `GET /attendance/:id`, `PATCH /attendance/:id`, `PATCH /punches/:id/review`, `GET /audit-logs?entity_type=attendance_day&entity_id=` |
| W5 Punches | `GET /punches`, `PATCH /punches/:id/review`, `GET /files/signed-url` |
| W6 Blocked attempts | `GET /blocked-attempts` |
| W7 Users | `GET /users` |
| W8 Add / edit user | `POST /users`, `PATCH /users/:id`, `PUT /users/:id/sites`, `POST /users/:id/shifts`, `POST /users/:id/photo`, `GET /departments`, `GET /sites`, `GET /shifts` |
| W9 User detail | `GET /users/:id`, `POST /users/:id/deactivate`, `POST /users/:id/activate`, device actions |
| W10 Import users | `GET /users/import/template`, `POST /users/import` |
| W11 Devices | `GET /devices`, `POST /devices/:id/approve`, `POST /devices/:id/reject`, `POST /devices/:id/revoke` |
| W12 Sites | `GET /sites`, `DELETE /sites/:id`, `GET /sites/:id/users` |
| W13 Add / edit site | `POST /sites`, `GET /sites/:id`, `PATCH /sites/:id` |
| W14 Shifts | `GET /shifts`, `POST /shifts`, `PATCH /shifts/:id` |
| W15 Holidays | `GET /holidays?year=`, `POST /holidays`, `PATCH /holidays/:id`, `DELETE /holidays/:id` |
| W16 Reports | `GET /reports/{daily,muster,late,blocked,punch-audit,payroll}`, `POST /reports/export`, `GET /reports/exports/:id`, `GET /reports/exports`\* |
| W17 Settings | `GET /settings`, `PATCH /settings` |
| Audit log | `GET /audit-logs` |
| Overtime requests (Phase 2) | `GET /overtime-requests`, `POST /overtime-requests/:id/approve`, `POST /overtime-requests/:id/reject` |
| Alerts (Phase 2) | `GET /alerts`, `POST /alerts/:id/acknowledge`, `POST /alerts/:id/close` |
| Live map (Phase 2) | `GET /live-map?site_id=&department_id=` (refreshed every 60 s; Socket.IO `/live` is not used yet) |
| W18 Leave requests | `GET /leave-requests`\*, `POST /leave-requests/:id/approve`\*, `POST /leave-requests/:id/reject`\* (payloads in `leaves.ts`; page runs on dummy data in `lib/admin-portal/leave-requests.ts` until the backend has these) |
| W19 Leave balances | `GET /leave-balances?year=`\*, `POST /leave-balances/adjust`\*, `GET /leave-balances/adjustments?user_id=&year=`\* (payloads in `leaves.ts`; dummy data in `lib/admin-portal/leave-balances.ts`) |
| W20 Leave types | `GET /leave-types`\*, `POST /leave-types`\*, `PATCH /leave-types/:id`\* (payloads in `leave-types.ts`; dummy data in `lib/admin-portal/leave-types.ts`) |
| W21 Regularizations | `GET /regularizations`\*, `POST /regularizations/:id/approve`\*, `POST /regularizations/:id/reject`\* (payloads in `regularizations.ts`; dummy data in `lib/admin-portal/regularizations.ts`) |
| W18 Face enrolment (Phase 3, Face tab on user detail) | `GET /users/:id/face`\*, `POST /users/:id/face/enrol`\*, `POST /users/:id/face/re-enrol`\*, `POST /users/:id/face/reset`\* (payloads in `face.ts`; dummy data in `lib/admin-portal/face.ts`) |
| W21 HRMS sync (Phase 3, Super Admin only) | `GET /hrms-sync/template`, `GET /hrms-sync/runs`, `POST /hrms-sync/runs` (multipart `file`), `GET /hrms-sync/runs/:id`; the HR system pushes to `POST /integrations/hrms/files` with an `hrms:write` API key (payloads in `hrms-sync.ts`, field shapes not published yet; dummy data in `lib/admin-portal/hrms-sync.ts`) |
| W22 Analytics (Phase 3; Managers get their own team) | `GET /analytics/overview?from=&to=&department_id=&site_id=` (months as YYYY-MM, at most 12; payloads in `analytics.ts`, field shapes not published yet; dummy data in `lib/admin-portal/analytics.ts`) |
| W23 Companies (Phase 3, ORG-01; Super Admin of the default company) | `GET /companies`, `POST /companies` (code, name, first Super Admin), `PATCH /companies/:id` (name, is_active), `GET /companies/current` (payloads in `companies.ts`, request schemas not published yet; dummy data in `lib/admin-portal/companies.ts`) |
| W19 Integrations: API keys (Phase 3) | `GET /api-keys`\*, `POST /api-keys`\*, `POST /api-keys/:id/revoke`\* (payloads in `api-keys.ts`; dummy data in `lib/admin-portal/api-keys.ts`) |
| W20 Integrations: Webhooks + delivery log (Phase 3) | `GET /webhooks`\*, `GET /webhooks/:id`\*, `POST /webhooks`\*, `PATCH /webhooks/:id`\*, `DELETE /webhooks/:id`\*, `POST /webhooks/:id/rotate-secret`\*, `POST /webhooks/:id/test`\*, `GET /webhooks/:id/deliveries`\* (payloads in `webhooks.ts`; dummy data in `lib/admin-portal/webhooks.ts`) |
| **Employee pages (`/me`, payloads in `me.ts`)** | |
| M2/M3 Employee login | `POST /auth/otp/send`, `POST /auth/otp/verify` (device `platform: "WEB"`) |
| M4 Device pending | `GET /me/today` (`device_status`) |
| M5 Location permission | `POST /attendance/client-events` (`PERMISSION_DENIED`) |
| M6 Home | `GET /me/today`, `POST /attendance/client-events` (`LOCATION_OFF`) |
| M7 Selfie + punch | `POST /attendance/check-in`, `POST /attendance/check-out` (multipart, `toPunchFormData()`) |
| M8 My attendance | `GET /me/attendance?month=`, `GET /me/attendance/:date` |
| M9 Profile | `GET /me/profile`, `POST /auth/logout` |

\* Not in the BRD. The screen needs it, so the shape here is a proposal for the backend team to confirm.

## Other assumptions to confirm

- `remember_me` on login, and `device_status` as a user-list filter.
- `entity_label` on audit log entries. Without it, the mapper builds a label from the type and id.
- `site_id` as a holiday filter.
- The OTP challenge shape returned by `/auth/login` when the second factor is on.

## Employee web pages: assumptions to confirm

- The backend accepts `platform: "WEB"` in device registration. The browser makes its own device ID (`web-<uuid>`, kept in localStorage), so clearing browser data registers a new PENDING device.
- Web punches always send `is_mocked=false`, `is_rooted=false` and `provider="browser"`, because a browser can't detect fake GPS, root or emulators. The server's accuracy, freshness and geofence checks still apply.
- `GET /me/today` also returns `check_in_site`, `status`, `late_minutes` and `worked_minutes`, so Home doesn't need a second call.
- `GET /me/attendance/:date` returns `site`, and `GET /me/profile` returns `date_of_joining` and `device.device_uid`.
- The `/me` employee pages call the backend through `src/lib/user-portal/api.ts` (session token plus `X-Device-Id`).
