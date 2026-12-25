from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel, EmailStr

class CandidateBase(BaseModel):
    name: str
    email: EmailStr
    phone: Optional[str] = None
    education: Optional[str] = None
    university: Optional[str] = None
    graduation_year: Optional[int] = None
    status: Optional[str] = None
    cgpa: Optional[str] = None
    location: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    skills: List[str] = []
    preferred_domains: List[str] = []
    preferred_locations: List[str] = []
    relationship: str = "Self"

class CandidateCreate(CandidateBase):
    is_primary: bool = False

class CandidateUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    education: Optional[str] = None
    university: Optional[str] = None
    graduation_year: Optional[int] = None
    status: Optional[str] = None
    cgpa: Optional[str] = None
    location: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    skills: Optional[List[str]] = None
    preferred_domains: Optional[List[str]] = None
    preferred_locations: Optional[List[str]] = None
    relationship: Optional[str] = None
    is_active: Optional[bool] = None

class CandidateOut(CandidateBase):
    id: int
    resume_filename: Optional[str] = None
    resume_file_path: Optional[str] = None
    is_primary: bool
    is_active: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
