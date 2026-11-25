# app/seed.py
from datetime import date
from app.core.database import SessionLocal
from app.models.user import User
from app.models.device import Device
from app.models.leave import LeaveBalance, LeaveType
from app.models.settings import SystemSettings
from app.core.security import hash_password

db = SessionLocal()

admin = User(employee_id="EMP001", email="admin@srs.com", password_hash=hash_password("Admin@123"),
    first_name="System", last_name="Administrator", role="Admin", department="IT", status="Active", join_date=date.today())
manager = User(employee_id="EMP002", email="manager@srs.com", password_hash=hash_password("Manager@123"),
    first_name="Jane", last_name="Manager", role="Manager", department="Sales", status="Active", join_date=date.today())
employee = User(employee_id="EMP003", email="employee@srs.com", password_hash=hash_password("Employee@123"),
    first_name="John", last_name="Employee", role="Employee", department="Sales", status="Active", join_date=date.today())

db.add_all([admin, manager, employee])
db.commit()

db.add_all([
    LeaveType(code="sick", label="Sick Leave", color="#f59e0b", default_allocation=10),
    LeaveType(code="casual", label="Casual Leave", color="#3b82f6", default_allocation=10),
    LeaveType(code="annual", label="Annual Leave", color="#10b981", default_allocation=15),
    LeaveType(code="unpaid", label="Unpaid Leave", color="#6b7280", default_allocation=0),
])
db.commit()

for u in [admin, manager, employee]:
    db.add_all([
        LeaveBalance(user_id=u.id, leave_type="sick", total=10, used=0, year=date.today().year),
        LeaveBalance(user_id=u.id, leave_type="casual", total=10, used=0, year=date.today().year),
        LeaveBalance(user_id=u.id, leave_type="annual", total=15, used=0, year=date.today().year),
        LeaveBalance(user_id=u.id, leave_type="unpaid", total=0, used=0, year=date.today().year),
    ])

db.add(Device(device_id="DEV001", device_name="Main Entrance Scanner", type="Biometric",
    location="Building A", status="Active", api_key="dev_api_key_12345"))

db.add(SystemSettings())

db.commit()
db.close()
print("✅ Seed data inserted successfully")
