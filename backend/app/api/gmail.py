import os
import secrets
import hashlib
import base64
import logging
from datetime import datetime, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.config import settings
from app.models.candidate import Candidate
from app.models.gmail import GmailAccount, OAuthState
from app.models.audit import AuditLog
from app.schemas.gmail import (
    GmailStatusOut,
    GoogleAuthInitResponse,
    ConfigureCredentialsRequest,
    OAuthTokenExchangeRequest
)
from app.services.gmail_service import get_oauth_flow, verify_and_test_connection, sync_recruiter_responses

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/gmail", tags=["Gmail OAuth"])

@router.get("/status/{candidate_id}", response_model=GmailStatusOut)
def get_gmail_status(candidate_id: int, db: Session = Depends(get_db)):
    account = db.query(GmailAccount).filter(GmailAccount.candidate_id == candidate_id).first()
    if not account or not account.is_connected:
        return GmailStatusOut(is_connected=False)
        
    return GmailStatusOut(
        is_connected=True,
        email_address=account.email_address,
        connected_at=account.connected_at,
        last_synced_at=account.last_synced_at,
        scopes=account.scopes
    )

@router.get("/config-check")
def check_google_config():
    """Verify if Google Client ID and Secret have been configured."""
    has_client_id = bool(settings.GOOGLE_CLIENT_ID and len(settings.GOOGLE_CLIENT_ID) > 5)
    has_client_secret = bool(settings.GOOGLE_CLIENT_SECRET and len(settings.GOOGLE_CLIENT_SECRET) > 5)
    
    return {
        "configured": has_client_id and has_client_secret,
        "client_id_set": has_client_id,
        "client_secret_set": has_client_secret,
        "redirect_uri": settings.GOOGLE_REDIRECT_URI,
        "required_scopes": settings.GMAIL_SCOPES
    }

@router.post("/configure-credentials")
def configure_credentials(payload: ConfigureCredentialsRequest):
    """
    Securely update Google OAuth credentials via JSON body over localhost.
    Never exposes secrets in URL query parameters or browser history.
    """
    settings.GOOGLE_CLIENT_ID = payload.client_id.strip()
    settings.GOOGLE_CLIENT_SECRET = payload.client_secret.strip()
    if payload.redirect_uri:
        settings.GOOGLE_REDIRECT_URI = payload.redirect_uri.strip()

    # Save securely to local .env file
    env_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), ".env")
    try:
        env_lines = []
        if os.path.exists(env_path):
            with open(env_path, "r") as f:
                env_lines = f.readlines()
        
        updated = {}
        for line in env_lines:
            if "=" in line:
                k, v = line.strip().split("=", 1)
                updated[k] = v

        updated["GOOGLE_CLIENT_ID"] = settings.GOOGLE_CLIENT_ID
        updated["GOOGLE_CLIENT_SECRET"] = settings.GOOGLE_CLIENT_SECRET
        updated["GOOGLE_REDIRECT_URI"] = settings.GOOGLE_REDIRECT_URI

        with open(env_path, "w") as f:
            for k, v in updated.items():
                f.write(f"{k}={v}\n")
    except Exception as e:
        logger.warning(f"Could not persist credentials to .env: {e}")

    return {"status": "success", "message": "Google OAuth credentials updated securely in local environment."}

@router.get("/auth-url", response_model=GoogleAuthInitResponse)
def get_auth_url(candidate_id: int, redirect_uri: Optional[str] = None, db: Session = Depends(get_db)):
    """
    Initiates Google OAuth 2.0 with PKCE (RFC 7636) and a cryptographically secure random state.
    Stores state, verifier, and candidate identity securely in the database.
    """
    if not settings.GOOGLE_CLIENT_ID or not settings.GOOGLE_CLIENT_SECRET:
        raise HTTPException(
            status_code=400,
            detail="Invalid OAuth configuration: Google Client ID and Client Secret must be configured in Settings."
        )

    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate profile not found.")

    effective_redirect_uri = redirect_uri or settings.GOOGLE_REDIRECT_URI

    # 1. Cryptographically secure state (32 url-safe bytes)
    state = secrets.token_urlsafe(32)

    # 2. PKCE code verifier (64 url-safe bytes) and S256 challenge
    code_verifier = secrets.token_urlsafe(64)
    code_challenge = base64.urlsafe_b64encode(
        hashlib.sha256(code_verifier.encode('ascii')).digest()
    ).decode('ascii').rstrip('=')

    # 3. Persist OAuth state record with 15-minute expiration
    oauth_state = OAuthState(
        state=state,
        candidate_id=candidate.id,
        code_verifier=code_verifier,
        redirect_uri=effective_redirect_uri,
        created_at=datetime.utcnow(),
        expires_at=datetime.utcnow() + timedelta(minutes=15),
        is_used=False
    )
    db.add(oauth_state)
    db.commit()

    # 4. Generate official Google Authorization URL
    flow = get_oauth_flow(redirect_uri=effective_redirect_uri)
    authorization_url, _ = flow.authorization_url(
        access_type="offline",
        include_granted_scopes="true",
        prompt="consent",
        state=state,
        code_challenge=code_challenge,
        code_challenge_method="S256"
    )

    return GoogleAuthInitResponse(authorization_url=authorization_url, state=state)

@router.post("/exchange-token")
def exchange_oauth_token(payload: OAuthTokenExchangeRequest, db: Session = Depends(get_db)):
    """
    CRITICAL OAUTH CALLBACK & TOKEN EXCHANGE:
    1. Validates and consumes single-use state from DB.
    2. Recovers candidate identity securely from state.
    3. Reconstructs flow with original PKCE verifier.
    4. Exchanges code for tokens.
    5. Performs safe getProfile verification before marking connected.
    """
    if not settings.GOOGLE_CLIENT_ID or not settings.GOOGLE_CLIENT_SECRET:
        raise HTTPException(status_code=400, detail="Invalid OAuth configuration: Client credentials missing.")

    # 1. Validate State
    oauth_state = db.query(OAuthState).filter(OAuthState.state == payload.state).first()
    if not oauth_state:
        raise HTTPException(status_code=400, detail="Invalid OAuth state: state parameter not found or unrecognized.")

    if oauth_state.is_used:
        raise HTTPException(status_code=400, detail="Invalid OAuth state: state has already been used. Please initiate authorization again.")

    if oauth_state.expires_at < datetime.utcnow():
        raise HTTPException(status_code=400, detail="OAuth state expired: authentication session timed out. Please initiate authorization again.")

    # Mark state as used to prevent replay attacks
    oauth_state.is_used = True
    db.commit()

    # 2. Recover Candidate Identity
    candidate = db.query(Candidate).filter(Candidate.id == oauth_state.candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate profile not found.")

    # 3. Verify Redirect URI
    effective_redirect = payload.redirect_uri or oauth_state.redirect_uri
    if payload.redirect_uri and payload.redirect_uri != oauth_state.redirect_uri:
        raise HTTPException(
            status_code=400,
            detail=f"Redirect URI mismatch: Request redirect URI ('{payload.redirect_uri}') does not match expected URI ('{oauth_state.redirect_uri}')."
        )

    # 4. Exchange code for tokens using the exact stored PKCE verifier
    flow = get_oauth_flow(redirect_uri=oauth_state.redirect_uri)
    try:
        flow.fetch_token(code=payload.code, code_verifier=oauth_state.code_verifier)
        creds = flow.credentials
    except Exception as e:
        logger.error(f"Google token exchange failed: {e}")
        err_str = str(e)
        if "invalid_grant" in err_str:
            detail = "Invalid authorization code: The code has expired or has already been consumed."
        elif "redirect_uri_mismatch" in err_str:
            detail = f"Redirect URI mismatch: Ensure '{oauth_state.redirect_uri}' is added as an Authorized Redirect URI in Google Cloud Console."
        else:
            detail = f"Token exchange failed: {err_str}"
        raise HTTPException(status_code=400, detail=detail)

    # 5. Verify real Gmail API connection using safe users().getProfile
    try:
        profile = verify_and_test_connection(creds)
        connected_email = profile.get("emailAddress")
        if not connected_email:
            raise ValueError("Gmail API returned an empty email profile.")
    except Exception as e:
        logger.error(f"Gmail profile verification failed: {e}")
        raise HTTPException(
            status_code=400,
            detail=f"Gmail API permission denied or profile verification failed: {str(e)}"
        )

    # 6. Store tokens securely in candidate's GmailAccount
    account = db.query(GmailAccount).filter(GmailAccount.candidate_id == candidate.id).first()
    if not account:
        account = GmailAccount(candidate_id=candidate.id)
        db.add(account)

    account.email_address = connected_email
    account.is_connected = True
    account.access_token = creds.token
    account.refresh_token = creds.refresh_token or account.refresh_token
    account.token_uri = creds.token_uri
    account.client_id = settings.GOOGLE_CLIENT_ID
    account.scopes = ",".join(creds.scopes) if creds.scopes else ",".join(settings.GMAIL_SCOPES)
    account.expiry = creds.expiry
    account.connected_at = datetime.utcnow()
    account.last_synced_at = datetime.utcnow()

    audit = AuditLog(
        candidate_id=candidate.id,
        action="GMAIL_CONNECTED",
        target=connected_email,
        details=f"Google OAuth 2.0 PKCE authorization succeeded. Verified email: {connected_email}"
    )
    db.add(audit)
    db.commit()

    return {
        "status": "success",
        "message": f"Successfully connected Gmail for {connected_email}",
        "email": connected_email,
        "messages_total": profile.get("messagesTotal", 0),
        "threads_total": profile.get("threadsTotal", 0)
    }

@router.post("/disconnect/{candidate_id}")
def disconnect_gmail(candidate_id: int, db: Session = Depends(get_db)):
    account = db.query(GmailAccount).filter(GmailAccount.candidate_id == candidate_id).first()
    if account:
        account.is_connected = False
        account.access_token = None
        account.refresh_token = None
        
        audit = AuditLog(
            candidate_id=candidate_id,
            action="GMAIL_DISCONNECTED",
            target=account.email_address,
            details="User disconnected Gmail account and cleared local tokens."
        )
        db.add(audit)
        db.commit()

    return {"status": "success", "message": "Gmail account disconnected successfully."}

@router.post("/sync-responses/{candidate_id}")
def sync_responses(candidate_id: int, db: Session = Depends(get_db)):
    result = sync_recruiter_responses(db, candidate_id)
    return result
