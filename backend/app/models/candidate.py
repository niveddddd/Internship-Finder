from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, JSON
from app.core.database import Base

class Candidate(Base):
    __tablename__ = "candidates"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    email = Column(String(150), nullable=False, unique=True, index=True)
    phone = Column(String(50), nullable=True)
    education = Column(String(200), nullable=True)
    university = Column(String(200), nullable=True)
    graduation_year = Column(Integer, nullable=True)
    status = Column(String(100), nullable=True)  # e.g., "Final-year student", "Fresher"
    cgpa = Column(String(20), nullable=True)
    location = Column(String(200), nullable=True)
    linkedin_url = Column(String(300), nullable=True)
    github_url = Column(String(300), nullable=True)
    portfolio_url = Column(String(300), nullable=True)
    
    # Skills, domains, and preferences stored as JSON lists
    skills = Column(JSON, default=list)
    preferred_domains = Column(JSON, default=list)
    preferred_locations = Column(JSON, default=list)
    
    # Resume metadata
    resume_filename = Column(String(255), nullable=True)
    resume_file_path = Column(String(500), nullable=True)
    raw_resume_text = Column(Text, nullable=True)
    
    is_primary = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    relationship = Column(String(50), default="Self")  # "Self", "Friend", "Girlfriend", etc.
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
