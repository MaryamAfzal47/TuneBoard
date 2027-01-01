from datetime import datetime

from sqlalchemy import JSON, DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.mixins import TimestampMixin, utcnow


class Plan(Base):
    """What an account may do. Free and Pro rows are created by the first migration."""

    __tablename__ = "plans"

    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String(20), unique=True)
    name: Mapped[str] = mapped_column(String(50))
    max_concurrent_runs: Mapped[int]
    max_dataset_mb: Mapped[int]
    max_configs: Mapped[int]
    can_download_models: Mapped[bool]


class User(TimestampMixin, Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(80))
    email: Mapped[str] = mapped_column(String(254), unique=True)
    password_hash: Mapped[str] = mapped_column(String(100))
    role: Mapped[str] = mapped_column(String(10), default="user")
    plan_id: Mapped[int] = mapped_column(ForeignKey("plans.id"), index=True)
    settings: Mapped[dict] = mapped_column(JSON, default=dict)
    # Raised on every password change, which makes older login tokens invalid.
    token_version: Mapped[int] = mapped_column(default=0)

    plan: Mapped[Plan] = relationship(lazy="joined")


class ActivityLog(Base):
    """One row per action. Feeds "Recent activity" on the dashboard."""

    __tablename__ = "activity_log"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    action: Mapped[str] = mapped_column(String(40))
    details: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, index=True
    )
