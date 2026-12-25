from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel

class InternshipBase(BaseModel):
    title: str
    company: str
    location: str
    work_mode: str = "Remote"
    domain: str
    eligibility: Optional[str] = None
    required_skills: List[str] = []
    duration: Optional[str] = None
    stipend: Optional[str] = None
    stipend_type: str = "Paid"
    deadline: Optional[str] = None
    posting_date: Optional[str] = None
    official_apply_url: str
    source_url: Optional[str] = None
    source_platform: str
    description: Optional[str] = None
    verification_status: str = "Verified Active"

class InternshipCreate(InternshipBase):
    pass

class InternshipOut(InternshipBase):
    id: int
    is_active: bool
    last_checked_at: datetime
    discovered_at: datetime

    class Config:
        from_attributes = True

class InternshipMatchOut(BaseModel):
    id: int
    internship_id: int
    candidate_id: int
    match_score: int
    match_reasons: List[str]
    missing_skills: List[str]
    eligibility_issues: List[str]
    recommended_improvements: List[str]
    recommendation: str
    computed_at: datetime
    internship: Optional[InternshipOut] = None

    class Config:
        from_attributes = True
