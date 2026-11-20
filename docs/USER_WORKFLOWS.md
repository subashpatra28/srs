# SRS End-to-End User Workflows

This guide maps the user-facing React components to the FastAPI workflows they
call and records which roles can reach each page. It describes the behavior
visible in the current repository, not a proposed permission model.

## 1. Application flow and access model

The browser renders routes in `src/App.tsx`. `AuthProvider` loads and maintains
the current account; `ProtectedRoute` redirects unauthenticated users to login
and optionally checks their role; `Sidebar` filters links by role. Page
components call TypeScript services under `src/services/`, which send requests
to the configured `VITE_API_BASE_URL` (normally the backend `/api/v1` prefix).
FastAPI routers under `backend/app/api/endpoints/` validate the session,
permissions, ownership, and workflow rules before reading or writing SQLAlchemy
models.

The three account roles represented in the backend are `Employee`, `Manager`,
and `Admin`. There is no separate HR role in the role map; where the leave
process has two approval levels, the admin performs the final HR-stage action.
Frontend role checks compare role names case-insensitively. Backend
`ROLE_PERMISSIONS` uses the stored title-case role strings.

### Configured backend permission grants

| Role | Configured grants |
|---|---|
| Employee | `attendance:read:self`, `leave:request`, `notifications:manage:self` |
| Manager | `departments:read`, `reports:read`, `users:read`, `attendance:read`, `attendance:read:team`, `attendance:correct`, `leave:approve` |
| Admin | `users:read`, `users:manage`, `departments:read`, `departments:manage`, `devices:manage`, `reports:read`, `settings:manage`, `attendance:manage`, `attendance:read:team`, `attendance:correct`, `leave:approve` |

These are role-level grants, not a complete list of each endpoint's guard:
several self-service endpoints use `get_current_user` and ownership checks,
while other routes use named permission checks or an admin dependency.
`GET /api/v1/permissions/me` reports the configured map for the current role.

### Optional action comments

Before a signed-in user submits a state-changing action, the app offers an
optional comment dialog. The user can submit a comment (up to 2,000 characters)
or continue without one. A submitted comment is stored in the audit log with
the authenticated user, HTTP action, and API route; it is not added to the
business record. Leaving the comment blank does not block the action.

## 2. Component and page map

### Shared and public components

| Component(s) | Route / audience | Workflow |
|---|---|---|
| `AuthLayout`, `LoginPage`, `SliderCaptcha` | `/login`; public | Obtain a CAPTCHA challenge, submit credentials and the challenge, then establish the authenticated session. MFA is supported when requested by the auth API. |
| `ForgotPasswordPage` | `/forgot-password`; public | Request a password-reset flow using email and CAPTCHA. |
| `ResetPasswordPage` | `/reset-password/:token`; public | Validate the reset token and submit a replacement password. |
| `DashboardLayout`, `Header`, `Sidebar`, `Footer` | Authenticated shell | Render navigation, account controls, notification summary/stream entry points, and the active page. Sidebar links are filtered by role. |
| `ProtectedRoute`, `PublicRoute` | Route wrappers | Redirect unauthenticated users to `/login`; authenticated users are prevented from using public auth pages; role-restricted frontend routes redirect disallowed roles to `/dashboard`. |
| `ErrorBoundary`, `NotFoundPage`, `ServerErrorPage`, `UnauthorizedPage` | Shared/error handling | `ErrorBoundary` wraps the app in `src/main.tsx`; the other pages provide routed not-found, server-error, and unauthorized states. |
| `AttendanceStatusBadge`, `StatCard`, dashboard `LeaveBalanceCard` | Dashboard reuse | Display dashboard attendance status, summary values, and leave balances. |
| `AttendanceFilter`, `AttendanceTable`, attendance `StatusBadge` | Attendance reuse | Filter attendance records, render record rows, and label status values. |
| Leave `ApplyLeaveModal`, `LeaveBalanceCard`, `StatusBadge` | Leave reuse | Collect leave application details, show balances, and render leave status. |

`BugSquashCaptcha.tsx` remains in the source tree but its implementation and
the LoginPage reference are commented out; the active login and forgot-password
forms use `SliderCaptcha`.

### Routed application pages

| Route / component | Roles admitted by current frontend | Main work |
|---|---|---|
| `/dashboard` — `DashboardPage` | All authenticated roles | View the current user's own dashboard: attendance today and this month, leave balances, own pending/upcoming leave, recent attendance, and announcements returned by the dashboard/announcement services. |
| `/profile` — `MyProfile`; `/profile/edit` — `EditProfile` | All authenticated roles | View or edit the signed-in user's profile. `MyProfile` also lists, uploads, downloads, and deletes that user's profile documents. The backend additionally allows an Admin to access another user's documents. |
| `/settings/change-password` — `ChangePassword` | All authenticated roles | Change the current password and review/revoke active sessions. |
| `/attendance` — `MyAttendancePage` | All authenticated roles | View and filter the signed-in user's attendance history. |
| `/attendance/team` — `TeamAttendancePage` | Admin only in route guard; sidebar advertises Admin and Manager | View team records, with backend department scoping for Managers when calling the API. |
| `/attendance/reports` — `AttendanceReportsPage` | Admin only in route guard; sidebar advertises Admin and Manager | View attendance report data. The report endpoint's Manager-scope limitation is recorded below. |
| `/attendance/import` — `AttendanceImportPage` | Admin | Upload an attendance report for import. |
| `/leaves` — `MyLeavesPage` | All authenticated roles | View own balances, own applications, and a leave calendar; open the application modal. |
| `/leaves/:id` — `LeaveDetailsPage` | All authenticated roles at route level | View an application; backend allows the owner, Admin, or same-department Manager. Available detail actions depend on ownership/status and role. |
| `/leaves/approvals` — `LeaveApprovalsPage` | Admin and Manager | Review pending requests and history; approve/reject requests. Manager API operations are department-scoped. |
| `/notifications` — `NotificationsPage` | All authenticated roles | Filter/list notifications, receive stream updates, change preferences, mark one/all read, and remove notifications. |
| `/users` — `UsersListPage`; `/users/add` — `AddUserPage`; `/users/edit/:id` — `EditUserPage`; `/users/:id` — `UserDetailsPage`; `/users/onboarding` — `OnboardingAdminPage` | Admin | Manage accounts, profile details, status, onboarding, manager assignment, and associated user actions provided by the API. |
| `/devices` — `DevicesListPage`; `/devices/register` — `RegisterDevicePage`; `/devices/:id` — `DeviceDetailsPage` | Admin | View/configure attendance devices, locations, connection tests, API keys, and device logs. |
| `/reports` — `ReportsDashboardPage`; `/reports/departments` — `DepartmentAnalyticsPage` | Admin | View attendance/leave/department analytics and export reports. One department export option currently does not match backend accepted report types. |
| `/settings/system` — `SystemSettingsPage` | Admin | Read/update system settings; review timezone, holiday, data-residency, and failed-notification-delivery information; add/remove holidays. |
| `/settings/shifts` — `ShiftManagementPage` | Admin | Create shifts and assign shifts to users with effective dates. |
| `/settings/assets` — `AssetManagementPage` | Admin | List/create assets, assign/return assets, view summary, export CSV. |
| `/settings/document-expiry` — `DocumentExpiryPage` | Admin | Review user documents that expire within the selected period. |
| `/settings/audit-logs` — `AuditLogsPage` | Admin | Filter, inspect, and export audit records. |
| `/unauthorized`, `/error` | Error pages | Explicit unauthorized/server-error views. |

`src/App.tsx` currently defines two `path="*"` routes: a redirect to login and
then `NotFoundPage`. Because the route patterns are duplicates, the actual
unmatched-route experience should be treated as ambiguous until the duplicate
is removed and verified.

## 3. End-to-end workflow by feature

### 3.1 Sign-in, session, and account recovery

1. A user opens `/login`; the page requests a CAPTCHA challenge and submits
   credentials plus the challenge to the auth service.
2. The auth API authenticates the user and returns an access/session result
   and role-bearing user profile; `AuthProvider` stores the authenticated
   state and loads `/auth/me` as needed.
3. Protected routes and sidebar navigation expose pages for the returned role.
4. On `/settings/change-password`, the user can change their password and
   inspect/revoke their own active sessions.
5. A user who cannot sign in can request reset from `/forgot-password`, then
   validate the emailed token and submit a new password at the token route.
6. Sidebar logout ends the current authenticated session and returns to login.
   State-changing requests prompt for an optional action comment before they
   are submitted; choosing to continue without a comment has no effect on the
   workflow.

### 3.2 Daily dashboard, announcements, and notifications

1. All three roles land on the same personal dashboard. The backend dashboard
   endpoint builds its attendance and leave values from the current user's
   records; it is not an organization-wide admin dashboard.
2. `DashboardPage` combines dashboard data with announcements from the
   announcement service. The UI displays announcements but the current page
   does not expose announcement create/delete controls.
3. The header and Notifications page use the notification service to show
   unread summary and notification items. The page supports preference changes,
   live stream updates, mark-read, mark-all-read, and delete.
4. Leave and other workflow notifications are created subject to configured
   delivery/preference behavior; email delivery is handled by backend
   notification services and may be retried by the worker script.

### 3.3 Attendance

1. Every role can open My Attendance and query their own records with date and
   pagination filters.
2. Admin can open Team Attendance, Attendance Reports, and Import Report.
   The sidebar also offers team and report links to Manager, but frontend route
   guards currently admit only Admin for those routes.
3. Team records and correction/regularization review APIs are department
   scoped for Managers. Admin operations use the admin grants.
4. The backend and `attendanceService` implement employee regularization
   requests/status and Manager/Admin review, with Manager reviews limited to
   the reviewer's department. There is no current routed component invoking
   these regularization service methods, so these operations are API/service
   capabilities rather than verified user-facing pages.
5. Admin can upload attendance data through Attendance Import. Device events
   use the backend integration endpoint and device authentication rather than
   the browser user workflow.

### 3.4 Leave request and approval

1. Any authenticated user can open My Leaves, view current-year balances,
   browse their leave calendar, and open the application modal.
2. The user selects an active leave type, dates, duration, and reason. The
   backend rejects invalid/past date ranges, overlapping pending/approved
   applications, invalid durations, and insufficient paid-leave balance.
3. The application is stored as `Pending`. Active Admins and Managers in the
   applicant's department can receive approval notifications, subject to the
   notification preference.
4. Admins and Managers open Leave Approvals. The API limits Manager views and
   decisions to the Manager's department. Approvers can approve or reject;
   bulk approval is also available at the API level.
5. With one configured approval level, Manager approval completes the
   application. With two levels, Manager approval changes it to `Awaiting HR`;
   Admin can make the final decision. Rejections store a reason.
6. A pending request can be cancelled by its owner. The decision is sent to the
   employee through notification/email services when enabled; the employee
   follows the result in My Leaves, leave details, or Notifications.
7. Leave type creation and leave encashment exist in backend endpoints, but
   there is no corresponding routed user-facing management page in the current
   frontend route map.

### 3.5 Profile, documents, and user lifecycle

1. Each user views/edits their own profile and manages their own profile
   documents from Profile. Document uploads are constrained by backend
   type/size/signature checks and malware scanning.
2. Admin uses User Management to list/search users, add/edit accounts, view
   user details, and use the user actions exposed by those pages (including
   status, password, manager, and onboarding operations where present).
3. User creation initializes the account and default leave balances. User
   changes and administrative actions are recorded in audit records where
   implemented.
4. Managers have a `users:read` backend grant and the list endpoint scopes
   them to their department, but the current React User Management routes are
   Admin-only.
5. A manager can view expiring department documents through the backend
   `users:read` route, while the Document Expiry page is currently Admin-only.

### 3.6 Devices, shifts, and assets

1. Admin registers or edits attendance devices and manages device settings
   from Device Management. The device pages also query locations, connection
   tests, key regeneration, and logs.
2. Device detail/editor components call `GET /devices/{id}`, but the current
   backend devices router has no matching detail GET route. The browser's
   device list also exposes a delete action and `deviceService` sends
   `DELETE /devices/{id}`, which has no matching backend route. Device detail
   loading and deletion are therefore not verified working flows.
3. Admin defines shifts, then assigns them to users with effective start/end
   dates. Attendance processing reads shift assignments and applies attendance
   rules.
4. Admin creates assets, assigns an asset to an employee, records its return,
   checks summary, and exports CSV.

### 3.7 Reports, settings, and audit

1. Admin uses Reports Dashboard for attendance/leave/department summaries,
   charts, employee report, and report exports. Department Analytics presents
   department comparison and a PDF export action.
2. Admin configures system settings and holidays, then can review data
   residency and failed notification deliveries on the system settings page.
3. Admin checks audit records through Audit Logs and can export the filtered
   result.
4. Backend scheduled-report endpoints and the
   `backend/scripts/run_scheduled_reports.py` worker provide scheduled report
   execution. There is no scheduled-report management page in the current
   route/component map.

## 4. Role-specific operating checklist

### Employee

1. Sign in, review personal attendance, leave balance, announcements, and
   notifications on Dashboard.
2. Use My Attendance to inspect personal records. The API supports
   regularization, but no current page offers the employee submission/status
   workflow.
3. Use My Leaves to apply, check the calendar/status, and cancel a request
   only while it is Pending.
4. Review the manager/admin decision and notifications.
5. Maintain profile details and personal documents; change password or revoke
   an old session if needed.

### Manager

1. Use the shared dashboard, profile, own attendance, own leave, and
   notifications features.
2. Use Leave Approvals to review only department requests. Approve/reject
   according to policy; a two-level workflow leaves approval pending at
   `Awaiting HR` for Admin.
3. The sidebar currently shows Team Attendance and Attendance Reports, but
   both pages redirect Managers to Dashboard due to admin-only route guards.
   Do not rely on those links as working Manager UI.
4. Manager API grants support department-scoped user listing, attendance
   correction/regularization review, reporting, leave decisions, and expiring
   document listing; the frontend does not expose every one of those APIs as a
   Manager page. In particular, no current component invokes the attendance
   correction or regularization-review methods.

### Admin

1. Use Dashboard for personal metrics; use Reports & Analytics for
   organization/department reporting.
2. Maintain user accounts and onboarding, complete final HR-stage leave
   approvals, and monitor attendance/imports.
3. Maintain attendance devices, shifts, assets, system settings, holidays,
   document-expiry review, and audit records.
4. Review operations and delivery issues from available reports/settings
   pages. Scheduled report execution is a backend worker operation rather
   than a routed page.

## 5. Verified UI/API gaps and interpretation

These are implementation facts discovered while comparing routes, components,
services, and backend endpoints. They are documented rather than silently
treated as intended behavior.

1. **Manager route mismatch:** the sidebar advertises Manager access to Team
   Attendance and Attendance Reports, but `src/App.tsx` guards both routes as
   Admin-only.
2. **Manager attendance report scope:** `GET /api/v1/attendance/reports`
   requires `reports:read` but does not apply the department filter present in
   other Manager report/team endpoints. A Manager can call it directly and
   receive broader results than the UI implies.
3. **Device delete mismatch:** the frontend service calls
   `DELETE /api/v1/devices/{id}`, but the backend devices router has no DELETE
   route. Device deletion is not currently supported by the API implementation.
4. **Device detail mismatch:** device detail/edit components call
   `GET /api/v1/devices/{id}`, but the backend router does not define a
   matching detail route.
5. **Department export mismatch:** Department Analytics invokes report export
   with report type `department`, while the backend export handler accepts
   only `attendance` and `payroll`. That export request does not match the
   handler's accepted values.
6. **Duplicate fallback routes:** `src/App.tsx` declares two identical
   wildcard routes, one redirecting to login and one rendering `NotFoundPage`.
   The unmatched-route outcome is ambiguous until the duplicate is resolved.
7. **Backend/API-only operations:** attendance regularization, scheduled
   report management/execution, department CRUD, announcement authoring/
   deletion, and leave-type administration are not represented by dedicated
   routed management pages in the component map. Dashboard announcement
   display is present.
8. **Frontend access is not backend security:** route/menu filtering is a UX
   restriction. API authorization and ownership checks are the actual server
   boundary and vary by endpoint.

## 6. Verification basis

The workflow mapping was checked against these source groups:

- Frontend routes and guards: `src/App.tsx`,
  `src/components/common/ProtectedRoute.tsx`,
  `src/components/common/PublicRoute.tsx`.
- Frontend navigation/layout and pages: `src/components/Layout/`,
  `src/components/Dashboard/`, `src/components/Attendance/`,
  `src/components/Profile/`, `src/components/Settings/`,
  `src/components/auth/`, `src/components/Error/`, and
  `src/components/common/`.
- Frontend data calls/types/session: `src/services/`, `src/context/`,
  `src/types/`, and `src/data/`.
- Backend roles and request handling: `backend/app/core/permissions.py`,
  `backend/app/core/dependencies.py`,
  `backend/app/api/endpoints/`, `backend/app/models/`,
  `backend/app/schemas/`, and `backend/app/services/`.
- Background/operational work: `backend/scripts/` and `scripts/`.

Validation completed for this review: `npm run build`, `npm test -- --reporter=dot`,
`npx eslint src`, and the backend test suite from the backend virtual
environment. The recursive `npm run lint` command could not traverse the
workspace's permission-restricted `backend/.pytest_tmp` directory; linting
`src` directly succeeded.
