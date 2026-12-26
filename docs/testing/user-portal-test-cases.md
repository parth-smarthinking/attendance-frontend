# User (employee) web portal — test cases

Branch: `testing-user-web` (frontend and backend). Portal: http://localhost:3001/login/employee · API: http://localhost:3000/api/v1.

Each case is checked three ways where it applies: **UI** (what the employee sees), **API** (status and body), **DB** (rows written).

The browser pane has no GPS or camera, so location and the selfie are simulated in the page (a fixed GPS position and a generated camera picture). The server still does every real check (geofence, accuracy, age, device).

## Test data

| Who | Phone | Device | Site / shift |
| --- | --- | --- | --- |
| TEST001 Test Employee One (signed in by you) | 9000000101 | Browser "Chrome on macOS", approved | Head Office (circle 400 m) · General 9:30 AM–6:30 PM |
| TEST002 Test Employee Two | 9000000102 | iPhone approved | Pune Warehouse · Morning |
| TEST003 Test Employee Three | 9000000103 | emulator rejected | Mumbai + Head Office · Night |
| TESTM01 Test Manager | 9000000104 | none | Pune Warehouse · General |

## Cases

| ID | Area | Steps | Expected | Result |
| --- | --- | --- | --- | --- |
| UA-01 | Sign-in | Phone → OTP → verify | Lands on Home, session stored, device row WEB || Pass. Lands on the location step, then Home; device row WEB |
| UA-02 | Sign-in | Wrong OTP | Clear error, no session || Pass. UI "Wrong code. 2 tries left.", boxes cleared; API 401 OTP_INVALID |
| UA-03 | Sign-in | Unknown phone / invalid phone | Same neutral message; no OTP created || Pass. Unknown number gets the same 200 reply and no SMS is sent; "12345" → 400 "Enter a valid mobile number" |
| UA-04 | Sign-in | Inactive employee | Refused || Not run (would mean deactivating a test employee) |
| UA-05 | Sign-in | Open /me signed out | Redirect to /login/employee || Pass. Redirects to /login/employee; now keeps ?next= so you return to the page you asked for (fixed) |
| UA-06 | Sign-in | Log out | Back to login; refresh token revoked in DB || Pass. Back to sign-in, session cleared, refresh token revoked in DB. Now goes to the employee sign-in instead of the generic /login (fixed) |
| UD-01 | Device | New browser for a user with an approved phone | "Waiting for approval" page; no data shown || Pass. TEST002 on a new browser: PENDING, "Waiting for approval" page, Refresh keeps it waiting, punch refused DEVICE_NOT_APPROVED |
| UD-02 | Device | Admin approves | Employee can continue; old device revoked || Not run (needs an admin session; approval flow was tested in the admin portal run) |
| UD-03 | Device | Device revoked while signed in | Next call refused, employee sent out || Not run (needs an admin session) |
| UH-01 | Home | Open Home | Greeting, date, today's shift and site || Pass |
| UH-02 | Home | Month summary | Days / late / absent / hours match DB || Pass. "1 days" grammar fixed |
| UH-03 | Home | Recent days table | Rows match attendance_days || Pass |
| UH-04 | Home | Location states | Blocked / outside / inside / poor accuracy each shown correctly || Pass. Inside / outside 712 m / ±120 m / blocked each shown, button off when it should be |
| UP-01 | Punch | Check in inside the site with a selfie | 201; punch + attendance day + selfie stored; Home shows time || Pass. TEST001 Head Office and TEST002 Pune Warehouse; punch, day and selfie stored |
| UP-02 | Punch | Check in again | Refused (already checked in) || Pass. ALREADY_CHECKED_IN |
| UP-03 | Punch | Check in outside the site | Refused with "outside your site"; blocked attempt saved || Pass. OUTSIDE_GEOFENCE, blocked attempt saved |
| UP-04 | Punch | Poor GPS accuracy, position inside the site | Accepted; accuracy saved with the punch || Not re-run since the rule changed |
| UP-05 | Punch | Old GPS fix (> 30 s) | Refused || Pass. STALE_LOCATION |
| UP-06 | Punch | Location permission denied | Button off; client event saved as blocked attempt || Pass. CLIENT PERMISSION_DENIED blocked attempt saved |
| UP-07 | Punch | Retake selfie / cancel | Works, nothing sent on cancel || Pass |
| UP-08 | Punch | Check out | 201; worked time computed; Home updates || Pass. Result screen now shows "Day counts as", "Left early by" and "0h 00m" for a zero-minute day (fixed) |
| UP-09 | Punch | Late check-in flag | is_late per shift grace || Pass. Late by 180 min (TEST001), 335 min (TEST002) from shift start |
| UL-01 | Location help | Open "Fix it" page | Clear steps, back to Home || Pass. Added steps for computer browsers and Mac Location Services (fixed); "Not now" returns to Home |
| UT-01 | My attendance | Month view | Days and summary match DB, including leave days || Pass. On leave card added (fixed) |
| UT-02 | My attendance | Previous / next month | Loads; future months sensible || Pass. Next month disabled in the current month |
| UT-03 | My attendance | Day detail | Punches, times, site, selfie for that day || Pass. Replaced punches and break punches now labelled (fixed) |
| UT-04 | My attendance | Day with no record | Friendly empty state || Pass |
| UR-01 | Profile | Open profile | Name, code, phone, department, manager, sites, shift match DB || Pass (see findings) |
| UG-01 | Pings | While checked in | Pings accepted and saved || Pass |
| UG-02 | Pings | Not checked in | Pings skipped || Pass. Server 422 NOT_CHECKED_IN; the app stops sending |
| US-01 | Security | Employee token on admin endpoints | 403 || Pass. /users, /settings → 403 |
| US-02 | Security | Another employee's day / selfie key | Refused || Pass. Another user's selfie key → 404 |
| US-03 | Security | Token used with a different X-Device-Id | Refused || Pass. Wrong X-Device-Id → 401 |
| UI-01 | Layout | Phone-size screen | Bottom navigation, nothing cut off || Pass |
| UI-02 | Console | Every page | No errors || Pass. Only the expected 4xx from refusal tests; no script errors |

## Bugs found

| # | Area | Problem | Status |
| --- | --- | --- | --- |
| 1 | Home | "1 days" in This month; Worked today blank right after check-in | Fixed |
| 2 | My attendance | No On leave count in the month summary | Fixed |
| 3 | My attendance | Replaced punches and break punches looked like real check-ins | Fixed (frontend + backend `counted` flag) |
| 4 | Punch | Check-out result didn't say how the day will count | Fixed |
| 5 | Punch | Zero-minute day showed "Worked today –" | Fixed |
| 6 | Location help | Steps only for phones, none for laptop browsers | Fixed |
| 7 | Sign-in | Log out went to the generic /login; sign-in always returned to Home | Fixed |
| 8 | Device | A pending (unapproved) device can still read today, profile and month data; only punching is blocked | Finding: decide whether this is intended |
| 9 | Punch | Browser punches are saved with source MOBILE | Finding |
| 10 | Scope | No leave, corrections, overtime or break buttons in the web portal (backend has them) | Finding |
| 11 | My attendance | Future holidays not shown on the calendar | Finding |
| 12 | Profile | "Week off: As per shift" doesn't name the days | Finding |
| 13 | All pages | Browser tab title is "My attendance" on every page | Finding |
