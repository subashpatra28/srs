import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.core.dependencies import get_current_user
from app.main import app
from app.models.user import User
from app.models.leave import LeaveBalance, LeaveType
from datetime import date


@pytest.fixture()
def test_database():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    session_factory = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    db = session_factory()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(engine)
        engine.dispose()


@pytest.fixture()
def api_client(test_database):
    user = User(
        employee_id="EMP-001",
        email="employee@example.com",
        password_hash="not-used-in-this-test",
        first_name="Test",
        last_name="Employee",
        role="Admin",
        status="Active",
    )
    test_database.add(user)
    test_database.commit()
    test_database.refresh(user)
    test_database.add(LeaveType(code="annual", label="Annual", default_allocation=10, is_active=True))
    test_database.add(LeaveBalance(user_id=user.id, leave_type="annual", total=2, used=0, year=date.today().year))
    test_database.commit()

    app.dependency_overrides[get_db] = lambda: test_database
    app.dependency_overrides[get_current_user] = lambda: user
    with TestClient(app) as client:
        yield client
    app.dependency_overrides.clear()
