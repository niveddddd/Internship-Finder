import sys
from pathlib import Path
import pytest
from fastapi.testclient import TestClient

backend_path = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_path))

from app.main import app
from app.core.database import SessionLocal
from app.models.candidate import Candidate
from app.models.internship import Internship
from app.models.application import Application

client = TestClient(app)

def test_health_endpoint():
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["app"] == "YC AI"

def test_primary_candidate_endpoint():
    response = client.get("/api/candidates/primary")
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Alex Example"
    assert data["email"] == "applicant@example.invalid"
    assert data["is_primary"] is True

def test_get_internships_endpoint():
    response = client.get("/api/internships/")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0

def test_recommended_matches_endpoint():
    response = client.get("/api/internships/recommended")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    # First match should have high match score
    assert data[0]["match_score"] >= 70

def test_approval_lifecycle():
    # 1. Get primary candidate
    cand_resp = client.get("/api/candidates/primary")
    candidate_id = cand_resp.json()["id"]

    # 2. Get an internship
    intern_resp = client.get("/api/internships/")
    internship_id = intern_resp.json()[0]["id"]

    # 3. Create or shortlist application
    db = SessionLocal()
    try:
        # Clean any prior application for this internship so test starts completely fresh
        existing = db.query(Application).filter(
            Application.candidate_id == candidate_id,
            Application.internship_id == internship_id
        ).first()
        if existing:
            db.delete(existing)
            db.commit()
    finally:
        db.close()

    app_resp = client.post("/api/applications/", json={
        "candidate_id": candidate_id,
        "internship_id": internship_id,
        "applied_via": "Email",
        "recipient_email": "careers@example.com"
    })
    assert app_resp.status_code == 200
    app_data = app_resp.json()
    app_id = app_data["id"]

    # 4. Check that sending unapproved application fails with STRICT APPROVAL RULE
    send_resp = client.post(f"/api/approvals/{app_id}/send")
    assert send_resp.status_code == 400
    assert "STRICT APPROVAL RULE" in send_resp.json()["detail"]

    # 5. Explicitly approve application
    approve_resp = client.post(f"/api/approvals/{app_id}/approve", json={
        "candidate_id": candidate_id,
        "confirmed": True
    })
    assert approve_resp.status_code == 200
    assert approve_resp.json()["status"] == "success"

    # 6. Test sync recruiter responses endpoint (safe un-connected check)
    sync_resp = client.post(f"/api/gmail/sync-responses/{candidate_id}")
    assert sync_resp.status_code == 200


def test_analytics_summary_endpoint():
    response = client.get("/api/analytics/summary")
    assert response.status_code == 200
    data = response.json()
    assert "new_internships" in data
    assert "recommended" in data
    assert "awaiting_approval" in data
