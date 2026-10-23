# SRS project documentation

## 1. Product overview

SRS (Staff Resource System) provides role-aware staff operations:

- authentication, password recovery, profiles, and password changes;
- personal and team attendance, imports, device integration, and attendance reports;
- leave balances, applications, approvals, rejection, cancellation, and history;
- administrator management of users, departments, attendance devices, system settings, and audit logs;
- notifications, dashboard summaries, exports, and department analytics.

The application has three principal roles: `admin`, `manager`, and `employee`. The frontend enforces route access with `ProtectedRoute`; the backend applies authenticated-user dependencies and role checks in endpoint modules.

## 2. Repository layout

```text
src/                         React application
  components/                Pages and reusable UI components
  services/                  Axios API clients by feature
  types/                     Frontend data contracts
  context/                   Authentication state/provider
  styles/                    Global and feature styling
backend/app/
  api/endpoints/             FastAPI routers
  core/                      Settings, database, security, dependencies
  models/                    SQLAlchemy persistence models
  schemas/                   Pydantic request/response schemas
  services/                  Backend business services
backend/alembic/             Database migrations
public/                      Static assets
```

## 3. Local development

### Prerequisites

- Node.js and npm
- Python 3.13 or a compatible supported Python version
- PostgreSQL (the models use PostgreSQL JSONB and the dependency list includes `psycopg2-binary`)

### Backend configuration

`backend/app/core/config.py` loads `.env` and requires:

| Variable | Required | Purpose |
|---|---:|---|
| `SECRET_KEY` | Yes | JWT signing secret; at least 32 characters, injected from a secret manager in production |
| `DATABASE_URL` | Yes | SQLAlchemy database URL |
| `APP_NAME` | No | API title; default `SRS System API` |
| `ALGORITHM` | No | JWT algorithm; default `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | No | Token lifetime; default `60` |
| `CORS_ORIGINS` | No | Comma-separated browser origins |

Example `backend/.env`:

```dotenv
APP_NAME=SRS System API
SECRET_KEY=replace-with-a-long-random-secret
DATABASE_URL=postgresql+psycopg2://srs_user:password@localhost:5432/srs
CORS_ORIGINS=http://localhost:5173
ATTENDANCE_LATE_CUTOFF=10:00
ATTENDANCE_HALF_DAY_HOURS=4
ATTENDANCE_STANDARD_HOURS=8
ATTENDANCE_STANDARD_END=18:00
ATTENDANCE_HOLIDAYS=2026-01-26,2026-08-15
```

### Frontend configuration

Create `.env.local` in the repository root:

```dotenv
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

## 4. Runtime architecture

The browser calls feature-specific service modules with Axios. Each service reads `VITE_API_BASE_URL` and sends the JWT as `Authorization: Bearer <token>`. FastAPI mounts routers under `/api/v1`; the health endpoint is `/api/health` and checks database connectivity. `/api/metrics` exposes Prometheus-compatible request, status, and latency counters for scraping. SQLAlchemy sessions are created by `get_db()` and closed after each request. Alembic owns schema changes. API requests receive an `X-Request-ID` and are emitted as JSON logs with method, path, status, and duration.

Authentication uses bcrypt password hashes and JWT access tokens. The frontend stores the authenticated user/token through `AuthProvider` and protects private pages with `ProtectedRoute`.

JWTs include a per-user token version. Logout and password reset increment that version, invalidating previously issued access tokens at the API boundary. Login also returns a seven-day refresh token. `POST /api/v1/auth/refresh` rotates the refresh token and increments the user token version, so a previously used refresh token cannot be reused.

Sensitive authentication events (`auth.logout` and `auth.password_reset`) are recorded in the audit log with the actor, request metadata, and resulting token version; secrets and reset tokens are never stored in the audit details.

Password-reset delivery uses an email-provider abstraction. Development uses a logging provider and does not log reset tokens unless `LOG_RESET_TOKEN=true`; production should replace it with an SMTP or transactional-email provider.

Set `EMAIL_PROVIDER=smtp`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM`, and `FRONTEND_URL` to enable the built-in SMTP provider. Keep credentials in a secret manager rather than committed environment files.

Workflow emails for leave decisions, leave approvals, and attendance corrections are disabled by default. Set `EMAIL_NOTIFICATIONS_ENABLED=true` to enable them; the recipient’s in-app notification preference is respected. Delivery attempts are recorded in `email_deliveries` with provider and sent/failed status. The logging provider is safe for development and never logs workflow message bodies.

The API adds baseline security headers to every response and throttles repeated failed logins per client IP/email pair. Set `REDIS_URL` in multi-instance deployments to store limiter counters in Redis; when unset, the synchronized in-process limiter is used for local development. Install the `redis` Python package in production images when enabling this provider.

Attendance device events classify weekends and configured holidays automatically. Working hours are calculated from check-in/check-out timestamps, and records below the configured half-day threshold are marked `half-day`.

Attendance imports return structured diagnostics for unknown status codes, invalid time values, and records exceeding `ATTENDANCE_STANDARD_HOURS`. Import results should be shown to administrators rather than discarded.

`ATTENDANCE_STANDARD_END` controls early-departure annotations for check-outs before the scheduled end time.

## 5. Frontend routes

| Route | Access | Purpose |
|---|---|---|
| `/login`, `/forgot-password`, `/reset-password/:token` | Public | Authentication and recovery |
| `/dashboard` | All signed-in users | Personal/role-aware dashboard |
| `/attendance`, `/profile`, `/profile/edit`, `/settings/change-password`, `/leaves`, `/notifications` | All signed-in users | Self-service operations |
| `/attendance/team`, `/attendance/reports`, `/attendance/import` | Admin | Team attendance, reports, import |
| `/leaves/approvals` | Admin, manager | Review leave requests |
| `/users*`, `/devices*`, `/reports*`, `/settings/system`, `/settings/audit-logs` | Admin | Administration and analytics |

## 6. API reference

All routes below require a bearer token unless stated otherwise. Request and response shapes are defined in `backend/app/schemas/`.

| Area | Endpoints |
|---|---|
| Health | `GET /api/health` |
| Auth | `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh`, `GET /api/v1/auth/me`, `POST /api/v1/auth/validate-token`, `POST /api/v1/auth/logout`, `POST /api/v1/auth/forgot-password`, `POST /api/v1/auth/reset-password` |
| Dashboard | `GET /api/v1/dashboard` |
| Users | `GET/POST /api/v1/users`, `POST /api/v1/users/import`, `GET/PUT/DELETE /api/v1/users/{id}`, `PUT /api/v1/users/{id}/manager`, `PUT /api/v1/users/{id}/toggle-status`, `POST /api/v1/users/{id}/reset-password`, `GET /api/v1/users/{id}/summary`, `POST /api/v1/users/{id}/initialize-leave-balance` |
| Departments | `GET/POST /api/v1/departments`, `PUT /api/v1/departments/{id}`, `DELETE /api/v1/departments/{id}` |
| Attendance | `GET /api/v1/attendance/me`, `GET /api/v1/attendance/team`, `GET /api/v1/attendance/reports`, `PUT /api/v1/attendance/{id}/correct`, `POST /api/v1/attendance/import`, `POST /api/v1/attendance/integration/events` |
| Leaves | `GET /api/v1/leaves/types`, `POST /api/v1/leaves/types` (admin), `GET /api/v1/leaves/balance`, `GET /api/v1/leaves/me`, `POST /api/v1/leaves`, `GET /api/v1/leaves/pending`, `GET /api/v1/leaves/history`, `GET /api/v1/leaves/{id}`, `POST /api/v1/leaves/{id}/approve`, `POST /api/v1/leaves/{id}/reject`, `POST /api/v1/leaves/{id}/cancel` |
| Devices | `GET/POST /api/v1/devices`, `PUT /api/v1/devices/{id}`, `PUT /api/v1/devices/{id}/toggle`, `POST /api/v1/devices/{id}/test`, `POST /api/v1/devices/{id}/regenerate-key`, `GET /api/v1/devices/{id}/logs`, `GET /api/v1/devices/locations`, `GET /api/v1/devices/summary` |
| Notifications | `GET /api/v1/notifications`, `GET /api/v1/notifications/summary`, `GET/PUT /api/v1/notifications/preferences`, `PUT /api/v1/notifications/{id}/read`, `PUT /api/v1/notifications/read-all`, `DELETE /api/v1/notifications/{id}` |
| Reports | `GET /api/v1/reports/attendance-summary`, `GET /api/v1/reports/departments`, `GET /api/v1/reports/leave-report`, `GET /api/v1/reports/attendance-chart`, `GET /api/v1/reports/leave-chart`, `GET /api/v1/reports/employee-report`, `GET /api/v1/reports/export?reportType=attendance|payroll&format=csv|xlsx|pdf` |
| Scheduled reports | `GET/POST /api/v1/scheduled-reports`, `PUT/DELETE /api/v1/scheduled-reports/{id}` (admin settings permission) |
| Settings | `GET/PUT /api/v1/settings/system`, `GET /api/v1/settings/audit-logs`, `GET /api/v1/settings/audit-logs/actions`, `GET /api/v1/settings/audit-logs/users`, `GET /api/v1/settings/audit-logs/export`, `GET /api/v1/settings/timezones` |
| Permissions | `GET /api/v1/permissions/me` |
| Profile documents | `GET/POST /api/v1/users/{id}/documents`, `GET /api/v1/users/{id}/documents/{documentId}/download`, `DELETE /api/v1/users/{id}/documents/{documentId}` |

Interactive OpenAPI documentation is available at `/docs`; the alternative schema UI is `/redoc` while the backend is running.

## 7. Data model

- `users`: employee identity, role, department, status, and login metadata.
- `attendance`: one record per user/date, check-in/out, working hours, status, remarks, and source device.
- `leave_balances`: yearly allocation and usage by user and leave type.
- `leave_applications`: requested date range, reason, approval state, approver, and rejection details.
- `leave_types`: active leave catalogue and default allocation.
- `devices`: registered attendance devices and synchronization credentials/status.
- `device_logs`: raw device events associated with an employee.
- `notifications`, `audit_logs`, and `settings`: user messaging, administrative traceability, and system configuration.
- `user_documents`: private profile-document metadata; binary content is stored outside the database with owner/admin access control.

Important constraints include unique employee IDs/emails, one attendance row per user/date, and one leave balance per user/type/year.

Leave applications support `full_day` and `half_day` durations. Leave balances and application quantities use two-decimal numeric values so a half day consumes `0.5` balance.

Notification preferences are honored when leave application, leave decision, and attendance correction notifications are created. Users without a preference row default to receiving notifications.

## 8. Operational flows

### Login

1. The user submits credentials to `/auth/login`.
2. The API verifies the bcrypt hash and returns a JWT.
3. The frontend loads `/auth/me` and stores the user context.
4. Protected routes render according to the user role.

### Attendance import

An administrator uploads attendance data from the import page. The frontend sends multipart form data to `/attendance/import`; the backend import service parses the file and persists valid records. Device-originated integrations use `/attendance/integration/events`.

### Leave approval

An employee creates a pending leave application. An admin or manager reviews it through `/leaves/pending`, then approves or rejects it. Cancellation is available through `/leaves/{id}/cancel` according to the backend rules.

## 9. Maintenance and troubleshooting

- `401`: verify the JWT, token expiry, and `VITE_API_BASE_URL`.
- Browser CORS errors: add the exact frontend origin to `CORS_ORIGINS` and restart the API.
- Database errors: check `DATABASE_URL`, PostgreSQL availability, and run `alembic upgrade head`.
- Missing frontend data: inspect the browser Network tab and compare the request path with the matching service in `src/services/`.
- API contract changes: update the backend schema, endpoint, frontend type, and service together.

Before merging changes, run `npm run lint`, `npm run build`, and `alembic upgrade head` against a development database.

For a containerized local stack, create a root `.env` with `SECRET_KEY` and run `docker compose up --build`. The compose file starts PostgreSQL, applies Alembic migrations from the backend image, waits for both database and API health checks, and serves the frontend through Nginx on port 8080. All services use `restart: unless-stopped` for basic recovery.

## 10. Current implementation notes

- The repository has automated backend unit tests, disposable SQLite endpoint tests, and frontend smoke/authentication tests. PostgreSQL-backed integration tests should still run in CI or a staging environment before production rollout.
- Do not commit `.env`, database credentials, JWT secrets, or generated Python cache files.
- Review role checks on both frontend and backend; frontend route protection is not a substitute for server-side authorization.
