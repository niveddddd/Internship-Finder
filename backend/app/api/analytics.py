from typing import Optional
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, desc

from app.core.database import get_db
from app.models.internship import Internship, InternshipMatch
from app.models.application import Application
from app.models.candidate import Candidate
from app.models.audit import AuditLog

router = APIRouter(prefix="/analytics", tags=["Analytics"])

@router.get("/summary")
def get_analytics_summary(candidate_id: Optional[int] = None, db: Session = Depends(get_db)):
    if not candidate_id:
        primary = db.query(Candidate).filter(Candidate.is_primary == True).first()
        candidate_id = primary.id if primary else None

    # Total active discovered internships
    total_internships = db.query(func.count(Internship.id)).filter(Internship.is_active == True).scalar() or 0
    
    # Recommended internships for candidate (score >= 60)
    recommended_count = 0
    if candidate_id:
        recommended_count = db.query(func.count(InternshipMatch.id)).filter(
            InternshipMatch.candidate_id == candidate_id,
            InternshipMatch.match_score >= 60
        ).scalar() or 0

    # Shortlisted
    shortlisted_count = 0
    awaiting_approval_count = 0
    applied_count = 0
    response_count = 0
    interview_count = 0

    app_query = db.query(Application)
    if candidate_id:
        app_query = app_query.filter(Application.candidate_id == candidate_id)

    shortlisted_count = app_query.filter(Application.status.in_(["Shortlisted", "Draft Created"])).count()
    awaiting_approval_count = app_query.filter(Application.status == "Awaiting Approval").count()
    applied_count = app_query.filter(Application.status.in_(["Applied", "Email Delivered"])).count()
    response_count = app_query.filter(Application.status == "Response Received").count()
    interview_count = app_query.filter(Application.status == "Interview Scheduled").count()

    return {
        "new_internships": total_internships,
        "recommended": recommended_count,
        "shortlisted": shortlisted_count,
        "awaiting_approval": awaiting_approval_count,
        "applied": applied_count,
        "responses_received": response_count,
        "interviews_scheduled": interview_count
    }

@router.get("/status-breakdown")
def get_status_breakdown(candidate_id: Optional[int] = None, db: Session = Depends(get_db)):
    query = db.query(Application.status, func.count(Application.id))
    if candidate_id:
        query = query.filter(Application.candidate_id == candidate_id)
    results = query.group_by(Application.status).all()
    return [{"status": r[0], "count": r[1]} for r in results]

@router.get("/domain-breakdown")
def get_domain_breakdown(db: Session = Depends(get_db)):
    results = db.query(Internship.domain, func.count(Internship.id)).group_by(Internship.domain).all()
    return [{"domain": r[0], "count": r[1]} for r in results]

@router.get("/activity")
def get_recent_activity(candidate_id: Optional[int] = None, limit: int = 15, db: Session = Depends(get_db)):
    query = db.query(AuditLog)
    if candidate_id:
        query = query.filter((AuditLog.candidate_id == candidate_id) | (AuditLog.candidate_id == None))
    logs = query.order_by(desc(AuditLog.timestamp)).limit(limit).all()
    return [
        {
            "id": l.id,
            "action": l.action,
            "target": l.target,
            "details": l.details,
            "timestamp": l.timestamp.strftime("%Y-%m-%d %H:%M:%S")
        }
        for l in logs
    ]
