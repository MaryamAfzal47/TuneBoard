"""Numbers for the dashboard. Every one is counted from the database on request."""

from fastapi import APIRouter
from pydantic import BaseModel
from sqlalchemy import func, select

from app.auth.deps import DB, CurrentUser
from app.ml.algorithms import ALGORITHMS
from app.models import ActivityLog, Dataset, Experiment, Run
from app.schemas.common import OutputModel, UtcTime

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


class Count(BaseModel):
    key: str
    label: str
    count: int


class Summary(BaseModel):
    datasets: int
    rows_stored: int
    bytes_stored: int
    experiments: int
    experiments_ready: int
    runs: int
    runs_ready: int
    experiments_by_status: list[Count]
    runs_by_algorithm: list[Count]


class ActivityOut(OutputModel):
    id: int
    action: str
    details: dict
    created_at: UtcTime


@router.get("/summary")
def summary(user: CurrentUser, db: DB) -> Summary:
    datasets, rows, size = db.execute(
        select(
            func.count(),
            func.coalesce(func.sum(Dataset.row_count), 0),
            func.coalesce(func.sum(Dataset.size_bytes), 0),
        ).where(Dataset.user_id == user.id)
    ).one()
    by_status = dict(
        db.execute(
            select(Experiment.status, func.count())
            .where(Experiment.user_id == user.id)
            .group_by(Experiment.status)
        ).all()
    )
    own_runs = select(Run).join(Experiment).where(Experiment.user_id == user.id)
    by_algorithm = dict(
        db.execute(
            own_runs.with_only_columns(Run.algorithm, func.count()).group_by(Run.algorithm)
        ).all()
    )
    runs_ready = db.scalar(own_runs.with_only_columns(func.count()).where(Run.status == "ready"))
    return Summary(
        datasets=datasets,
        rows_stored=rows,
        bytes_stored=size,
        experiments=sum(by_status.values()),
        experiments_ready=by_status.get("ready", 0),
        runs=sum(by_algorithm.values()),
        runs_ready=runs_ready,
        experiments_by_status=[
            Count(key=key, label=key.capitalize(), count=by_status.get(key, 0))
            for key in ("draft", "ready", "archived")
        ],
        runs_by_algorithm=[
            Count(key=key, label=item["label"], count=by_algorithm.get(key, 0))
            for key, item in ALGORITHMS.items()
        ],
    )


@router.get("/activity")
def activity(user: CurrentUser, db: DB) -> list[ActivityOut]:
    rows = db.scalars(
        select(ActivityLog)
        .where(ActivityLog.user_id == user.id)
        .order_by(ActivityLog.created_at.desc(), ActivityLog.id.desc())
        .limit(8)
    )
    return [ActivityOut.model_validate(row) for row in rows]
