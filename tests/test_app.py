import os

os.environ["DATABASE_URL"] = "sqlite:///:memory:"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app

TEST_ENGINE = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=TEST_ENGINE)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture(autouse=True)
def reset_database():
    Base.metadata.create_all(bind=TEST_ENGINE)
    app.dependency_overrides[get_db] = override_get_db
    yield
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=TEST_ENGINE)


@pytest.fixture()
def client():
    with TestClient(app) as test_client:
        yield test_client


def test_dashboard_loads(client: TestClient):
    response = client.get("/")
    assert response.status_code == 200
    assert "DevOps Lab Application" in response.text


def test_health_endpoint(client: TestClient):
    response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert "uptime_seconds" in body


def test_readiness_endpoint_connected(client: TestClient):
    response = client.get("/ready")
    assert response.status_code == 200
    assert response.json() == {"status": "ready", "database": "connected"}


def test_readiness_endpoint_disconnected(client: TestClient, monkeypatch):
    monkeypatch.setattr(
        "app.routes.health.check_db_health",
        lambda _db: (False, "OperationalError"),
    )
    response = client.get("/ready")
    assert response.status_code == 503
    body = response.json()
    assert body["status"] == "not_ready"
    assert body["database"] == "disconnected"


def test_task_crud_lifecycle(client: TestClient):
    create_res = client.post(
        "/api/tasks",
        json={
            "title": "Install Docker Engine",
            "description": "Set up Docker on Ubuntu 24.04 LTS",
            "status": "todo",
        },
    )
    assert create_res.status_code == 201
    created = create_res.json()
    task_id = created["id"]
    assert created["title"] == "Install Docker Engine"
    assert created["status"] == "todo"

    list_res = client.get("/api/tasks")
    assert list_res.status_code == 200
    assert len(list_res.json()) == 1

    get_res = client.get(f"/api/tasks/{task_id}")
    assert get_res.status_code == 200
    assert get_res.json()["id"] == task_id

    update_res = client.put(
        f"/api/tasks/{task_id}",
        json={"status": "done", "title": "Docker Engine Installed"},
    )
    assert update_res.status_code == 200
    updated = update_res.json()
    assert updated["status"] == "done"
    assert updated["title"] == "Docker Engine Installed"

    status_res = client.get("/api/status")
    assert status_res.status_code == 200
    assert status_res.json()["tasks"]["done"] == 1
    assert status_res.json()["tasks"]["total"] == 1

    delete_res = client.delete(f"/api/tasks/{task_id}")
    assert delete_res.status_code == 204

    missing_res = client.get(f"/api/tasks/{task_id}")
    assert missing_res.status_code == 404


def test_create_task_rejects_blank_title(client: TestClient):
    response = client.post("/api/tasks", json={"title": "   ", "status": "todo"})
    assert response.status_code == 422


def test_update_missing_task_returns_404(client: TestClient):
    response = client.put("/api/tasks/9999", json={"status": "done"})
    assert response.status_code == 404
