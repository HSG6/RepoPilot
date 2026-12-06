from collections.abc import Generator

import pytest
from app.database import Base, get_db
from app.main import app
from app.models import User
from app.security import SESSION_COOKIE, create_csrf_token, create_session
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool


@pytest.fixture()
def db() -> Generator[Session, None, None]:
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    testing_session = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    session = testing_session()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(engine)
        engine.dispose()


@pytest.fixture()
def client(db: Session) -> Generator[TestClient, None, None]:
    def override_get_db() -> Generator[Session, None, None]:
        yield db

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture()
def user(db: Session) -> User:
    account = User(name="Test Maintainer", email="maintainer@example.com")
    db.add(account)
    db.commit()
    db.refresh(account)
    return account


@pytest.fixture()
def authenticated_client(client: TestClient, user: User) -> TestClient:
    csrf = create_csrf_token()
    client.cookies.set(SESSION_COOKIE, create_session(user.id, csrf_token=csrf))
    client.cookies.set("repopilot_csrf", csrf)
    client.headers.update({"X-CSRF-Token": csrf})
    return client
