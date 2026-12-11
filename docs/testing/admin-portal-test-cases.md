# Admin Web Portal — Test Cases

Scope: admin web portal (`web-portal/`) against the backend API and PostgreSQL.
Each case is checked in three places: the **UI** (what the admin sees), the **API**
(network request and status code) and the **DB** (the row that was written).

Environment: backend `http://localhost:3000` (branch `testing`), portal
`http://localhost:3001` (branch `testing`), local PostgreSQL / Redis / MinIO.
Signed in as Super Admin unless a case says otherwise.

Result: ✅ pass · ❌ fail (bug logged below) · ⚠️ pass with a note · ⏭ not testable here

## Dummy data used

| Area | Records |
| --- | --- |
| Departments | Operations, Sales, Human Resources, IT |
| Sites | Head Office (existing), + Pune Warehouse, Mumbai Branch |
| Shifts | General Shift (existing), + Morning 07:00–15:00, Evening 14:00–22:00, Night 22:00–06:00 |
| Holidays | Christmas (25 Dec), New Year (1 Jan), Makar Sankranti (14 Jan), Republic Day (26 Jan) |
| Users | Test Employee One/Two/Three (TEST001–003, employees), Test Manager (TESTM01, manager) |
| Leave / corrections | 3–4 requests from the test employees, approved / rejected from the portal |

## 1. Authentication and access

| ID | Case | Expected | Result |
| --- | --- | --- | --- |
| AUTH-01 | Sign in with correct email and password | Lands on Dashboard; name and role in the header || ✅ |
| AUTH-02 | Sign in with wrong password | Clear error, stays on sign-in, no crash || ✅ wrong password and unknown email both return the same "Email or password is wrong" (401) |
| AUTH-03 | Open `/dashboard` while signed out | Redirects to sign-in, returns to the page after sign-in || ✅ redirects to sign-in with next=/attendance. ⚠️ the page filters in the URL (?from=…) are dropped |
| AUTH-04 | Sign out | Back to sign-in; protected pages redirect again || ⏭ not run — signing out would end your session; please click Log out once yourself |
| AUTH-05 | Menu by role | Super Admin sees Settings, Companies, Login OTPs; Manager does not || ✅ checked via API as TESTM01: sees only own 3 employees; 403 on settings, sites, devices, audit log, OTPs, companies |

## 2. Dashboard

| ID | Case | Expected | Result |
| --- | --- | --- | --- |
| DASH-01 | Dashboard loads with today's data | KPI tiles, chart and table render, no error overlay || ✅ no error overlay; regression for ON_LEAVE crash fixed |
| DASH-02 | KPI numbers match the database | Tracked / checked in / out / absent equal DB counts for today || ✅ 8 tracked = 6 not yet in + 2 off (2 on leave), matches DB |
| DASH-03 | Every attendance status renders | Present, Late, On leave, Week off, etc. show a badge (regression: ON_LEAVE crash) || ✅ On Leave badge renders; "Week off / Holiday" tile renamed "Off today" and shows how many are on leave |
| DASH-04 | Alerts bell | Shows open alerts count and list || ✅ bell lists open alerts; count updates after acknowledge/close |
| DASH-05 | Export | Downloads a file without error || ✅ export returns a valid .xlsx; site and department filters correct |

## 3. Users

| ID | Case | Expected | Result |
| --- | --- | --- | --- |
| USR-01 | List, search and filter users | Results update; counts correct || ✅ list, search ("three"), department, site and role filters all correct |
| USR-02 | Create employee with department, site, shift, manager | Saved; row in `users`, `user_sites`, `user_shifts` || ✅ TESTM01 (UI, with password), TEST001 (UI), TEST002/TEST003 (API); DB user_sites/user_shifts/manager correct |
| USR-03 | Create with duplicate phone / employee code / email | Field error shown, nothing saved || ✅ duplicate employee code and duplicate phone both rejected with clear messages |
| USR-04 | Create with missing required fields | Inline validation, no request sent || ✅ all required fields flagged; manager role requires email + password |
| USR-05 | Edit user (name, department, site, shift) | Saved; DB updated; audit log entry || ✅ designation edit saved |
| USR-06 | Deactivate and reactivate user | Status changes; inactive user gets no OTP || ✅ deactivate/activate with confirmation; inactive user gets same OTP reply but no OTP is generated |
| USR-07 | User detail page tabs (profile, attendance, devices, face) | All tabs load || ✅ Profile, Sites & shift history, Device history, Last 30 days, Face tabs all load |
| USR-08 | Bulk import page | CSV template downloads; preview validates rows || ⚠️ preview works, but shows only the first error per row, and an existing code is silently treated as an update |

## 4. Sites

| ID | Case | Expected | Result |
| --- | --- | --- | --- |
| SITE-01 | List sites | Shows all sites with type, radius, users || ✅ |
| SITE-02 | Create circle site on the map | Saved with centre and radius; row in `sites` || ✅ Pune Warehouse (circle 150 m) saved; DB centre/radius correct; audit CREATE |
| SITE-03 | Create polygon site | Saved; polygon stored || ✅ Mumbai Branch polygon (4 pts) saved; DB boundary correct. ⚠️ clicking the first point adds a 5th point instead of closing — use "Close polygon" |
| SITE-04 | Edit site radius / name | Saved; DB updated || ✅ radius 150→200 m and time window 08:00–20:00 saved; audit UPDATE |
| SITE-05 | Test a point inside / outside | "Inside" / "outside by X m" || ⏭ not run (Test point tool on the map) |
| SITE-06 | Invalid input (radius 0, empty name) | Validation error || ✅ empty code/name, radius 0, half time window all rejected |

## 5. Shifts

| ID | Case | Expected | Result |
| --- | --- | --- | --- |
| SHF-01 | Create day shifts (Morning, Evening) | Saved; times and grace correct || ✅ Morning 07:00–15:00 (grace 15), Evening 14:00–22:00 (Sun+Sat off) |
| SHF-02 | Create overnight shift (Night 22:00–06:00) | Saved and shown as overnight || ✅ Night 22:00–06:00 detected as night shift; DB is_night_shift = true |
| SHF-03 | Edit shift | Saved; revision recorded (`shift_revisions`) || ✅ grace 15→20 saved as new revision effective tomorrow (shift_revisions) |
| SHF-04 | Invalid times / duplicate name | Validation error || ✅ duplicate name and start = end rejected |

## 6. Holidays

| ID | Case | Expected | Result |
| --- | --- | --- | --- |
| HOL-01 | Add 4 holidays | Listed by date; rows in `holidays` || ✅ 4 holidays saved incl. Makar Sankranti optional for Pune only |
| HOL-02 | Duplicate date | Error, nothing saved || ✅ duplicate date rejected |
| HOL-03 | Edit and delete a holiday | Updated / removed in DB || ✅ rename saved; delete with confirmation removed the row; audit CREATE/UPDATE/DELETE |

## 7. Devices

| ID | Case | Expected | Result |
| --- | --- | --- | --- |
| DEV-01 | Pending / Approved / All tabs | Lists and counts correct || ✅ Pending/Approved/All tabs and counts correct; emulator flag shown |
| DEV-02 | Approve a pending device | Approved; user's previous approved device revoked || ✅ 2nd phone pending; approve revoked the old phone and its login session |
| DEV-03 | Reject / revoke a device | Status updated in DB; audit entry || ✅ reject requires remark; emulator device cannot be approved (UI hides it, API returns 400) |

## 8. Attendance, punches, blocked attempts

| ID | Case | Expected | Result |
| --- | --- | --- | --- |
| ATT-01 | Attendance list with date range and status filter | Rows and filters correct, including On leave || ✅ Dec range 38 records; On Leave filter returns exactly the 4 leave days |
| ATT-02 | Attendance day detail | Punches, selfies, timeline load || ✅ punches, source, map and history load |
| ATT-03 | Admin correction of a day (times / status) | Saved; audit log has old and new values || ✅ reason required; history shows 06:40→06:30 PM and 545→535 min; overtime re-calculated and sent back to Pending |
| PUN-01 | Punches list with filters | Loads; selfie thumbnails open || ✅ 13 punches with location, accuracy, device |
| PUN-02 | Mark a punch Suspicious / Verified | Review status saved || ✅ marked Suspicious with remark; audit REVIEW_PUNCH |
| BLK-01 | Blocked attempts list | Loads with reasons || ✅ 2 attempts with reasons |
| EXP-01 | Export attendance / punches / blocked attempts | File downloads || ✅ dashboard, attendance, users, devices, departments, punches, blocked attempts, audit log all return valid .xlsx |

## 9. Leave

| ID | Case | Expected | Result |
| --- | --- | --- | --- |
| LT-01 | Leave types list, create, edit | Saved; DB updated || ✅ Comp Off (CO, unpaid, 4 days) added; duplicate code rejected |
| LB-01 | Leave balances list | Balances per employee and type || ⚠️ loads, but shows only ONE leave type (Casual). Sick/Earned balances are not visible anywhere in the portal |
| LB-02 | Adjust a balance | Balance changes; reason recorded || ✅ +1 day with reason; DB adjusted = 1, balance 13 |
| LR-01 | Leave requests list and filters | Pending / approved / rejected || ⚠️ list works, but has no leave-type column (sick vs casual not visible without opening) |
| LR-02 | Approve a request | Status Approved; balance deducted; employee notified || ✅ approved; CL balance 12→10; both days ON_LEAVE; employee notified; overlapping request then refused at approval |
| LR-03 | Reject a request with a remark | Status Rejected; employee notified || ✅ remark required; rejected; employee notified |

## 10. Corrections (regularizations) and overtime

| ID | Case | Expected | Result |
| --- | --- | --- | --- |
| REG-01 | List corrections | Loads with type and status || ✅ 3 requests listed with type and requested times |
| REG-02 | Approve a correction | Attendance day updated; employee notified || ✅ approved; 10 Dec became Present 09:35–18:40, 9h 05m, not late; overtime request created automatically |
| REG-03 | Reject a correction | Status Rejected || ✅ rejected with remark; day unchanged |
| OT-01 | Overtime list and approve / reject | Status saved || ✅ +65 min approved and counted |

## 11. Monitoring

| ID | Case | Expected | Result |
| --- | --- | --- | --- |
| MAP-01 | Live map | Map loads, sites and checked-in employees shown || ✅ map, site fences and counters load (no one checked in today) |
| ALR-01 | Alerts list, acknowledge / resolve | Status saved || ✅ acknowledge and close need a remark; counts and bell update |

## 12. Insights and system

| ID | Case | Expected | Result |
| --- | --- | --- | --- |
| ANA-01 | Analytics charts | Load without error || ❌→✅ "Late %" showed 133.3% (late days that ended Absent were counted). Fixed: now 66.7% |
| REP-01 | Reports: generate and download | Export job completes; file downloads || ✅ all 11 report previews return data; Muster .xlsx and Daily .pdf exports are valid files |
| SET-01 | Settings: change and save a value | Saved; audit entry; value applied || ✅ Default radius 100→120 saved, DB + audit (old/new) correct, then set back to 100 |
| SET-02 | Settings: invalid value | Validation error || ✅ -5 rejected ("Must be 0 or more") |
| CMP-01 | Companies page | Loads; edit saves || ✅ loads (1 company, 9 people); Deactivate disabled for default company. Create/rename not run |
| AUD-01 | Audit log | Shows the changes made during this test run || ✅ every action from this run is listed with before/after |
| OTP-01 | Login OTPs page | Shows OTP with employee name after "Send OTP" || ✅ OTP listed per employee after Send OTP |

## Bugs found

### Fixed during this run (uncommitted, branch `testing`)

| # | Area | Problem | Fix |
| --- | --- | --- | --- |
| 1 | Dashboard | Page crashed when an employee was On leave (`ON_LEAVE` unknown to the portal) | Added the status; unknown statuses now show a grey badge |
| 2 | Dashboard | "Week off / Holiday" tile also counts approved leave; its type file used the wrong field name | Tile renamed "Off today", shows "· N on leave"; type matches the API |
| 3 | Analytics (backend) | Late % above 100% (133.3%) | Late now counted only on days that counted as present |
| 4 | Sites | After creating a site the message said "updated" | Says "created" until saved again |
| 5 | Holidays, Leave requests, Corrections, Overtime | "1 holidays" / "1 requests" | Singular for 1 |

### Fixed in the follow-up (uncommitted, branch `testing`)

| # | Area | Problem | Fix |
| --- | --- | --- | --- |
| 6 | Departments | No page to manage departments | New **Departments** page under Manage: add, rename, activate/deactivate, duplicate checks. Inactive departments are hidden from the user form |
| 7 | Leave balances / requests | Only Casual Leave visible; no leave type on requests | Leave-type picker on Leave Balances (export named per type); **Type** column, type filter and type in the request dialog on Leave Requests |
| 8 | Bulk import (backend + portal) | Only the first error per row; existing codes silently updated | Server reports every problem in a row; preview has an **Action** column (New / Update) and a warning when rows will overwrite existing employees |
| 9 | Leave (backend) | Overlapping pending requests accepted | Applying is refused when the days overlap a pending or approved request |
| 10 | Sites | Clicking the first polygon point added a point | The first point turns green once there are 3+ points; clicking it closes the shape |
| 11 | Sign-in | Redirect dropped the address's query string | `next` keeps the full address (e.g. `/alerts?alert=…`); `/\` paths rejected as off-site |

Backend e2e: 114 / 114 pass (new tests for multi-error import rows and pending-overlap leave).

### Notes (by design)

- Leave balances are created on first use with the full yearly quota.
- Rooted / emulator phones can't be approved (UI and API); they raise a High alert.
- The Login OTPs list is kept in memory and clears when the backend restarts.
- Login is limited to 5 OTP requests per minute per client.
