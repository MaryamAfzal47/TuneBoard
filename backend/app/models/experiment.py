from sqlalchemy import Float, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.dataset import Dataset
from app.models.mixins import TimestampMixin


class Experiment(TimestampMixin, Base):
    __tablename__ = "experiments"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    dataset_id: Mapped[int] = mapped_column(
        ForeignKey("datasets.id", ondelete="CASCADE"), index=True
    )
    name: Mapped[str] = mapped_column(String(100))
    notes: Mapped[str] = mapped_column(String(1000), default="")
    task_type: Mapped[str] = mapped_column(String(20))
    target_column: Mapped[str] = mapped_column(String(255))
    test_size: Mapped[float] = mapped_column(Float)
    status: Mapped[str] = mapped_column(String(20), default="draft", index=True)

    dataset: Mapped[Dataset] = relationship(lazy="joined")
