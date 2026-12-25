from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.core.database import get_db
from app.models.application import Application
from app.models.internship import Internship
from app.models.candidate import Candidate
from app.models.audit import AuditLog
from app.schemas.application import ApplicationOut, ApplicationApproveRequest
from app.services.gmail_service import send_approved_application_email

router = APIRouter(prefix="/approvals", tags=["Email Approvals"])

@router.get("/pending", response_model=List[ApplicationOut])
def get_pending_approvals(candidate_id: Optional[int] = None, db: Session = Depends(get_db)):
    """Fetch applications requiring candidate review and explicit approval."""
    query = db.query(Application).filter(
        (Application.status == "Awaiting Approval") |
        (Application.status == "Draft Created") |
        ((Application.status == "Approved") & (Application.sent_at == None))
    )
    if candidate_id:
        query = query.filter(Application.candidate_id == candidate_id)

    apps = query.order_by(desc(Application.updated_at)).all()
    results = []
    for a in apps:
        internship = db.query(Internship).filter(Internship.id == a.internship_id).first()
        results.append({
            "id": a.id,
            "internship_id": a.internship_id,
            "candidate_id": a.candidate_id,
            "status": a.status,
            "applied_via": a.applied_via,
            "recipient_email": a.recipient_email,
            "email_subject": a.email_subject,
            "email_body": a.email_body,
            "resume_attached": a.resume_attached,
            "resume_attachment_name": a.resume_attachment_name,
            "approved_by_user": a.approved_by_user,
            "approved_at": a.approved_at,
            "sent_at": a.sent_at,
            "gmail_message_id": a.gmail_message_id,
            "recruiter_response": a.recruiter_response,
            "interview_date": a.interview_date,
            "interview_mode": a.interview_mode,
            "notes": a.notes,
            "created_at": a.created_at,
            "updated_at": a.updated_at,
            "internship": internship
        })
    return results

@router.post("/{application_id}/approve")
def approve_email_draft(application_id: int, payload: ApplicationApproveRequest, db: Session = Depends(get_db)):
    """Explicitly grant user approval for the specific application draft."""
    app = db.query(Application).filter(Application.id == application_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found.")

    if app.candidate_id != payload.candidate_id:
        raise HTTPException(status_code=403, detail="Candidate permission mismatch.")

    if not app.email_subject or not app.email_body:
        raise HTTPException(status_code=400, detail="Cannot approve empty email draft.")

    if not app.recipient_email or "@" not in app.recipient_email:
        raise HTTPException(
            status_code=400,
            detail="Recipient email address is required before approval. Please specify a verified hiring email."
        )

    app.approved_by_user = True
    app.approved_at = datetime.utcnow()
    app.status = "Approved"

    internship = db.query(Internship).filter(Internship.id == app.internship_id).first()
    candidate = db.query(Candidate).filter(Candidate.id == payload.candidate_id).first()

    audit = AuditLog(
        candidate_id=candidate.id,
        action="EMAIL_APPROVED",
        target=f"{internship.company if internship else 'Internship'} - {app.recipient_email}",
        details=f"Explicit approval granted by user for email subject: '{app.email_subject}'"
    )
    db.add(audit)
    db.commit()

    return {
        "status": "success",
        "message": "Email draft has been explicitly approved.",
        "application_id": app.id,
        "approved_at": app.approved_at.isoformat()
    }

@router.post("/{application_id}/reject")
def reject_email_draft(application_id: int, reason: Optional[str] = None, db: Session = Depends(get_db)):
    """Reject or cancel an email draft."""
    app = db.query(Application).filter(Application.id == application_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found.")

    app.approved_by_user = False
    app.approved_at = None
    app.status = "Rejected"

    audit = AuditLog(
        candidate_id=app.candidate_id,
        action="EMAIL_REJECTED",
        target=f"Application #{app.id}",
        details=f"Email draft rejected by user. Reason: {reason or 'Candidate chose not to apply'}"
    )
    db.add(audit)
    db.commit()

    return {"status": "success", "message": "Application draft marked as rejected."}

@router.post("/{application_id}/send")
def send_email(application_id: int, db: Session = Depends(get_db)):
    """
    CRITICAL GATE:
    Dispatches the approved email via Gmail API.
    Refuses if explicit approval was not recorded.
    """
    app = db.query(Application).filter(Application.id == application_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found.")

    if not app.approved_by_user:
        raise HTTPException(
            status_code=400,
            detail="STRICT APPROVAL RULE: You must explicitly approve this email draft before it can be sent."
        )

    try:
        result = send_approved_application_email(db, application_id=app.id, candidate_id=app.candidate_id)
        return {
            "status": "success",
            "message": f"Application email sent successfully to {app.recipient_email}.",
            "gmail_message_id": result.get("message_id"),
            "sent_at": result.get("sent_at")
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
