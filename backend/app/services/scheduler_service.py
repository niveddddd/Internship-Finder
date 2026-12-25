import logging
from datetime import datetime
from sqlalchemy.orm import Session
from app.models.audit import DiscoverySchedule, AuditLog
from app.services.internship_scraper import sync_internships_to_db

logger = logging.getLogger(__name__)

def run_discovery_cycle(db: Session, triggered_by: str = "Schedule") -> dict:
    """
    Executes a complete internship discovery cycle.
    STRICT POLICY: Never sends emails or submits applications.
    Discovers, deduplicates, verifies links, scores matches, and generates report.
    """
    logger.info(f"Starting discovery cycle triggered by {triggered_by} at {datetime.utcnow().isoformat()}")
    
    # 1. Sync & match
    results = sync_internships_to_db(db)
    
    # 2. Update Discovery Schedule record
    schedule = db.query(DiscoverySchedule).first()
    if not schedule:
        schedule = DiscoverySchedule()
        db.add(schedule)

    summary = (
        f"Discovery run ({triggered_by}) completed at {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S UTC')}. "
        f"New internships found: {results['added']}, updated: {results['updated']}, total active: {results['total_processed']}."
    )

    schedule.last_run_at = datetime.utcnow()
    schedule.last_run_summary = summary
    schedule.new_internships_found = results["added"]
    
    # 3. Audit Log
    audit = AuditLog(
        candidate_id=None,
        action="SCHEDULED_DISCOVERY_RUN",
        target="Internship Engine",
        details=summary
    )
    db.add(audit)
    db.commit()

    return {
        "status": "success",
        "summary": summary,
        "new_found": results["added"],
        "updated": results["updated"],
        "total_active": results["total_processed"],
        "timestamp": datetime.utcnow().isoformat()
    }
