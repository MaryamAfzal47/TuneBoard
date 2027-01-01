"""Admin only. Admins see accounts and totals, never the contents of private datasets."""

from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from sqlalchemy import func, or_, select

from app.activity import log_activity
from app.auth.deps import DB, AdminUser
from app.errors import FieldError
from app.models import Dataset, Experiment, Plan, Run, User
from app.paging import Paging, paginate
from app.schemas.common import Page
from app.schemas.user import AdminUserIn, AdminUserOut, UserOut

router = APIRouter(prefix="/admin", tags=["admin"])

DATASETS = select(func.count()).where(Dataset.user_id == User.id).correlate(User).scalar_subquery()
EXPERIMENTS = (
    select(func.count()).where(Experiment.user_id == User.id).correlate(User).scalar_subquery()
)


class SystemTotals(BaseModel):
    users: int
    datasets: int
    experiments: int
    runs: int


@router.get("/totals")
def totals(_: AdminUser, db: DB) -> SystemTotals:
    def count(model) -> int:
        return db.scalar(select(func.count()).select_from(model))

    return SystemTotals(
        users=count(User), datasets=count(Dataset), experiments=count(Experiment), runs=count(Run)
    )


@router.get("/users")
def list_users(
    _: AdminUser,
    db: DB,
    paging: Paging,
    q: str = "",
    role: Literal["user", "admin"] | None = None,
    plan: Literal["free", "pro"] | None = None,
) -> Page[AdminUserOut]:
    query = select(User, DATASETS.label("datasets"), EXPERIMENTS.label("experiments"))
    if q.strip():
        text = q.strip()
        query = query.where(
            or_(
                User.name.icontains(text, autoescape=True),
                User.email.icontains(text, autoescape=True),
            )
        )
    if role:
        query = query.where(User.role == role)
    if plan:
        query = query.where(User.plan.has(Plan.code == plan))
    page = paginate(db, query.order_by(User.name, User.id), paging)
    items = [
        AdminUserOut(
            **UserOut.model_validate(user).model_dump(),
            dataset_count=datasets,
            experiment_count=experiments,
        )
        for user, datasets, experiments in page.pop("rows")
    ]
    return Page(items=items, **page)


@router.put("/users/{user_id}")
def update_user(user_id: int, data: AdminUserIn, admin: AdminUser, db: DB) -> UserOut:
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(404, "User not found.")
    if user.id == admin.id and data.role != "admin":
        raise FieldError("role", "You cannot remove your own admin role.")
    user.role = data.role
    user.plan = db.scalar(select(Plan).where(Plan.code == data.plan))
    log_activity(db, admin.id, "user.updated", name=user.name)
    db.commit()
    return UserOut.model_validate(user)
