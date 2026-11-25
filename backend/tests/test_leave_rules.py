from datetime import date

import pytest

from app.services.leave_rules import calculate_leave_days


def test_full_day_leave_counts_calendar_days():
    assert calculate_leave_days(date(2026, 10, 23), date(2026, 10, 25), "full_day") == 3.0


def test_half_day_leave_consumes_half_balance():
    assert calculate_leave_days(date(2026, 10, 23), date(2026, 10, 24), "half_day") == 1.0


def test_invalid_leave_range_is_rejected():
    with pytest.raises(ValueError, match="End date"):
        calculate_leave_days(date(2026, 10, 25), date(2026, 10, 23), "full_day")


def test_invalid_duration_is_rejected():
    with pytest.raises(ValueError, match="duration"):
        calculate_leave_days(date(2026, 10, 23), date(2026, 10, 23), "hourly")


def test_multi_day_leave_with_one_half_day():
    assert calculate_leave_days(date(2026, 10, 26), date(2026, 10, 30), "half_day", True) == 4.5


def test_single_day_half_day_without_partial_date_keeps_legacy_behavior():
    assert calculate_leave_days(date(2026, 10, 26), date(2026, 10, 26), "half_day") == 0.5
