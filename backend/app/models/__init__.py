# app/models/__init__.py
from app.models.user import User
from app.models.department import Department
from app.models.attendance import Attendance
from app.models.leave import LeaveApplication, LeaveBalance, LeaveType
from app.models.device import Device, DeviceLog
from app.models.notification import Notification
from app.models.notification_preference import NotificationPreference
from app.models.notification_delivery import NotificationDelivery
from app.models.settings import SystemSettings
from app.models.audit import AuditLog
from app.models.user_document import UserDocument
from app.models.scheduled_report import ScheduledReport
from app.models.email_delivery import EmailDelivery
from app.models.auth_session import AuthSession
from app.models.holiday import Holiday
from app.models.announcement import Announcement
from app.models.erasure_request import ErasureRequest
from app.models.consent import UserConsent
from app.models.onboarding import OnboardingTask
from app.models.attendance_regularization import AttendanceRegularization
from app.models.shift import Shift
from app.models.shift_assignment import ShiftAssignment
from app.models.asset import Asset
from app.models.onboarding_template import OnboardingTemplate
from app.models.onboarding_template_version import OnboardingTemplateVersion
