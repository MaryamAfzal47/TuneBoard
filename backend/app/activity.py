from sqlalchemy.orm import Session

from app.models import ActivityLog


def log_activity(db: Session, user_id: int, action: str, **details) -> None:
    """Add an activity row. It is saved by the caller's commit, or not at all."""
    db.add(ActivityLog(user_id=user_id, action=action, details=details))
