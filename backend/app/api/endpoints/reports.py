from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import date, timedelta
from sqlalchemy import func
from app.core.database import get_db
from app.core.permissions import require_permission
from app.models.user import User
from app.models.attendance import Attendance
from app.models.leave import LeaveApplication
from app.schemas.reports_schema import *

router = APIRouter(prefix="/api/v1/reports", tags=["Reports"])


def report_range(time_range: str) -> tuple[date, date]:
    end = date.today()
    spans = {"today": 0, "week": 6, "month": 29, "quarter": 89, "year": 364}
    if time_range not in spans:
        raise HTTPException(400, "timeRange must be today, week, month, quarter, or year")
    return end - timedelta(days=spans[time_range]), end

@router.get("/attendance-summary", response_model=AttendanceSummaryOut)
def attendance_summary(manager: User = Depends(require_permission("reports:read")), db: Session = Depends(get_db)):
    today = date.today()
    total_employees = db.query(User).filter(User.status == "Active").count()
    today_records = db.query(Attendance).filter(Attendance.date == today).all()

    present = sum(1 for a in today_records if a.status == "present")
    absent = sum(1 for a in today_records if a.status == "absent")
    late = sum(1 for a in today_records if a.status == "late")
    leave = sum(1 for a in today_records if a.status == "on-leave")

    rate = round((present/total_employees)*100, 1) if total_employees else 0

    return AttendanceSummaryOut(totalEmployees=total_employees, presentToday=present,
        absentToday=absent, lateToday=late, attendanceRate=rate, onLeave=leave)

@router.get("/departments", response_model=list[DepartmentStatsOut])
def department_stats(manager: User = Depends(require_permission("reports:read")), db: Session = Depends(get_db)):
    departments = [d[0] for d in db.query(User.department).distinct().all() if d[0]]
    results = []
    today = date.today()
    for dept in departments:
        users = db.query(User).filter(User.department == dept, User.status == "Active").all()
        user_ids = [u.id for u in users]
        present_today = db.query(Attendance).filter(Attendance.user_id.in_(user_ids), Attendance.date == today, Attendance.status == "present").count()
        leaves = db.query(LeaveApplication).filter(LeaveApplication.user_id.in_(user_ids)).count()

        rate = round((present_today/len(users))*100,1) if users else 0
        results.append(DepartmentStatsOut(
            department=dept, totalEmployees=len(users), presentToday=present_today,
            attendanceRate=rate, totalLeaves=leaves, leaveUtilization=0, averageWorkHours=8.0
        ))
    return results

@router.get("/leave-report", response_model=LeaveReportOut)
def leave_report(manager: User = Depends(require_permission("reports:read")), db: Session = Depends(get_db)):
    all_leaves = db.query(LeaveApplication).all()
    by_type = {"sick":0,"casual":0,"annual":0,"unpaid":0}
    for l in all_leaves:
        by_type[l.leave_type] += l.days

    return LeaveReportOut(
        totalRequests=len(all_leaves),
        pendingRequests=sum(1 for l in all_leaves if l.status=="Pending"),
        approvedRequests=sum(1 for l in all_leaves if l.status=="Approved"),
        rejectedRequests=sum(1 for l in all_leaves if l.status=="Rejected"),
        totalLeaveDays=sum(l.days for l in all_leaves),
        byType=by_type
    )


@router.get("/attendance-chart", response_model=list[ChartDataOut])
def attendance_chart(timeRange: str = "month", manager: User = Depends(require_permission("reports:read")), db: Session = Depends(get_db)):
    start, end = report_range(timeRange)
    records = db.query(Attendance.date, Attendance.status, func.count(Attendance.id)).filter(
        Attendance.date >= start, Attendance.date <= end
    ).group_by(Attendance.date, Attendance.status).all()
    by_date: dict[date, int] = {}
    for record_date, status, count in records:
        if status in ("present", "late"):
            by_date[record_date] = by_date.get(record_date, 0) + count
    return [ChartDataOut(label=day.isoformat(), value=by_date.get(day, 0), color="#22c55e")
            for day in sorted(by_date)]


@router.get("/leave-chart", response_model=list[ChartDataOut])
def leave_chart(timeRange: str = "month", manager: User = Depends(require_permission("reports:read")), db: Session = Depends(get_db)):
    start, end = report_range(timeRange)
    rows = db.query(LeaveApplication.leave_type, func.sum(LeaveApplication.days)).filter(
        LeaveApplication.start_date <= end, LeaveApplication.end_date >= start
    ).group_by(LeaveApplication.leave_type).all()
    return [ChartDataOut(label=leave_type, value=float(days or 0), color="#6366f1") for leave_type, days in rows]


@router.get("/employee-report", response_model=list[EmployeeReportOut])
def employee_report(department: str | None = None, manager: User = Depends(require_permission("reports:read")), db: Session = Depends(get_db)):
    users_query = db.query(User).filter(User.status == "Active")
    if department:
        users_query = users_query.filter(User.department == department)
    results = []
    for employee in users_query.order_by(User.last_name, User.first_name).all():
        records = db.query(Attendance).filter(Attendance.user_id == employee.id).all()
        present = sum(1 for item in records if item.status in ("present", "late"))
        late = sum(1 for item in records if item.status == "late")
        absent = sum(1 for item in records if item.status == "absent")
        leaves = db.query(func.coalesce(func.sum(LeaveApplication.days), 0)).filter(
            LeaveApplication.user_id == employee.id, LeaveApplication.status == "Approved"
        ).scalar()
        total = len(records)
        results.append(EmployeeReportOut(
            employeeId=employee.employee_id, employeeName=f"{employee.first_name} {employee.last_name}",
            department=employee.department, totalWorkingDays=total, presentDays=present,
            absentDays=absent, lateDays=late, leaveDays=float(leaves or 0),
            attendanceRate=round((present / total) * 100, 1) if total else 0,
        ))
    return results

@router.get("/export")
def export_report(format: str = "csv", reportType: str = "attendance", manager: User = Depends(require_permission("reports:read")), db: Session = Depends(get_db)):
    import io
    import pandas as pd
    from fastapi.responses import StreamingResponse

    if format not in ("csv", "xlsx", "pdf"):
        raise HTTPException(400, "format must be csv, xlsx, or pdf")
    if reportType not in ("attendance", "payroll"):
        raise HTTPException(400, "reportType must be attendance or payroll")

    records = db.query(Attendance).all()
    if reportType == "payroll":
        columns = ["employeeId", "employeeName", "date", "status", "workingHours"]
        employees = {employee.id: employee for employee in db.query(User).all()}
        rows = [{
            "employeeId": employees[r.user_id].employee_id if r.user_id in employees else "",
            "employeeName": f"{employees[r.user_id].first_name} {employees[r.user_id].last_name}" if r.user_id in employees else "",
            "date": r.date, "status": r.status, "workingHours": r.working_hours or "",
        } for r in records]
    else:
        columns = ["date", "status", "checkIn", "checkOut"]
        rows = [{"date": r.date, "status": r.status, "checkIn": r.check_in, "checkOut": r.check_out} for r in records]
    df = pd.DataFrame(rows, columns=columns)

    if format == "csv":
        buf = io.StringIO()
        df.to_csv(buf, index=False)
        content = buf.getvalue().encode("utf-8")
        media_type = "text/csv"
        filename = "attendance-report.csv"
    elif format == "xlsx":
        buf = io.BytesIO()
        with pd.ExcelWriter(buf, engine="openpyxl") as writer:
            df.to_excel(writer, index=False, sheet_name="Attendance")
        content = buf.getvalue()
        media_type = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        filename = "attendance-report.xlsx"
    else:
        from reportlab.lib import colors
        from reportlab.lib.pagesizes import letter
        from reportlab.lib.styles import getSampleStyleSheet
        from reportlab.lib.units import inch
        from reportlab.platypus import SimpleDocTemplate, Spacer, Table, TableStyle, Paragraph

        buf = io.BytesIO()
        document = SimpleDocTemplate(buf, pagesize=letter, rightMargin=0.5 * inch, leftMargin=0.5 * inch)
        rows = [list(df.columns)]
        rows.extend([[str(value or "") for value in row] for row in df.itertuples(index=False, name=None)])
        table = Table(rows, repeatRows=1)
        table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1f4e79")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
        ]))
        document.build([Paragraph("Attendance Report", getSampleStyleSheet()["Title"]), Spacer(1, 12), table])
        content = buf.getvalue()
        media_type = "application/pdf"
        filename = f"{reportType}-report.pdf"

    return StreamingResponse(iter([content]), media_type=media_type,
        headers={"Content-Disposition": f"attachment; filename={filename}"})
