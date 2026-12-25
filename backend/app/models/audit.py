from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from app.core.database import Base

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    candidate_id = Column(Integer, nullable=True)
    action = Column(String(100), nullable=False)  # "EMAIL_APPROVED", "EMAIL_SENT", "EMAIL_REJECTED", "DRAFT_SAVED", "GMAIL_CONNECTED"
    target = Column(String(200), nullable=True)  # e.g., "Internship #4 - Google Cloud Intern"
    details = Column(Text, nullable=True)
    ip_address = Column(String(50), default="127.0.0.1")
    timestamp = Column(DateTime, default=datetime.utcnow)

class DiscoverySchedule(Base):
    __tablename__ = "discovery_schedules"

    id = Column(Integer, primary_key=True, index=True)
    is_active = Column(Integer, default=1)  # 1 for active, 0 for paused
    cron_expression = Column(String(50), default="0 9 * * *")  # 9:00 AM IST
    sources = Column(String(255), default="LinkedIn,Internshala,Official Career Pages,Unstop")
    last_run_at = Column(DateTime, nullable=True)
    next_run_at = Column(DateTime, nullable=True)
    last_run_summary = Column(Text, nullable=True)
    new_internships_found = Column(Integer, default=0)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
