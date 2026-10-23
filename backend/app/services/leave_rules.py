from datetime import date


def calculate_leave_days(start: date, end: date, duration: str) -> float:
    if end < start:
        raise ValueError("End date must be after start date")
    if duration not in ("full_day", "half_day"):
        raise ValueError("duration must be full_day or half_day")
    days = (end - start).days + 1
    return float(days) * (0.5 if duration == "half_day" else 1)
