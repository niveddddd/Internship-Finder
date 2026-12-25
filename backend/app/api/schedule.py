from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.audit import DiscoverySchedule
from app.schemas.gmail import ScheduleOut, ScheduleUpdate
from app.services.scheduler_service import run_discovery_cycle

router = APIRouter(prefix="/schedule", tags=["Discovery Scheduler"])

@router.get("/", response_model=ScheduleOut)
def get_schedule(db: Session = Depends(get_db)):
    schedule = db.query(DiscoverySchedule).first()
    if not schedule:
        schedule = DiscoverySchedule()
        db.add(schedule)
        db.commit()
        db.refresh(schedule)
    return schedule

@router.put("/", response_model=ScheduleOut)
def update_schedule(payload: ScheduleUpdate, db: Session = Depends(get_db)):
    schedule = db.query(DiscoverySchedule).first()
    if not schedule:
        schedule = DiscoverySchedule()
        db.add(schedule)

    if payload.is_active is not None:
        schedule.is_active = 1 if payload.is_active else 0
    if payload.cron_expression is not None:
        schedule.cron_expression = payload.cron_expression
    if payload.sources is not None:
        schedule.sources = payload.sources

    db.commit()
    db.refresh(schedule)
    return schedule

@router.post("/run-now")
def trigger_immediate_run(db: Session = Depends(get_db)):
    result = run_discovery_cycle(db, triggered_by="Manual User Trigger")
    return result
