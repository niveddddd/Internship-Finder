from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.core.database import get_db
from app.models.internship import Internship, InternshipMatch
from app.models.candidate import Candidate
from app.schemas.internship import InternshipOut, InternshipMatchOut
from app.services.internship_scraper import sync_internships_to_db

router = APIRouter(prefix="/internships", tags=["Internships"])

@router.get("/", response_model=List[InternshipOut])
def get_internships(
    domain: Optional[str] = None,
    work_mode: Optional[str] = None,
    location: Optional[str] = None,
    stipend_type: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Internship).filter(Internship.is_active == True)
    
    if domain:
        query = query.filter(Internship.domain.ilike(f"%{domain}%"))
    if work_mode:
        query = query.filter(Internship.work_mode.ilike(f"%{work_mode}%"))
    if location:
        query = query.filter(Internship.location.ilike(f"%{location}%"))
    if stipend_type:
        query = query.filter(Internship.stipend_type.ilike(f"%{stipend_type}%"))
    if search:
        query = query.filter(
            (Internship.title.ilike(f"%{search}%")) |
            (Internship.company.ilike(f"%{search}%")) |
            (Internship.description.ilike(f"%{search}%"))
        )

    return query.order_by(desc(Internship.discovered_at)).all()

@router.get("/recommended", response_model=List[InternshipMatchOut])
def get_recommended_internships(
    candidate_id: Optional[int] = None,
    min_score: int = Query(0, ge=0, le=100),
    db: Session = Depends(get_db)
):
    # If no candidate_id given, use primary candidate
    if not candidate_id:
        primary = db.query(Candidate).filter(Candidate.is_primary == True).first()
        if not primary:
            return []
        candidate_id = primary.id

    matches = db.query(InternshipMatch).filter(
        InternshipMatch.candidate_id == candidate_id,
        InternshipMatch.match_score >= min_score
    ).order_by(desc(InternshipMatch.match_score)).all()

    # Eagerly attach internship object
    results = []
    for m in matches:
        internship = db.query(Internship).filter(Internship.id == m.internship_id).first()
        match_dict = {
            "id": m.id,
            "internship_id": m.internship_id,
            "candidate_id": m.candidate_id,
            "match_score": m.match_score,
            "match_reasons": m.match_reasons or [],
            "missing_skills": m.missing_skills or [],
            "eligibility_issues": m.eligibility_issues or [],
            "recommended_improvements": m.recommended_improvements or [],
            "recommendation": m.recommendation,
            "computed_at": m.computed_at,
            "internship": internship
        }
        results.append(match_dict)

    return results

@router.post("/discover")
def trigger_discovery(db: Session = Depends(get_db)):
    results = sync_internships_to_db(db)
    return {
        "status": "success",
        "message": f"Discovery complete. Added {results['added']} new internships, updated {results['updated']}."
    }

@router.get("/{internship_id}", response_model=InternshipOut)
def get_internship(internship_id: int, db: Session = Depends(get_db)):
    internship = db.query(Internship).filter(Internship.id == internship_id).first()
    if not internship:
        raise HTTPException(status_code=404, detail="Internship not found.")
    return internship
