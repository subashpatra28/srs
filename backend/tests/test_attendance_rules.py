from datetime import datetime, time

from app.services.attendance_rules import (
    calculate_working_hours,
    classify_check_in,
    early_departure_minutes,
    overtime_minutes,
)
from app.services.geofence import distance_meters


def test_classifies_weekend_before_late_cutoff(monkeypatch):
    monkeypatch.delenv("ATTENDANCE_HOLIDAYS", raising=False)

    assert classify_check_in(datetime(2026, 10, 24, 9, 0)) == "weekend"


def test_classifies_configured_holiday(monkeypatch):
    monkeypatch.setenv("ATTENDANCE_HOLIDAYS", "2026-10-23")

    assert classify_check_in(datetime(2026, 10, 23, 9, 0)) == "holiday"


def test_calculates_half_day_and_overtime(monkeypatch):
    monkeypatch.setenv("ATTENDANCE_HALF_DAY_HOURS", "4")
    monkeypatch.setenv("ATTENDANCE_STANDARD_HOURS", "8")
    start = datetime(2026, 10, 23, 9, 0)
    half_day_end = datetime(2026, 10, 23, 12, 30)
    full_day_end = datetime(2026, 10, 23, 18, 30)

    assert calculate_working_hours(start, half_day_end) == ("3h 30m", "half-day")
    assert overtime_minutes(start, full_day_end) == 90


def test_calculates_early_departure(monkeypatch):
    monkeypatch.setenv("ATTENDANCE_STANDARD_END", "18:00")

    assert early_departure_minutes(datetime(2026, 10, 23, 17, 15)) == 45


def test_classifies_against_assigned_shift_and_grace_period():
    assert classify_check_in(datetime(2026, 10, 23, 9, 14), shift_start=time(9, 0), grace_minutes=15) == "present"
    assert classify_check_in(datetime(2026, 10, 23, 9, 16), shift_start=time(9, 0), grace_minutes=15) == "late"


def test_overtime_uses_assigned_shift_duration_when_provided(monkeypatch):
    monkeypatch.setenv("ATTENDANCE_STANDARD_HOURS", "8")
    start = datetime(2026, 10, 23, 9, 0)
    end = datetime(2026, 10, 23, 17, 30)
    assert overtime_minutes(start, end, standard_minutes=7 * 60 + 30) == 60


def test_overtime_policy_applies_minimum_and_cap():
    start = datetime(2026, 10, 23, 9, 0)
    assert overtime_minutes(start, datetime(2026, 10, 23, 17, 20), standard_minutes=8 * 60, minimum_minutes=30) == 0
    assert overtime_minutes(start, datetime(2026, 10, 23, 20, 0), standard_minutes=8 * 60, minimum_minutes=30, maximum_minutes=90) == 90


def test_overtime_policy_rounds_down_to_configured_increment():
    start = datetime(2026, 10, 23, 9, 0)
    assert overtime_minutes(start, datetime(2026, 10, 23, 17, 37), standard_minutes=8 * 60,
                            rounding_minutes=15) == 30


def test_geofence_distance_is_reasonable():
    assert 100 < distance_meters(12.9716, 77.5946, 12.9725, 77.5946) < 110
