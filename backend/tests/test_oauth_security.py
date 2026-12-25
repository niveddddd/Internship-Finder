import sys
import secrets
from datetime import datetime, timedelta
from pathlib import Path
import pytest
from fastapi.testclient import TestClient

backend_path = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_path))

from app.main import app
from app.core.database import SessionLocal, Base, engine
from app.core.config import settings
from app.models.candidate import Candidate
from app.models.gmail import OAuthState, GmailAccount

client = TestClient(app)

@pytest.fixture(scope="module")
def db_session():
    Base.metadata.create_all(bind=engine)
    session = SessionLocal()
    yield session
    session.close()

def test_secure_credential_configuration():
    """Verify credentials configuration accepts JSON body and does not use URL query params."""
    response = client.post("/api/gmail/configure-credentials", json={
        "client_id": "test_google_client_id_12345.apps.googleusercontent.com",
        "client_secret": "test_google_secret_secure_999",
        "redirect_uri": "http://localhost:5173/gmail-callback"
    })
    assert response.status_code == 200
    assert response.json()["status"] == "success"
    assert settings.GOOGLE_CLIENT_ID == "test_google_client_id_12345.apps.googleusercontent.com"
    assert settings.GOOGLE_CLIENT_SECRET == "test_google_secret_secure_999"

def test_oauth_auth_url_generation_with_pkce(db_session):
    """Verify cryptographically secure state and PKCE verifier generation."""
    primary = db_session.query(Candidate).filter(Candidate.is_primary == True).first()
    assert primary is not None

    response = client.get(f"/api/gmail/auth-url?candidate_id={primary.id}&redirect_uri=http://localhost:5173/gmail-callback")
    assert response.status_code == 200
    data = response.json()

    assert "authorization_url" in data
    assert "state" in data
    state = data["state"]
    assert len(state) >= 32  # Cryptographic state

    # Verify state in database
    oauth_record = db_session.query(OAuthState).filter(OAuthState.state == state).first()
    assert oauth_record is not None
    assert oauth_record.candidate_id == primary.id
    assert len(oauth_record.code_verifier) >= 43  # RFC 7636 PKCE spec: 43 to 128 chars
    assert oauth_record.is_used is False
    assert oauth_record.expires_at > datetime.utcnow()

    # Verify auth URL contains state and PKCE parameters
    auth_url = data["authorization_url"]
    assert f"state={state}" in auth_url
    assert "code_challenge=" in auth_url
    assert "code_challenge_method=S256" in auth_url

def test_token_exchange_rejects_invalid_state():
    """Reject unknown / fabricated OAuth state."""
    response = client.post("/api/gmail/exchange-token", json={
        "code": "sample_auth_code_12345",
        "state": "fabricated_unknown_state_xyz",
        "redirect_uri": "http://localhost:5173/gmail-callback"
    })
    assert response.status_code == 400
    assert "Invalid OAuth state" in response.json()["detail"]

def test_token_exchange_rejects_expired_state(db_session):
    """Reject expired OAuth states."""
    primary = db_session.query(Candidate).filter(Candidate.is_primary == True).first()
    expired_state = secrets.token_urlsafe(32)

    record = OAuthState(
        state=expired_state,
        candidate_id=primary.id,
        code_verifier=secrets.token_urlsafe(64),
        redirect_uri="http://localhost:5173/gmail-callback",
        created_at=datetime.utcnow() - timedelta(minutes=30),
        expires_at=datetime.utcnow() - timedelta(minutes=15),
        is_used=False
    )
    db_session.add(record)
    db_session.commit()

    response = client.post("/api/gmail/exchange-token", json={
        "code": "sample_auth_code_12345",
        "state": expired_state,
        "redirect_uri": "http://localhost:5173/gmail-callback"
    })
    assert response.status_code == 400
    assert "OAuth state expired" in response.json()["detail"]

def test_token_exchange_rejects_reused_state(db_session):
    """Ensure state is single-use and cannot be replayed."""
    primary = db_session.query(Candidate).filter(Candidate.is_primary == True).first()
    reused_state = secrets.token_urlsafe(32)

    record = OAuthState(
        state=reused_state,
        candidate_id=primary.id,
        code_verifier=secrets.token_urlsafe(64),
        redirect_uri="http://localhost:5173/gmail-callback",
        created_at=datetime.utcnow(),
        expires_at=datetime.utcnow() + timedelta(minutes=15),
        is_used=True  # Already used!
    )
    db_session.add(record)
    db_session.commit()

    response = client.post("/api/gmail/exchange-token", json={
        "code": "sample_auth_code_12345",
        "state": reused_state,
        "redirect_uri": "http://localhost:5173/gmail-callback"
    })
    assert response.status_code == 400
    assert "already been used" in response.json()["detail"]

def test_token_exchange_rejects_redirect_uri_mismatch(db_session):
    """Reject request if redirect URI does not match state record."""
    primary = db_session.query(Candidate).filter(Candidate.is_primary == True).first()
    state = secrets.token_urlsafe(32)

    record = OAuthState(
        state=state,
        candidate_id=primary.id,
        code_verifier=secrets.token_urlsafe(64),
        redirect_uri="http://localhost:5173/gmail-callback",
        created_at=datetime.utcnow(),
        expires_at=datetime.utcnow() + timedelta(minutes=15),
        is_used=False
    )
    db_session.add(record)
    db_session.commit()

    response = client.post("/api/gmail/exchange-token", json={
        "code": "sample_auth_code_12345",
        "state": state,
        "redirect_uri": "http://localhost:5173/wrong-callback"
    })
    assert response.status_code == 400
    assert "Redirect URI mismatch" in response.json()["detail"]

def test_validation_error_format_is_clear():
    """Verify validation errors are clear and well-structured, not [object Object]."""
    # Sending missing code and state
    response = client.post("/api/gmail/exchange-token", json={})
    assert response.status_code == 422
    data = response.json()
    assert "detail" in data
    assert isinstance(data["detail"], list)
    field_names = [err["loc"][-1] for err in data["detail"]]
    assert "code" in field_names
    assert "state" in field_names
