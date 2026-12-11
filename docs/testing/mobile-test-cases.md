# Employee mobile app — test cases

Branch: `testing-mobile` (frontend and backend). App: Expo dev build on Metro · API: http://192.168.1.41:3000/api/v1.

Devices: iOS Simulator iPhone 18 Pro and Android emulator Medium Phone API 36. Each case is checked three ways where it applies: **UI** (what the employee sees), **API** (status and body, read in the backend log), **DB** (rows written).

The simulators have no camera, so the dev build sends a sample selfie (only in a debug build on a simulator). GPS is set from the Mac (`xcrun simctl location …` and `adb emu geo fix …`). In a dev build on a simulator the integrity check reports "not rooted, not an emulator"; the release build reports the truth.

## Test data

| Who | Phone | Device | Site / shift |
| --- | --- | --- | --- |
| TEST002 Test Employee Two | 9000000102 | iOS approved; Android emulator pending (this run) | Pune Warehouse · Morning |
| TEST003 Test Employee Three | 9000000103 | Android emulator rejected | Mumbai + Head Office · Night |
| TESTM01 Test Manager | 9000000104 | iOS Simulator, auto-approved as first device (this run) | Pune Warehouse (circle 200 m) · General 9:30 AM–6:30 PM |

## Cases (iOS)

| ID | Area | Steps | Expected | Result |
| --- | --- | --- | --- | --- |
| MA-01 | Sign-in | Short phone number | Inline error, no OTP sent | Pass. "Enter your 10-digit mobile number." Error now clears as you type (fixed) |
| MA-02 | Sign-in | Send OTP | 200; OTP screen | Pass |
| MA-03 | Sign-in | Wrong OTP | Error, attempts left | Pass. "Wrong code. 2 attempts left." |
| MA-04 | Sign-in | Correct OTP, first device | Signed in; device auto-approved; consent step | Pass. Device row IOS APPROVED; "Agree and allow location" |
| MA-05 | Device | Revoked device | "Device not allowed", no data | Pass |
| MA-06 | Device | Log out from the device screen | Refresh token revoked (204), back to sign-in | Pass. The screen briefly showed "Waiting for approval / Signed in as –" while leaving (fixed) |
| MH-01 | Home | Open Home | Greeting, date, shift, site banner, notification badge | Pass |
| MH-02 | Home | Inside the site | "Inside Pune Warehouse", button on | Pass |
| MH-03 | Home | Outside the site | Distance shown, button off | Pass. "801 m away" |
| MH-04 | Home | Pull to refresh | Data reloads, spinner goes away | Pass after fix. Spinner stuck at the top with a large blank gap after switching tabs (fixed) |
| MP-01 | Punch | Check in with sample selfie | Result screen; punch + day + selfie in DB | Pass |
| MP-02 | Punch | Check out | Result with worked time; punch + day updated | Pass. "12:56 PM at Pune Warehouse. Worked 9m."; DB worked_minutes 9, CHECK_OUT punch, selfie stored |
| MP-03 | Punch | Day status after a 9-minute day | ABSENT (below half-day minimum, BRD rule 5) | Pass. Home shows Absent and "You're done for today" |
| MP-04 | Pings | Location ping while checked in | First ping soon after check-in, then every 15 min | Fail before fix. No ping in 9 minutes: the last ping time from the previous account on this phone was kept (fixed: cleared when tracking stops) |
| MC-01 | Attendance | Month calendar, summary, day detail with selfie | Match DB | Pass |
| ML-01 | Leave | Balances | Match leave_balances | Pass |
| ML-02 | Leave | Submit without dates / reason | Inline errors | Pass. Errors now clear when the field is changed (fixed) |
| ML-03 | Leave | 24–28 Dec (25 Dec is a holiday) | 3 working days, holiday greyed | Pass after fix. App said 4 days, server saved 3 (fixed with new `GET /me/holidays`) |
| ML-04 | Leave | Submit | PENDING row in DB | Pass. CL 3 days |
| ML-05 | Leave | Overlapping request | Refused | Pass. "Leave overlaps a request that is still waiting for approval" |
| ML-06 | Leave | Open request, Cancel, confirm | CANCELLED in DB, list updated | Pass |
| MR-01 | Corrections | Day picker | Last 7 days only, today excluded with a note | Pass |
| MR-02 | Corrections | Send without time | Inline error | Pass. Error now clears once the time is picked (fixed) |
| MR-03 | Corrections | Missed check-in 9 Dec, 9:00 AM | PENDING row, time stored in UTC | Pass. requested_check_in 03:30 UTC |
| MN-01 | Notifications | Open list | Unread count matches DB | Pass. 10 unread |
| MN-02 | Notifications | Tap one / Mark all read | read_at set; badge updates | Pass. 10 → 9 → 0, badge gone |
| MF-01 | Profile | Open Profile | Name, code, department, manager, joined, shift, phone, email, device | Pass. Matches users table |

## Cases (Android)

| ID | Area | Steps | Expected | Result |
| --- | --- | --- | --- | --- |
| AA-01 | Integrity | Release build on the emulator | "This phone is not allowed" | Pass |
| AA-02 | Sign-in | TEST002 on a new phone (already has an approved iPhone) | "Waiting for approval", device row ANDROID PENDING | Pass |
| AA-03 | Device | Log out from the pending screen | No flash of a signed-out state; back to sign-in | Pass (after fix) |
| AA-04 | Device | Admin approves, then approves another device for the same employee | Second approval revokes the first (one approved device per employee) | Pass. Approving TEST002's web browser 7 s later revoked the Android phone; Refresh showed "Device not allowed" |
| AA-05 | Device | Refresh on a revoked device | "Device not allowed", no waiting message | Pass after fix. It also showed "Still waiting for approval" under "Device not allowed" (fixed) |
| AA-06 | Device | Admin approves, Refresh | Home opens | Not run (mobile testing paused) |
| AA-07 | Punch / screens | Same checks as iOS | Same results | Not run (mobile testing paused) |

## Bugs found

| # | Area | Problem | Status |
| --- | --- | --- | --- |
| 1 | Apply leave | Day count left out week offs only; a holiday in the range made the app say 4 days when the server saved 3 | Fixed: backend `GET /me/holidays?from&to`, app counts and greys holidays |
| 2 | Apply leave | Date picker didn't mark holidays | Fixed (same change) |
| 3 | Forms | Error messages stayed after the field was fixed (sign-in phone, Apply leave, New correction) | Fixed |
| 4 | Log out | Device screen flashed "Waiting for approval / Signed in as –" while signing out | Fixed |
| 5 | All tabs | Pull-to-refresh spinner showed on background refreshes and stayed stuck on iOS with the content pushed down | Fixed |
| 6 | Pings | First ping after check-in delayed up to 15 min when someone pinged on the phone shortly before | Fixed |
| 7 | Device screen | After Refresh on a revoked device it said "Device not allowed" and "Still waiting for approval" together | Fixed |
| 8 | Date picker | Two taps on 10 Dec in the correction picker did nothing; 9 Dec worked. Code allows 10 Dec; not reproduced | Finding |
| 9 | Leave | Date picker doesn't mark days already on leave | Finding |
| 10 | Home | "Absent" badge next to "You're done for today" with a party icon reads oddly for a short day | Finding |
| 11 | Attendance calendar | Future holidays not shown (mobile and web); `GET /me/holidays` can now feed it | Finding |
