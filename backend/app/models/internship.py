from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, JSON, ForeignKey
from app.core.database import Base

class Internship(Base):
    __tablename__ = "internships"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False, index=True)
    company = Column(String(255), nullable=False, index=True)
    location = Column(String(200), nullable=False)
    work_mode = Column(String(50), default="Remote")  # "Remote", "Hybrid", "On-site"
    domain = Column(String(100), nullable=False)  # e.g., "Software Development", "Python", "Cloud/AWS"
    eligibility = Column(String(255), nullable=True)  # e.g., "BCA / B.Tech / Final Year"
    required_skills = Column(JSON, default=list)
    duration = Column(String(100), nullable=True)
    stipend = Column(String(100), nullable=True)
    stipend_type = Column(String(50), default="Paid")  # "Paid", "Unpaid", "Performance-based"
    deadline = Column(String(100), nullable=True)
    posting_date = Column(String(100), nullable=True)
    official_apply_url = Column(String(500), nullable=False)
    source_url = Column(String(500), nullable=True)
    source_platform = Column(String(100), nullable=False)  # e.g., "Official Career Page", "LinkedIn", "Internshala"
    description = Column(Text, nullable=True)
    
    # Verification & state
    verification_status = Column(String(50), default="Verified Active")  # "Verified Active", "Unverified", "Suspicious", "Expired"
    is_active = Column(Boolean, default=True)
    last_checked_at = Column(DateTime, default=datetime.utcnow)
    discovered_at = Column(DateTime, default=datetime.utcnow)

class InternshipMatch(Base):
    __tablename__ = "internship_matches"

    id = Column(Integer, primary_key=True, index=True)
    candidate_id = Column(Integer, ForeignKey("candidates.id", ondelete="CASCADE"), nullable=False)
    internship_id = Column(Integer, ForeignKey("internships.id", ondelete="CASCADE"), nullable=False)
    
    match_score = Column(Integer, nullable=False)  # 0 to 100
    match_reasons = Column(JSON, default=list)
    missing_skills = Column(JSON, default=list)
    eligibility_issues = Column(JSON, default=list)
    recommended_improvements = Column(JSON, default=list)
    recommendation = Column(String(50), default="Consider")  # "Strong Match", "Good Match", "Consider", "Skill Gap"
    
    computed_at = Column(DateTime, default=datetime.utcnow)
