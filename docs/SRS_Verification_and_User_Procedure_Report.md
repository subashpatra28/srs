# SRS Verification and User Procedure Report

**Prepared:** 25 November 2026  
**Purpose:** Presentation-ready overview of system procedures, role capabilities, feature coverage, and verification results.

## Executive summary

SRS provides authenticated employee, manager, and administrator workflows for attendance, leave, notifications, profiles, documents, users, devices, shifts, assets, reporting, settings, and audit records. The current frontend production build completes successfully. The repository also contains several known gaps between navigation, services, and backend routes; these are listed in the findings section and should be addressed before declaring every feature fully accepted.

## User roles

| Role | Primary responsibilities | Main working areas |
|---|---|---|
| Employee | Maintain personal records and submit requests | Dashboard, profile, attendance, leave, notifications, password and sessions |
| Manager | Review department activity and approve leave | Employee features plus department leave approvals, scoped users, attendance review and reports through permitted APIs |
| Admin | Operate and configure the system | User lifecycle, final leave approval, devices, imports, reports, settings, shifts, assets, document expiry and audit logs |

## Standard sign-in procedure

1. Open the login page.
2. Complete the CAPTCHA challenge and enter credentials.
3. Submit the form and wait for the authenticated dashboard.
4. Confirm that the sidebar shows only features available to the signed-in role.
5. Use logout to terminate the session.

Password recovery is available through the forgot-password and reset-password routes. Authenticated users can change their password and review or revoke active sessions.

## Employee operating procedure

### Dashboard and notifications

1. Review todayâ€™s attendance, monthly attendance, leave balances, upcoming leave, announcements, and recent activity.
2. Open Notifications to filter messages, mark one or all as read, update preferences, or remove notifications.
3. Use the live notification stream where enabled.

### Attendance

1. Open My Attendance.
2. Apply date and pagination filters.
3. Review attendance status and recorded working hours.

Attendance regularization APIs exist, but the current frontend does not expose a complete employee regularization page.

### Leave application

1. Open My Leaves and select Apply Leave.
2. Select an active leave type.
3. Select start and end dates.
4. Select Full day or Half day.
5. For a half day, select the exact date within the date range and choose First half or Second half.
6. Enter a reason and submit.
7. Confirm the request appears as Pending.
8. Track the result in My Leaves, leave details, and Notifications.

The backend validates date order, past dates, overlap with existing pending or approved leave, leave balance, and active leave type. A half-day in a multi-day range is calculated as the selected range minus 0.5 day.

### Profile and documents

1. Open Profile and review personal information.
2. Edit permitted profile fields and save.
3. Upload, download, or delete personal documents subject to backend type, size, signature, and malware checks.

## Manager operating procedure

1. Sign in and review the personal dashboard, attendance, leave, profile, and notifications.
2. Open Leave Approvals.
3. Review requests for the managerâ€™s department.
4. Approve or reject with a reason when rejecting.
5. If two approval levels are configured, confirm that manager approval changes the request to Awaiting HR.
6. Admin completes the final HR-stage decision.

Manager permissions also support department-scoped user listing, attendance correction and review, reporting, leave decisions, and expiring-document queries through backend APIs. Some of these capabilities do not currently have matching frontend pages.

## Admin operating procedure

### User lifecycle

1. Open User Management.
2. Search, create, edit, activate, deactivate, or inspect users.
3. Manage onboarding, manager assignment, status, and related account actions.
4. Confirm that new users receive default leave balances.

### Attendance and devices

1. Import attendance reports from Attendance Import.
2. Review team attendance and attendance reports.
3. Register and configure attendance devices.
4. Test device connectivity, rotate keys where supported, and review device logs.

### Reports and settings

1. Open Reports and Analytics for attendance, leave, department, employee, and export views.
2. Configure system settings and holidays.
3. Review data residency and failed notification delivery information.
4. Use Audit Logs to filter, inspect, and export activity records.

### Shifts and assets

1. Create shifts and assign them to users with effective dates.
2. Create assets and assign them to employees.
3. Record returns, review asset summaries, and export CSV data.

## Feature coverage matrix

| Feature | Employee | Manager | Admin | Current status |
|---|---:|---:|---:|---|
| Dashboard | Yes | Yes | Yes | Routed and service-backed |
| Personal attendance | Yes | Yes | Yes | Routed and service-backed |
| Team attendance | No | Navigation only | Yes | Manager route guard mismatch |
| Attendance import | No | No | Yes | Routed |
| Leave application | Yes | Yes | Yes | Routed; half-day date and period supported |
| Leave approval | No | Department | All | Routed; two-level flow supported |
| Notifications | Yes | Yes | Yes | Routed and service-backed |
| Profile and documents | Own data | Own data | Own and permitted user data | Routed |
| User management | No | API-scoped | Yes | Admin pages routed |
| Devices | No | No | Yes | List/configuration available; detail/delete gaps remain |
| Reports | Personal views | API capability | Yes | Admin pages routed |
| System settings | No | No | Yes | Routed |
| Shifts | No | No | Yes | Routed |
| Assets | No | No | Yes | Routed |
| Audit logs | No | No | Yes | Routed |

## Verification performed

| Check | Result | Evidence or limitation |
|---|---|---|
| TypeScript build and Vite production build | Passed | `npm run build` completed successfully |
| Frontend focused lint | Passed | `npm run lint:src` completed without errors |
| Vitest test runner | Passed | 5 files and 12 tests passed, including role guard and API contract checks |
| Backend pytest suite | Passed | 142 passed; deprecation warnings remain |
| PostgreSQL migrations | Passed | Local database `srs_db` upgraded to `d10e8f2a7c44` |
| Alembic checks | Passed | Single head; `alembic check` reports no new upgrade operations |
| Authorization matrix | Passed locally | Representative anonymous and employee/manager/admin permission coverage added |
| Leave overlap regression | Added | Conflicting sequential submissions cannot both persist; full suite rerun pending |
| Hosted CI run | Pending | Docker is unavailable locally; no hosted workflow run has completed |
| E2E role acceptance | Pending | Employee, manager, and admin walkthrough evidence remains outstanding |

## Known findings before final acceptance

1. Attendance regularization, scheduled-report management, department CRUD, announcement authoring, and leave-type administration remain API capabilities without complete dedicated frontend pages; product owners should confirm whether these require UI before release.
2. Authorization coverage is representative and must be expanded to every protected endpoint.
3. Backup/restore rehearsal, accessibility, privacy controls, and production monitoring checks remain production gates.

## Acceptance status

**Conditional sign-off readiness: pending steps 1–5.** Lint and assets metadata drift, Alembic CI checks, findings 1–4, and initial role-guard/contract tests are complete locally. A hosted CI run, exhaustive authorization and PostgreSQL leave concurrency coverage, and role-specific e2e evidence remain before this report can be marked ready for conditional sign-off. Security, backup, and accessibility checks remain a production gate.
## Recommended acceptance sequence

1. Confirm PostgreSQL database `srs_db` is running.
2. Run Alembic migrations and confirm default leave types exist. The local database migration is now verified.
3. Start the backend and verify `/api/health` returns database `ok`.
4. Create or use one account for each role.
5. Execute the employee, manager, and admin procedures in this report.
6. Resolve the listed route/API gaps and document whether the remaining API-only workflows are intentionally API-only.
7. Reconcile assets index drift, then run build, focused lint, frontend tests, the complete backend suite, and the CI workflow in an unrestricted environment.

## Conclusion

The principal employee-facing flows are implemented, including the corrected leave-type initialization, database defaults, multi-day half-day selection, and first-half or second-half choice. Backend tests, frontend tests, and local PostgreSQL migrations have now passed. The migration graph needed a merge revision so `alembic upgrade head` resolves; that correction is recorded in the migration history. Full release sign-off should wait until CI is run, the assets schema drift is resolved, the documented route/API mismatches are fixed or accepted, and the broader security and operational assurance items are completed.
