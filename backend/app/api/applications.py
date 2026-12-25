from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.core.database import get_db
from app.models.application import Application
from app.models.internship import Internship
from app.models.candidate import Candidate
from app.schemas.application import ApplicationCreate, ApplicationUpdate, ApplicationOut
from app.services.email_generator import generate_application_email
from app.models.audit import AuditLog

router = APIRouter(prefix="/applications", tags=["Applications"])

@router.get("/", response_model=List[ApplicationOut])
def get_applications(
    candidate_id: Optional[int] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Application)
    if candidate_id:
        query = query.filter(Application.candidate_id == candidate_id)
    if status:
        query = query.filter(Application.status == status)
        
    apps = query.order_by(desc(Application.updated_at)).all()
    
    results = []
    for a in apps:
        internship = db.query(Internship).filter(Internship.id == a.internship_id).first()
        a_dict = {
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
        }
        results.append(a_dict)

    return results

@router.post("/", response_model=ApplicationOut)
def create_or_shortlist_application(payload: ApplicationCreate, db: Session = Depends(get_db)):
    # Check for duplicate application for the same candidate and internship
    existing = db.query(Application).filter(
        Application.candidate_id == payload.candidate_id,
        Application.internship_id == payload.internship_id
    ).first()
    
    if existing:
        raise HTTPException(
            status_code=400,
            detail=f"Candidate already has an existing application record (Status: '{existing.status}') for this opportunity."
        )

    internship = db.query(Internship).filter(Internship.id == payload.internship_id).first()
    if not internship:
        raise HTTPException(status_code=404, detail="Internship opportunity not found.")

    candidate = db.query(Candidate).filter(Candidate.id == payload.candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found.")

    # Automatically generate email draft if none provided
    email_subject = payload.email_subject
    email_body = payload.email_body
    if not email_body:
        draft = generate_application_email(candidate, internship)
        email_subject = draft["subject"]
        email_body = draft["body"]

    app = Application(
        candidate_id=payload.candidate_id,
        internship_id=payload.internship_id,
        status=payload.status or "Draft Created",
        applied_via=payload.applied_via,
        recipient_email=payload.recipient_email,
        email_subject=email_subject,
        email_body=email_body,
        resume_attached=payload.resume_attached,
        resume_attachment_name=f"{candidate.name.replace(' ', '_')}_Resume.pdf",
        approved_by_user=False,  # STRICT DEFAULT: not approved
        notes=payload.notes
    )
    db.add(app)
    db.commit()
    db.refresh(app)

    audit = AuditLog(
        candidate_id=candidate.id,
        action="APPLICATION_SHORTLISTED",
        target=f"{internship.company} - {internship.title}",
        details=f"Application created with status '{app.status}'"
    )
    db.add(audit)
    db.commit()

    return {
        "id": app.id,
        "internship_id": app.internship_id,
        "candidate_id": app.candidate_id,
        "status": app.status,
        "applied_via": app.applied_via,
        "recipient_email": app.recipient_email,
        "email_subject": app.email_subject,
        "email_body": app.email_body,
        "resume_attached": app.resume_attached,
        "resume_attachment_name": app.resume_attachment_name,
        "approved_by_user": app.approved_by_user,
        "approved_at": app.approved_at,
        "sent_at": app.sent_at,
        "gmail_message_id": app.gmail_message_id,
        "recruiter_response": app.recruiter_response,
        "interview_date": app.interview_date,
        "interview_mode": app.interview_mode,
        "notes": app.notes,
        "created_at": app.created_at,
        "updated_at": app.updated_at,
        "internship": internship
    }

@router.put("/{application_id}", response_model=ApplicationOut)
def update_application(application_id: int, payload: ApplicationUpdate, db: Session = Depends(get_db)):
    app = db.query(Application).filter(Application.id == application_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found.")

    update_dict = payload.dict(exclude_unset=True)
    
    # If the email subject or body was modified, reset approval to force re-review
    if "email_body" in update_dict or "email_subject" in update_dict or "recipient_email" in update_dict:
        app.approved_by_user = False
        app.approved_at = None
        if app.status == "Approved":
            app.status = "Awaiting Approval"

    for key, value in update_dict.items():
        setattr(app, key, value)

    app.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(app)

    internship = db.query(Internship).filter(Internship.id == app.internship_id).first()

    return {
        "id": app.id,
        "internship_id": app.internship_id,
        "candidate_id": app.candidate_id,
        "status": app.status,
        "applied_via": app.applied_via,
        "recipient_email": app.recipient_email,
        "email_subject": app.email_subject,
        "email_body": app.email_body,
        "resume_attached": app.resume_attached,
        "resume_attachment_name": app.resume_attachment_name,
        "approved_by_user": app.approved_by_user,
        "approved_at": app.approved_at,
        "sent_at": app.sent_at,
        "gmail_message_id": app.gmail_message_id,
        "recruiter_response": app.recruiter_response,
        "interview_date": app.interview_date,
        "interview_mode": app.interview_mode,
        "notes": app.notes,
        "created_at": app.created_at,
        "updated_at": app.updated_at,
        "internship": internship
    }

@router.post("/{application_id}/generate-email")
def regenerate_email(application_id: int, db: Session = Depends(get_db)):
    app = db.query(Application).filter(Application.id == application_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found.")

    candidate = db.query(Candidate).filter(Candidate.id == app.candidate_id).first()
    internship = db.query(Internship).filter(Internship.id == app.internship_id).first()

    draft = generate_application_email(candidate, internship)
    app.email_subject = draft["subject"]
    app.email_body = draft["body"]
    app.status = "Awaiting Approval"
    app.approved_by_user = False
    app.approved_at = None

    db.commit()
    db.refresh(app)

    return {
        "status": "success",
        "email_subject": app.email_subject,
        "email_body": app.email_body,
        "application_status": app.status
    }
