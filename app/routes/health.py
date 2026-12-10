import os
import socket
import time

from fastapi import APIRouter, Depends, status
from fastapi.responses import JSONResponse
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import check_db_health, get_db
from app.models import Task

router = APIRouter(tags=["system"])

APP_NAME = os.getenv("APP_NAME", "DevOps Lab Application")
APP_ENV = os.getenv("APP_ENV", "development")
START_TIME = time.monotonic()


def get_uptime_seconds() -> float:
    return round(time.monotonic() - START_TIME, 1)


@router.get("/health")
def health_check() -> dict:
    return {
        "status": "ok",
        "app": APP_NAME,
        "environment": APP_ENV,
        "uptime_seconds": get_uptime_seconds(),
    }


@router.get("/ready")
def readiness_check(db: Session = Depends(get_db)):
    is_healthy, detail = check_db_health(db)
    if not is_healthy:
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={
                "status": "not_ready",
                "database": "disconnected",
                "detail": detail,
            },
        )
    return {
        "status": "ready",
        "database": detail,
    }


@router.get("/api/status")
def application_status(db: Session = Depends(get_db)) -> dict:
    is_healthy, detail = check_db_health(db)
    summary = {"total": 0, "todo": 0, "in_progress": 0, "done": 0}

    if is_healthy:
        rows = db.query(Task.status, func.count(Task.id)).group_by(Task.status).all()
        for task_status, count in rows:
            if task_status in summary:
                summary[task_status] = count
            summary["total"] += count

    return {
        "app": APP_NAME,
        "environment": APP_ENV,
        "hostname": socket.gethostname(),
        "uptime_seconds": get_uptime_seconds(),
        "database": detail if is_healthy else "disconnected",
        "tasks": summary,
    }
