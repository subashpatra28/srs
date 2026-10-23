import os
from datetime import date, datetime, time


def _configured_time(name: str, fallback: time) -> time:
    raw = os.getenv(name)
    if not raw:
        return fallback
    try:
        return time.fromisoformat(raw)
    except ValueError:
        return fallback


def configured_holidays() -> set[date]:
    holidays: set[date] = set()
    for raw in os.getenv("ATTENDANCE_HOLIDAYS", "").split(","):
        if raw.strip():
            try:
                holidays.add(date.fromisoformat(raw.strip()))
            except ValueError:
                continue
    return holidays


def classify_check_in(timestamp: datetime) -> str:
    if timestamp.date() in configured_holidays():
        return "holiday"
    if timestamp.weekday() >= 5:
        return "weekend"
    cutoff = _configured_time("ATTENDANCE_LATE_CUTOFF", time(10, 0))
    return "late" if timestamp.time() > cutoff else "present"


def calculate_working_hours(check_in: datetime, check_out: datetime) -> tuple[str, str]:
    minutes = max(0, int((check_out - check_in).total_seconds() // 60))
    hours, remaining = divmod(minutes, 60)
    half_day_hours = float(os.getenv("ATTENDANCE_HALF_DAY_HOURS", "4"))
    status = "half-day" if minutes < half_day_hours * 60 else "present"
    return f"{hours}h {remaining}m", status


def overtime_minutes(check_in: datetime, check_out: datetime) -> int:
    standard_hours = float(os.getenv("ATTENDANCE_STANDARD_HOURS", "8"))
    minutes = int((check_out - check_in).total_seconds() // 60)
    return max(0, minutes - int(standard_hours * 60))


def early_departure_minutes(check_out: datetime) -> int:
    standard_end = _configured_time("ATTENDANCE_STANDARD_END", time(18, 0))
    scheduled_end = datetime.combine(check_out.date(), standard_end)
    return max(0, int((scheduled_end - check_out).total_seconds() // 60))
