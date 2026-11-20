import os
from datetime import date, datetime, time, timedelta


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


def classify_check_in(timestamp: datetime, holidays: set[date] | None = None,
                      shift_start: time | None = None, grace_minutes: int = 0) -> str:
    if timestamp.date() in (holidays if holidays is not None else configured_holidays()):
        return "holiday"
    if timestamp.weekday() >= 5:
        return "weekend"
    cutoff = shift_start or _configured_time("ATTENDANCE_LATE_CUTOFF", time(10, 0))
    cutoff_dt = datetime.combine(timestamp.date(), cutoff) + timedelta(minutes=max(0, grace_minutes))
    return "late" if timestamp > cutoff_dt else "present"


def calculate_working_hours(check_in: datetime, check_out: datetime) -> tuple[str, str]:
    minutes = max(0, int((check_out - check_in).total_seconds() // 60))
    hours, remaining = divmod(minutes, 60)
    half_day_hours = float(os.getenv("ATTENDANCE_HALF_DAY_HOURS", "4"))
    status = "half-day" if minutes < half_day_hours * 60 else "present"
    return f"{hours}h {remaining}m", status


def overtime_minutes(check_in: datetime, check_out: datetime, standard_minutes: int | None = None,
                     minimum_minutes: int | None = None, maximum_minutes: int | None = None,
                     rounding_minutes: int | None = None) -> int:
    standard_hours = float(os.getenv("ATTENDANCE_STANDARD_HOURS", "8"))
    minutes = int((check_out - check_in).total_seconds() // 60)
    scheduled_minutes = standard_minutes if standard_minutes is not None else int(standard_hours * 60)
    extra = max(0, minutes - scheduled_minutes)
    minimum = max(0, minimum_minutes if minimum_minutes is not None else int(os.getenv("ATTENDANCE_OVERTIME_MIN_MINUTES", "0")))
    maximum = max(0, maximum_minutes if maximum_minutes is not None else int(os.getenv("ATTENDANCE_MAX_OVERTIME_MINUTES", "1440")))
    if extra < minimum:
        return 0
    rounding = max(1, rounding_minutes if rounding_minutes is not None else int(os.getenv("ATTENDANCE_OVERTIME_ROUNDING_MINUTES", "1")))
    return min(maximum, (extra // rounding) * rounding)


def early_departure_minutes(check_out: datetime) -> int:
    standard_end = _configured_time("ATTENDANCE_STANDARD_END", time(18, 0))
    scheduled_end = datetime.combine(check_out.date(), standard_end)
    return max(0, int((scheduled_end - check_out).total_seconds() // 60))
