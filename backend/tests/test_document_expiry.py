from datetime import date, timedelta

from app.models.notification import Notification
from app.models.user_document import UserDocument
from app.services.document_expiry_service import notify_expiring_documents


def test_document_expiry_notifications_are_idempotent(test_database):
    expiry = date.today() + timedelta(days=10)
    test_database.add(UserDocument(user_id=1, original_name="passport.pdf", stored_name="passport-test.pdf",
                                   content_type="application/pdf", size_bytes=10, expires_at=expiry))
    test_database.commit()
    assert notify_expiring_documents(test_database, days_ahead=30, today=date.today()) == 1
    assert notify_expiring_documents(test_database, days_ahead=30, today=date.today()) == 0
    assert test_database.query(Notification).count() == 1
