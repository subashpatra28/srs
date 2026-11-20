# SRS — Staff Resource System

SRS is an employee-management application for attendance, leave, users, devices, notifications, reporting, and administration. It has a React/TypeScript/Vite frontend and a FastAPI/SQLAlchemy backend.

Role-specific operating flows and verified access behavior are documented in [docs/USER_WORKFLOWS.md](docs/USER_WORKFLOWS.md).

## Quick start

### Frontend

```powershell
npm install
npm run dev
```

The frontend reads `VITE_API_BASE_URL`, for example `http://localhost:8000/api/v1`.

### Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

Create `backend/.env` with `SECRET_KEY`, `DATABASE_URL`, and `CORS_ORIGINS` before starting the API.

Use `.env.example` and `backend/.env.example` as configuration templates. Never commit populated `.env` files or secrets.

Health check: `GET http://localhost:8000/api/health`; it verifies database connectivity and returns an `X-Request-ID` for tracing.

## Checks

```powershell
npm run build
npm run lint
```

## Docker

Create a root `.env` containing at least `SECRET_KEY`, then start the complete stack:

```powershell
docker compose up --build
```

The frontend is available at `http://localhost:8080`, the API at `http://localhost:8000`, and PostgreSQL is persisted in the `srs-postgres` volume. Change the default database password before using this outside local development.

For a PostgreSQL backup, set `PGHOST`, `PGDATABASE`, and `PGUSER`, then run `./scripts/backup-postgres.ps1 -Destination .\backups -RetentionDays 30`. Validate recovery with `./scripts/restore-drill.ps1 -BackupPath .\backups\srs-...dump -RestoreDatabase srs_restore_drill` against a disposable database. Backups should be encrypted and stored outside the application host in production.

On Windows, schedule the retention-aware backup explicitly with `./scripts/register-backup-task.ps1 -Destination C:\SRSBackups -Time 02:00 -RetentionDays 30`. The scheduled task uses the PostgreSQL environment variables available to its execution account; store credentials through PostgreSQL’s credential mechanisms rather than in the script.

Run due report schedules with `cd backend; .\.venv\Scripts\python.exe scripts\run_scheduled_reports.py`. Schedule that command through cron, Task Scheduler, or a container worker. It sends a provider-backed summary email and advances each schedule’s next-run timestamp.
