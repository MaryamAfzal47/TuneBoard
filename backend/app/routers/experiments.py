from datetime import date, datetime, time, timedelta, timezone

from fastapi import APIRouter, HTTPException
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.activity import log_activity
from app.auth.deps import DB, CurrentUser
from app.errors import FieldError
from app.ml.algorithms import ALGORITHMS
from app.models import Dataset, Experiment, Run, User
from app.paging import Paging, paginate
from app.routers.datasets import get_owned_dataset
from app.schemas.common import Page
from app.schemas.experiment import ExperimentIn, ExperimentOut, ExperimentStatus, TaskType

router = APIRouter(prefix="/experiments", tags=["experiments"])

MAX_CLASSES = 50


def get_owned_experiment(db: Session, experiment_id: int, user: User) -> Experiment:
    experiment = db.scalar(
        select(Experiment).where(Experiment.id == experiment_id, Experiment.user_id == user.id)
    )
    if experiment is None:
        raise HTTPException(404, "Experiment not found.")
    return experiment


def check_target(db: Session, data: ExperimentIn, user: User) -> None:
    """The dataset must belong to the user and the target must suit the task."""
    try:
        dataset = get_owned_dataset(db, data.dataset_id, user)
    except HTTPException:
        raise FieldError("dataset_id", "Choose one of your datasets.")
    column = next((c for c in dataset.columns if c["name"] == data.target_column), None)
    if column is None:
        raise FieldError("target_column", f"{dataset.name} has no column with this name.")
    if data.task_type == "regression" and column["type"] != "number":
        raise FieldError("target_column", "Regression needs a column of numbers.")
    if column["unique"] < 2:
        raise FieldError(
            "target_column", "This column has one value only, so there is nothing to predict."
        )
    if data.task_type == "classification" and column["unique"] > MAX_CLASSES:
        raise FieldError(
            "target_column",
            f"This column has {column['unique']} different values. "
            f"Classification needs {MAX_CLASSES} or fewer.",
        )


def to_out(db: Session, experiment: Experiment) -> ExperimentOut:
    out = ExperimentOut.model_validate(experiment)
    out.run_count = db.scalar(select(func.count()).where(Run.experiment_id == experiment.id))
    return out


@router.get("")
def list_experiments(
    user: CurrentUser,
    db: DB,
    paging: Paging,
    q: str = "",
    dataset_id: int | None = None,
    task_type: TaskType | None = None,
    status: ExperimentStatus | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
) -> Page[ExperimentOut]:
    query = (
        select(Experiment)
        .join(Dataset, Experiment.dataset_id == Dataset.id)
        .where(Experiment.user_id == user.id)
    )
    if q.strip():
        text = q.strip()
        query = query.where(
            or_(
                Experiment.name.icontains(text, autoescape=True),
                Experiment.notes.icontains(text, autoescape=True),
                Experiment.target_column.icontains(text, autoescape=True),
                Dataset.name.icontains(text, autoescape=True),
            )
        )
    if dataset_id:
        query = query.where(Experiment.dataset_id == dataset_id)
    if task_type:
        query = query.where(Experiment.task_type == task_type)
    if status:
        query = query.where(Experiment.status == status)
    if date_from:
        query = query.where(Experiment.created_at >= day_start(date_from))
    if date_to:
        query = query.where(Experiment.created_at < day_start(date_to) + timedelta(days=1))
    page = paginate(db, query.order_by(Experiment.created_at.desc(), Experiment.id.desc()), paging)
    return Page(items=[to_out(db, row[0]) for row in page.pop("rows")], **page)


def day_start(day: date) -> datetime:
    return datetime.combine(day, time.min, timezone.utc)


@router.post("", status_code=201)
def create_experiment(data: ExperimentIn, user: CurrentUser, db: DB) -> ExperimentOut:
    check_target(db, data, user)
    experiment = Experiment(user_id=user.id, **data.model_dump())
    db.add(experiment)
    log_activity(db, user.id, "experiment.created", name=experiment.name)
    db.commit()
    return to_out(db, experiment)


@router.get("/{experiment_id}")
def get_experiment(experiment_id: int, user: CurrentUser, db: DB) -> ExperimentOut:
    return to_out(db, get_owned_experiment(db, experiment_id, user))


@router.put("/{experiment_id}")
def update_experiment(
    experiment_id: int, data: ExperimentIn, user: CurrentUser, db: DB
) -> ExperimentOut:
    experiment = get_owned_experiment(db, experiment_id, user)
    check_target(db, data, user)
    used = db.scalars(select(Run.algorithm).where(Run.experiment_id == experiment.id))
    for algorithm in used:
        if data.task_type not in ALGORITHMS[algorithm]["tasks"]:
            raise FieldError(
                "task_type",
                f"This experiment has a {ALGORITHMS[algorithm]['label']} configuration, "
                f"which cannot do {data.task_type}. Delete it first.",
            )
    for field, value in data.model_dump().items():
        setattr(experiment, field, value)
    log_activity(db, user.id, "experiment.updated", name=experiment.name)
    db.commit()
    db.refresh(experiment)
    return to_out(db, experiment)


@router.delete("/{experiment_id}", status_code=204)
def delete_experiment(experiment_id: int, user: CurrentUser, db: DB) -> None:
    experiment = get_owned_experiment(db, experiment_id, user)
    db.delete(experiment)
    log_activity(db, user.id, "experiment.deleted", name=experiment.name)
    db.commit()
