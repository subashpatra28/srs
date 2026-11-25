from datetime import date


def calculate_leave_days(start: date, end: date, duration: str, has_partial_day: bool = False) -> float:
    if end < start:
        raise ValueError("End date must be after start date")
    if duration not in ("full_day", "half_day"):
        raise ValueError("duration must be full_day or half_day")
    days = (end - start).days + 1
    if duration == "half_day":
        return float(days) - 0.5 if has_partial_day else float(days) * 0.5
    return float(days)
