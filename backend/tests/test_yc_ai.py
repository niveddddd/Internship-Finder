import sys
import os
import pytest
from pathlib import Path

# Add backend directory to sys.path
backend_path = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_path))

from app.core.database import SessionLocal, Base, engine
from app.models.candidate import Candidate
from app.models.internship import Internship, InternshipMatch
from app.models.application import Application
from app.services.matcher import calculate_match
from app.services.email_generator import generate_application_email
from app.services.gmail_service import send_approved_application_email

@pytest.fixture(scope="module")
def db():
    Base.metadata.create_all(bind=engine)
    session = SessionLocal()
    yield session
    session.close()

def test_primary_candidate_profile(db):
    primary = db.query(Candidate).filter(Candidate.is_primary == True).first()
    assert primary is not None
    assert primary.name == "Alex Example"
    assert primary.email == "applicant@example.invalid"
    assert primary.university == "Example University"
    assert "Python" in primary.skills
    assert "Software Development" in primary.preferred_domains

def test_matching_engine():
    cand = Candidate(
        name="Test Candidate",
        email="test@example.com",
        education="BCA",
        skills=["Python", "FastAPI", "SQL", "Git"],
        preferred_domains=["Python Development"],
        preferred_locations=["Bangalore"],
        status="Final-year student"
    )

    internship = Internship(
        title="Python Developer Intern",
        company="TechCorp",
        location="Bangalore",
        work_mode="Hybrid",
        domain="Python Development",
        eligibility="BCA / Final Year",
        required_skills=["Python", "FastAPI", "SQL"],
        stipend_type="Paid"
    )

    result = calculate_match(cand, internship)
    assert result["match_score"] >= 80
    assert result["recommendation"] == "Strong Match"
    assert len(result["match_reasons"]) > 0

def test_email_generator_no_fabrication():
    cand = Candidate(
        name="Alex Example",
        email="applicant@example.invalid",
        education="Bachelor of Computer Applications (BCA)",
        university="Example University",
        graduation_year=2027,
        skills=["Python", "FastAPI", "React"],
        status="Final-year student"
    )

    internship = Internship(
        title="Backend Engineering Intern",
        company="Razorpay",
        location="Bangalore",
        domain="Python Development",
        required_skills=["Python", "FastAPI"]
    )

    draft = generate_application_email(cand, internship)
    assert "Razorpay" in draft["subject"] or "Backend Engineering Intern" in draft["subject"]
    assert "Alex Example" in draft["body"]
    assert "Example University" in draft["body"]
    assert "Python" in draft["body"]

def test_strict_approval_gate_blocks_unapproved_email(db):
    """
    CRITICAL SECURITY & WORKFLOW TEST:
    Verifies that any attempt to send an unapproved email draft
    raises PermissionError and is completely blocked.
    """
    primary = db.query(Candidate).filter(Candidate.is_primary == True).first()
    internship = db.query(Internship).first()

    # Create unapproved test application
    test_app = Application(
        candidate_id=primary.id,
        internship_id=internship.id,
        status="Draft Created",
        recipient_email="hiring@example.invalid",
        email_subject="Test Application",
        email_body="Hello",
        approved_by_user=False  # NOT approved
    )
    db.add(test_app)
    db.commit()
    db.refresh(test_app)

    with pytest.raises(PermissionError) as exc_info:
        send_approved_application_email(db, application_id=test_app.id, candidate_id=primary.id)

    assert "ABSOLUTE APPROVAL VIOLATION" in str(exc_info.value)

    # Clean up test application
    db.delete(test_app)
    db.commit()
