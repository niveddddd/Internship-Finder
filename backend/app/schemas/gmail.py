from typing import Optional
from datetime import datetime
from pydantic import BaseModel, Field

class ConfigureCredentialsRequest(BaseModel):
    client_id: str = Field(..., min_length=10, description="Google Cloud OAuth 2.0 Client ID")
    client_secret: str = Field(..., min_length=5, description="Google Cloud OAuth 2.0 Client Secret")
    redirect_uri: Optional[str] = Field(None, description="Optional custom redirect URI")

class OAuthTokenExchangeRequest(BaseModel):
    code: str = Field(..., min_length=5, description="Google OAuth authorization code")
    state: str = Field(..., min_length=10, description="Cryptographically random OAuth state")
    redirect_uri: Optional[str] = Field(None, description="Redirect URI matching authorization request")

class GmailStatusOut(BaseModel):
    is_connected: bool
    email_address: Optional[str] = None
    connected_at: Optional[datetime] = None
    last_synced_at: Optional[datetime] = None
    scopes: Optional[str] = None

class GoogleAuthInitResponse(BaseModel):
    authorization_url: str
    state: str

class ScheduleOut(BaseModel):
    id: int
    is_active: bool
    cron_expression: str
    sources: str
    last_run_at: Optional[datetime] = None
    next_run_at: Optional[datetime] = None
    last_run_summary: Optional[str] = None
    new_internships_found: int

    class Config:
        from_attributes = True

class ScheduleUpdate(BaseModel):
    is_active: Optional[bool] = None
    cron_expression: Optional[str] = None
    sources: Optional[str] = None
