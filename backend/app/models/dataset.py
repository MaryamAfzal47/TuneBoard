from sqlalchemy import JSON, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base
from app.models.mixins import TimestampMixin


class Dataset(TimestampMixin, Base):
    __tablename__ = "datasets"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(100))
    description: Mapped[str] = mapped_column(String(500), default="")
    category: Mapped[str] = mapped_column(String(20), index=True)
    original_filename: Mapped[str] = mapped_column(String(255))
    # Relative to STORAGE_DIR, so the folder can move between computers.
    file_path: Mapped[str] = mapped_column(String(255))
    size_bytes: Mapped[int]
    row_count: Mapped[int]
    column_count: Mapped[int]
    # [{"name": "age", "type": "number", "missing": 3, "unique": 41}, ...]
    columns: Mapped[list] = mapped_column(JSON)
    missing_total: Mapped[int]
