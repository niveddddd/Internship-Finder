import os
import shutil
from pathlib import Path
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.config import settings, RESUMES_DIR
from app.models.candidate import Candidate
from app.schemas.candidate import CandidateCreate, CandidateUpdate, CandidateOut
from app.services.resume_parser import parse_pdf, parse_docx, extract_resume_info
from app.models.audit import AuditLog

router = APIRouter(prefix="/candidates", tags=["Candidates"])

@router.get("/", response_model=List[CandidateOut])
def get_candidates(relationship: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(Candidate).filter(Candidate.is_active == True)
    if relationship:
        query = query.filter(Candidate.relationship == relationship)
    return query.all()

@router.get("/primary", response_model=CandidateOut)
def get_primary_candidate(db: Session = Depends(get_db)):
    candidate = db.query(Candidate).filter(Candidate.is_primary == True).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Primary candidate profile not found.")
    return candidate

@router.get("/{candidate_id}", response_model=CandidateOut)
def get_candidate(candidate_id: int, db: Session = Depends(get_db)):
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found.")
    return candidate

@router.post("/", response_model=CandidateOut)
def create_candidate(payload: CandidateCreate, db: Session = Depends(get_db)):
    existing = db.query(Candidate).filter(Candidate.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Candidate with this email already exists.")
    
    # If set as primary, unmark any previous primary
    if payload.is_primary:
        db.query(Candidate).filter(Candidate.is_primary == True).update({"is_primary": False})
        
    candidate = Candidate(**payload.dict())
    db.add(candidate)
    db.commit()
    db.refresh(candidate)

    audit = AuditLog(
        candidate_id=candidate.id,
        action="CANDIDATE_CREATED",
        target=candidate.name,
        details=f"Candidate profile created for {candidate.name} ({candidate.relationship})"
    )
    db.add(audit)
    db.commit()

    return candidate

@router.put("/{candidate_id}", response_model=CandidateOut)
def update_candidate(candidate_id: int, payload: CandidateUpdate, db: Session = Depends(get_db)):
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found.")

    update_data = payload.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(candidate, key, value)

    db.commit()
    db.refresh(candidate)

    audit = AuditLog(
        candidate_id=candidate.id,
        action="CANDIDATE_UPDATED",
        target=candidate.name,
        details="Candidate profile details updated"
    )
    db.add(audit)
    db.commit()

    return candidate

@router.post("/{candidate_id}/upload-resume")
async def upload_resume(candidate_id: int, file: UploadFile = File(...), db: Session = Depends(get_db)):
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found.")

    ext = Path(file.filename).suffix.lower()
    if ext not in [".pdf", ".docx", ".doc"]:
        raise HTTPException(status_code=400, detail="Only PDF and DOCX files are supported.")

    # Save file securely
    target_filename = f"cand_{candidate.id}_{int(os.path.getmtime(RESUMES_DIR) if os.path.exists(RESUMES_DIR) else 0)}_{file.filename}"
    target_path = RESUMES_DIR / target_filename
    with open(target_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Parse file contents
    raw_text = ""
    if ext == ".pdf":
        raw_text = parse_pdf(str(target_path))
    elif ext in [".docx", ".doc"]:
        raw_text = parse_docx(str(target_path))

    extracted = extract_resume_info(raw_text)

    # Merge newly detected skills without duplicating existing ones
    existing_skills = set(candidate.skills or [])
    new_skills = set(extracted["skills_detected"])
    combined_skills = list(existing_skills.union(new_skills))

    candidate.resume_filename = file.filename
    candidate.resume_file_path = str(target_path)
    candidate.raw_resume_text = raw_text
    candidate.skills = combined_skills

    db.commit()
    db.refresh(candidate)

    audit = AuditLog(
        candidate_id=candidate.id,
        action="RESUME_PARSED",
        target=candidate.name,
        details=f"Uploaded {file.filename}. Detected skills: {', '.join(extracted['skills_detected'])}"
    )
    db.add(audit)
    db.commit()

    return {
        "status": "success",
        "filename": file.filename,
        "detected_skills": extracted["skills_detected"],
        "emails_detected": extracted["emails_detected"],
        "phones_detected": extracted["phones_detected"],
        "total_skills": len(combined_skills)
    }
