from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import engine, Base, SessionLocal
from app.models.candidate import Candidate
from app.models.audit import DiscoverySchedule
from app.api import candidates, internships, applications, approvals, gmail, analytics, schedule

# Initialize database schema
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.PROJECT_VERSION,
    description="YC AI – Intelligent Internship Finder & Multi-Person Application Management Platform"
)

# Enable CORS for Vite frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount all API routers under /api
app.include_router(candidates.router, prefix=settings.API_V1_STR)
app.include_router(internships.router, prefix=settings.API_V1_STR)
app.include_router(applications.router, prefix=settings.API_V1_STR)
app.include_router(approvals.router, prefix=settings.API_V1_STR)
app.include_router(gmail.router, prefix=settings.API_V1_STR)
app.include_router(analytics.router, prefix=settings.API_V1_STR)
app.include_router(schedule.router, prefix=settings.API_V1_STR)

@app.on_event("startup")
def startup_seed_primary_candidate():
    """Create a fictional starter profile."""
    db = SessionLocal()
    try:
        primary = db.query(Candidate).filter(Candidate.is_primary == True).first()
        if not primary:
            candidate = Candidate(
                name="Alex Example", email="applicant@example.invalid",
                education="Computer Science", university="Example University",
                graduation_year=2027, status="Student", location="Remote",
                skills=[
                    "Python", "Web Development", "JavaScript", "TypeScript", "React",
                    "FastAPI", "Flask", "SQL", "PostgreSQL", "SQLite", "Cloud Computing",
                    "AWS", "Linux", "REST API", "Git", "GitHub", "Cybersecurity",
                    "SOC Analyst", "DevOps"
                ],
                preferred_domains=[
                    "Software Development",
                    "Python Development",
                    "Web Development",
                    "Artificial Intelligence and Machine Learning",
                    "Cloud Computing",
                    "AWS",
                    "DevOps",
                    "Cybersecurity",
                    "Ethical Hacking",
                    "SOC Analyst",
                    "Cloud Security"
                ],
                preferred_locations=[
                    "Bangalore",
                    "Bengaluru",
                    "Kochi",
                    "Remote"
                ],
                is_primary=True,
                relationship="Self"
            )
            db.add(candidate)
            db.commit()

        # Seed discovery schedule if not present
        sched = db.query(DiscoverySchedule).first()
        if not sched:
            sched = DiscoverySchedule(
                is_active=1,
                cron_expression="0 9 * * *",
                sources="LinkedIn,Internshala,Official Career Pages,Unstop"
            )
            db.add(sched)
            db.commit()

    finally:
        db.close()

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "app": settings.PROJECT_NAME,
        "version": settings.PROJECT_VERSION
    }

# Mount production frontend static assets if built
import os
from pathlib import Path
from fastapi.staticfiles import StaticFiles

frontend_dist = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"
if frontend_dist.exists():
    app.mount("/", StaticFiles(directory=str(frontend_dist), html=True), name="frontend")

