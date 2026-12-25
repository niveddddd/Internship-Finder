from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, ForeignKey, JSON
from app.core.database import Base

class Application(Base):
    __tablename__ = "applications"

    id = Column(Integer, primary_key=True, index=True)
    candidate_id = Column(Integer, ForeignKey("candidates.id", ondelete="CASCADE"), nullable=False)
    internship_id = Column(Integer, ForeignKey("internships.id", ondelete="CASCADE"), nullable=False)
    
    # Statuses:
    # "Discovered", "Shortlisted", "Draft Created", "Awaiting Approval", "Approved", 
    # "Applied", "Email Delivered", "Response Received", "Interview Scheduled", 
    # "Selected", "Rejected", "Withdrawn", "Expired"
    status = Column(String(50), default="Shortlisted", index=True)
    applied_via = Column(String(50), default="Email")  # "Email", "Portal"
    
    # Email generation & explicit approval fields
    recipient_email = Column(String(200), nullable=True)
    email_subject = Column(String(300), nullable=True)
    email_body = Column(Text, nullable=True)
    resume_attached = Column(Boolean, default=True)
    resume_attachment_name = Column(String(255), nullable=True)
    
    # STRICT APPROVAL GATE:
    # Under no circumstances can an email be dispatched if approved_by_user is False!
    approved_by_user = Column(Boolean, default=False)
    approved_at = Column(DateTime, nullable=True)
    sent_at = Column(DateTime, nullable=True)
    
    # Gmail Message References
    gmail_message_id = Column(String(100), nullable=True)
    gmail_thread_id = Column(String(100), nullable=True)
    
    # Response Tracking & Interviews
    recruiter_response = Column(Text, nullable=True)
    interview_date = Column(DateTime, nullable=True)
    interview_mode = Column(String(100), nullable=True)  # "Google Meet", "In-person", "Phone"
    follow_up_date = Column(DateTime, nullable=True)
    notes = Column(Text, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
