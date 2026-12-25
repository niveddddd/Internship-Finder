import os
import base64
import logging
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.mime.application import MIMEApplication
from datetime import datetime
from typing import Optional, Dict, Any

from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request
from google_auth_oauthlib.flow import Flow
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError

from sqlalchemy.orm import Session
from app.core.config import settings
from app.models.candidate import Candidate
from app.models.gmail import GmailAccount
from app.models.application import Application
from app.models.audit import AuditLog

logger = logging.getLogger(__name__)

def get_oauth_flow(redirect_uri: Optional[str] = None) -> Flow:
    """Create Google OAuth 2.0 flow from client configuration."""
    if not settings.GOOGLE_CLIENT_ID or not settings.GOOGLE_CLIENT_SECRET:
        raise ValueError("Invalid OAuth configuration: Google Client ID and Client Secret must be configured.")

    client_config = {
        "web": {
            "client_id": settings.GOOGLE_CLIENT_ID,
            "client_secret": settings.GOOGLE_CLIENT_SECRET,
            "auth_uri": "https://accounts.google.com/o/oauth2/auth",
            "token_uri": "https://oauth2.googleapis.com/token",
            "redirect_uris": [redirect_uri or settings.GOOGLE_REDIRECT_URI]
        }
    }

    flow = Flow.from_client_config(
        client_config=client_config,
        scopes=settings.GMAIL_SCOPES,
        redirect_uri=redirect_uri or settings.GOOGLE_REDIRECT_URI
    )
    return flow

def get_gmail_service_for_candidate(db: Session, candidate_id: int):
    """Retrieve and refresh authorized Google Gmail API service for candidate."""
    account = db.query(GmailAccount).filter(
        GmailAccount.candidate_id == candidate_id,
        GmailAccount.is_connected == True
    ).first()

    if not account or not account.refresh_token:
        return None, "Gmail is not connected for this candidate."

    creds = Credentials(
        token=account.access_token,
        refresh_token=account.refresh_token,
        token_uri=account.token_uri,
        client_id=account.client_id or settings.GOOGLE_CLIENT_ID,
        client_secret=settings.GOOGLE_CLIENT_SECRET,  # Loaded strictly from secure settings
        scopes=account.scopes.split(",") if account.scopes else settings.GMAIL_SCOPES
    )

    # Refresh token if expired
    if creds.expired and creds.refresh_token:
        try:
            creds.refresh(Request())
            account.access_token = creds.token
            account.updated_at = datetime.utcnow()
            db.commit()
        except Exception as e:
            account.is_connected = False
            db.commit()
            return None, f"Token refresh failed: {str(e)}"

    service = build("gmail", "v1", credentials=creds)
    return service, None

def verify_and_test_connection(creds: Credentials) -> Dict[str, Any]:
    """Test actual Gmail API connection using safe users().getProfile call."""
    service = build("gmail", "v1", credentials=creds)
    profile = service.users().getProfile(userId="me").execute()
    return {
        "emailAddress": profile.get("emailAddress"),
        "messagesTotal": profile.get("messagesTotal", 0),
        "threadsTotal": profile.get("threadsTotal", 0)
    }

def send_approved_application_email(db: Session, application_id: int, candidate_id: int) -> Dict[str, Any]:
    """
    CRITICAL SECURITY & APPROVAL GATE:
    Dispatches an application email ONLY IF the exact application was explicitly approved by the user.
    """
    app = db.query(Application).filter(Application.id == application_id).first()
    if not app:
        raise ValueError(f"Application with ID {application_id} not found.")

    if app.candidate_id != candidate_id:
        raise PermissionError("Cross-candidate application action forbidden.")

    # 1. STRICT APPROVAL CHECK
    if not app.approved_by_user:
        raise PermissionError(
            f"ABSOLUTE APPROVAL VIOLATION: Application #{application_id} has not been explicitly approved for sending! "
            "Emails can NEVER be sent without explicit user approval."
        )

    if not app.recipient_email or "@" not in app.recipient_email:
        raise ValueError("Cannot send email: Valid recipient email address is required.")

    # 2. Get authorized Gmail Service
    service, err = get_gmail_service_for_candidate(db, candidate_id)
    if not service:
        raise ConnectionError(f"Gmail authorization required: {err}")

    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()

    # 3. Construct MIME message
    msg = MIMEMultipart()
    msg["To"] = app.recipient_email
    msg["From"] = candidate.email
    msg["Subject"] = app.email_subject or f"Internship Application – {candidate.name}"

    msg.attach(MIMEText(app.email_body or "", "plain"))

    # 4. Attach Resume if configured and exists
    if app.resume_attached and candidate.resume_file_path and os.path.exists(candidate.resume_file_path):
        with open(candidate.resume_file_path, "rb") as f:
            part = MIMEApplication(f.read(), Name=app.resume_attachment_name or "Resume.pdf")
            part["Content-Disposition"] = f'attachment; filename="{app.resume_attachment_name or "Resume.pdf"}"'
            msg.attach(part)

    raw_message = base64.urlsafe_b64encode(msg.as_bytes()).decode("utf-8")

    # 5. Send via Gmail API
    try:
        sent_response = service.users().messages().send(
            userId="me",
            body={"raw": raw_message}
        ).execute()

        msg_id = sent_response.get("id")
        thread_id = sent_response.get("threadId")

        # 6. Update Application state
        app.status = "Applied"
        app.sent_at = datetime.utcnow()
        app.gmail_message_id = msg_id
        app.gmail_thread_id = thread_id

        # 7. Audit Log
        audit = AuditLog(
            candidate_id=candidate_id,
            action="EMAIL_SENT",
            target=f"Application #{app.id} to {app.recipient_email}",
            details=f"Subject: '{app.email_subject}'. Gmail Msg ID: {msg_id}"
        )
        db.add(audit)
        db.commit()

        return {
            "success": True,
            "message_id": msg_id,
            "thread_id": thread_id,
            "recipient": app.recipient_email,
            "sent_at": app.sent_at.isoformat()
        }

    except HttpError as error:
        logger.error(f"Gmail API HTTP error: {error}")
        raise RuntimeError(f"Gmail API error while sending: {error}")

def sync_recruiter_responses(db: Session, candidate_id: int) -> Dict[str, Any]:
    """
    Scans Gmail for incoming recruiter replies matching sent application threads.
    Updates application status to 'Response Received' and records response snippets.
    """
    service, err = get_gmail_service_for_candidate(db, candidate_id)
    if not service:
        return {"status": "unconnected", "message": err or "Gmail not connected", "updated": 0}

    applied_apps = db.query(Application).filter(
        Application.candidate_id == candidate_id,
        Application.status.in_(["Applied", "Email Delivered"]),
        Application.gmail_thread_id != None
    ).all()

    updated_count = 0
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()

    for app in applied_apps:
        try:
            thread = service.users().threads().get(userId="me", id=app.gmail_thread_id).execute()
            messages = thread.get("messages", [])
            
            if len(messages) > 1:
                latest_msg = messages[-1]
                snippet = latest_msg.get("snippet", "")
                
                headers = latest_msg.get("payload", {}).get("headers", [])
                from_hdr = next((h["value"] for h in headers if h["name"].lower() == "from"), "")
                
                if candidate.email.lower() not in from_hdr.lower():
                    app.status = "Response Received"
                    app.recruiter_response = snippet
                    app.updated_at = datetime.utcnow()
                    updated_count += 1
                    
                    audit = AuditLog(
                        candidate_id=candidate_id,
                        action="RECRUITER_RESPONSE_RECEIVED",
                        target=f"Application #{app.id} ({app.recipient_email})",
                        details=f"Received reply: '{snippet[:120]}...'"
                    )
                    db.add(audit)
        except Exception as e:
            logger.warning(f"Error inspecting thread {app.gmail_thread_id}: {e}")

    db.commit()
    return {"status": "success", "updated": updated_count}
