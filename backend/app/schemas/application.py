from typing import Optional
from datetime import datetime
from pydantic import BaseModel, EmailStr
from app.schemas.internship import InternshipOut

class ApplicationBase(BaseModel):
    internship_id: int
    candidate_id: int
    status: str = "Draft Created"
    applied_via: str = "Email"
    recipient_email: Optional[str] = None
    email_subject: Optional[str] = None
    email_body: Optional[str] = None
    resume_attached: bool = True
    resume_attachment_name: Optional[str] = None
    notes: Optional[str] = None

class ApplicationCreate(ApplicationBase):
    pass

class ApplicationUpdate(BaseModel):
    status: Optional[str] = None
    recipient_email: Optional[str] = None
    email_subject: Optional[str] = None
    email_body: Optional[str] = None
    resume_attached: Optional[bool] = None
    notes: Optional[str] = None
    interview_date: Optional[datetime] = None
    interview_mode: Optional[str] = None
    recruiter_response: Optional[str] = None

class ApplicationApproveRequest(BaseModel):
    candidate_id: int
    confirmed: bool = True

class ApplicationOut(ApplicationBase):
    id: int
    approved_by_user: bool
    approved_at: Optional[datetime] = None
    sent_at: Optional[datetime] = None
    gmail_message_id: Optional[str] = None
    recruiter_response: Optional[str] = None
    interview_date: Optional[datetime] = None
    interview_mode: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    internship: Optional[InternshipOut] = None

    class Config:
        from_attributes = True
