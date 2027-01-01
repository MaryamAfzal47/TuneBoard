from sqlalchemy import JSON, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.experiment import Experiment
from app.models.mixins import TimestampMixin


class Run(TimestampMixin, Base):
    """One algorithm with one set of hyperparameters, inside an experiment.

    Sprint 3 trains these. It will add the pid, timing and metrics columns.
    """

    __tablename__ = "runs"

    id: Mapped[int] = mapped_column(primary_key=True)
    experiment_id: Mapped[int] = mapped_column(
        ForeignKey("experiments.id", ondelete="CASCADE"), index=True
    )
    name: Mapped[str] = mapped_column(String(100))
    algorithm: Mapped[str] = mapped_column(String(30), index=True)
    hyperparams: Mapped[dict] = mapped_column(JSON, default=dict)
    status: Mapped[str] = mapped_column(String(20), default="draft", index=True)

    experiment: Mapped[Experiment] = relationship(lazy="joined")
