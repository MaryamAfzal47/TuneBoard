"""Run configurations: an algorithm and its hyperparameters inside an experiment."""

from typing import Any

from fastapi import APIRouter, HTTPException
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.activity import log_activity
from app.auth.deps import DB, CurrentUser
from app.errors import FieldError
from app.ml.algorithms import ALGORITHMS, check_hyperparams
from app.models import Experiment, Run, User
from app.paging import Paging, paginate
from app.routers.experiments import get_owned_experiment
from app.schemas.common import Page
from app.schemas.run import Algorithm, RunCreate, RunOut, RunStatus, RunUpdate

router = APIRouter(tags=["runs"])


def get_owned_run(db: Session, run_id: int, user: User) -> Run:
    run = db.scalar(
        select(Run)
        .join(Experiment, Run.experiment_id == Experiment.id)
        .where(Run.id == run_id, Experiment.user_id == user.id)
    )
    if run is None:
        raise HTTPException(404, "Configuration not found.")
    return run


def check_algorithm(experiment: Experiment, algorithm: str) -> None:
    if experiment.task_type not in ALGORITHMS[algorithm]["tasks"]:
        raise FieldError(
            "algorithm",
            f"{ALGORITHMS[algorithm]['label']} cannot be used for {experiment.task_type}.",
        )


@router.get("/algorithms")
def list_algorithms(_: CurrentUser) -> dict[str, Any]:
    return ALGORITHMS


@router.get("/runs")
def list_runs(
    user: CurrentUser,
    db: DB,
    paging: Paging,
    q: str = "",
    experiment_id: int | None = None,
    algorithm: Algorithm | None = None,
    status: RunStatus | None = None,
) -> Page[RunOut]:
    query = (
        select(Run)
        .join(Experiment, Run.experiment_id == Experiment.id)
        .where(Experiment.user_id == user.id)
    )
    if q.strip():
        text = q.strip()
        query = query.where(
            or_(
                Run.name.icontains(text, autoescape=True),
                Experiment.name.icontains(text, autoescape=True),
            )
        )
    if experiment_id:
        query = query.where(Run.experiment_id == experiment_id)
    if algorithm:
        query = query.where(Run.algorithm == algorithm)
    if status:
        query = query.where(Run.status == status)
    page = paginate(db, query.order_by(Run.created_at.desc(), Run.id.desc()), paging)
    return Page(items=[RunOut.model_validate(r[0]) for r in page.pop("rows")], **page)


@router.post("/runs", status_code=201)
def create_run(data: RunCreate, user: CurrentUser, db: DB) -> RunOut:
    try:
        experiment = get_owned_experiment(db, data.experiment_id, user)
    except HTTPException:
        raise FieldError("experiment_id", "Choose one of your experiments.")
    check_algorithm(experiment, data.algorithm)
    hyperparams = check_hyperparams(data.algorithm, data.hyperparams)
    used = db.scalar(select(func.count()).where(Run.experiment_id == experiment.id))
    if used >= user.plan.max_configs:
        raise HTTPException(
            409,
            f"The {user.plan.name} plan allows {user.plan.max_configs} configurations "
            "per experiment. Delete one to add another.",
        )
    run = Run(
        experiment=experiment,
        name=data.name,
        algorithm=data.algorithm,
        hyperparams=hyperparams,
        status=data.status,
    )
    db.add(run)
    log_activity(db, user.id, "run.created", name=run.name)
    db.commit()
    return RunOut.model_validate(run)


@router.get("/runs/{run_id}")
def get_run(run_id: int, user: CurrentUser, db: DB) -> RunOut:
    return RunOut.model_validate(get_owned_run(db, run_id, user))


@router.put("/runs/{run_id}")
def update_run(run_id: int, data: RunUpdate, user: CurrentUser, db: DB) -> RunOut:
    run = get_owned_run(db, run_id, user)
    check_algorithm(run.experiment, data.algorithm)
    run.hyperparams = check_hyperparams(data.algorithm, data.hyperparams)
    run.name, run.algorithm, run.status = data.name, data.algorithm, data.status
    log_activity(db, user.id, "run.updated", name=run.name)
    db.commit()
    return RunOut.model_validate(run)


@router.delete("/runs/{run_id}", status_code=204)
def delete_run(run_id: int, user: CurrentUser, db: DB) -> None:
    run = get_owned_run(db, run_id, user)
    db.delete(run)
    log_activity(db, user.id, "run.deleted", name=run.name)
    db.commit()
