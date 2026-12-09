# API payloads

Request and response types for every backend call the admin portal makes, taken from BRD section 7.
The wire format is snake_case JSON under `/api/v1`.

- One file per module (`users.ts`, `sites.ts`, …) holds its query, request and response types.
- `endpoints.ts` maps every call to its method, path and payload types, so a fetch helper can infer them.
- `mappers.ts` converts API objects to the UI types in `lib/types.ts`, and form data to request bodies.

Pages still read `lib/mock-data.ts`. To connect a page, call the endpoint and map the result with `from…`.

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
| Live map (Phase 2) | `GET /live-map?site_id=&department_id=`, Socket.IO `/live` `ping.received` |

\* Not in the BRD. The screen needs it, so the shape here is a proposal for the backend team to confirm.

## Other assumptions to confirm

- `remember_me` on login, and `device_status` as a user-list filter.
- `entity_label` on audit log entries. Without it, the mapper builds a label from the type and id.
- `site_id` as a holiday filter.
- The OTP challenge shape returned by `/auth/login` when the second factor is on.
