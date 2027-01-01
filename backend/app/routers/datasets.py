from typing import Annotated, Literal

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app import csv_files
from app.activity import log_activity
from app.auth.deps import DB, CurrentUser
from app.errors import FieldError
from app.models import Dataset, Experiment, User
from app.paging import Paging, paginate
from app.schemas.common import Page
from app.schemas.dataset import Category, DatasetIn, DatasetOut, PreviewOut

router = APIRouter(prefix="/datasets", tags=["datasets"])


def get_owned_dataset(db: Session, dataset_id: int, user: User) -> Dataset:
    """Another user's dataset gives the same 404 as one that does not exist."""
    dataset = db.scalar(select(Dataset).where(Dataset.id == dataset_id, Dataset.user_id == user.id))
    if dataset is None:
        raise HTTPException(404, "Dataset not found.")
    return dataset


def to_out(db: Session, dataset: Dataset) -> DatasetOut:
    out = DatasetOut.model_validate(dataset)
    out.experiment_count = db.scalar(
        select(func.count()).where(Experiment.dataset_id == dataset.id)
    )
    return out


@router.get("")
def list_datasets(
    user: CurrentUser,
    db: DB,
    paging: Paging,
    q: str = "",
    category: Category | None = None,
    missing: Literal["yes", "no"] | None = None,
    sort: Literal["newest", "name", "rows"] = "newest",
) -> Page[DatasetOut]:
    query = select(Dataset).where(Dataset.user_id == user.id)
    if q.strip():
        text = q.strip()
        query = query.where(
            or_(
                Dataset.name.icontains(text, autoescape=True),
                Dataset.description.icontains(text, autoescape=True),
                Dataset.original_filename.icontains(text, autoescape=True),
            )
        )
    if category:
        query = query.where(Dataset.category == category)
    if missing:
        query = query.where(
            Dataset.missing_total > 0 if missing == "yes" else Dataset.missing_total == 0
        )
    order = {
        "newest": Dataset.created_at.desc(),
        "name": Dataset.name,
        "rows": Dataset.row_count.desc(),
    }[sort]
    page = paginate(db, query.order_by(order, Dataset.id.desc()), paging)
    return Page(items=[to_out(db, row[0]) for row in page.pop("rows")], **page)


@router.post("", status_code=201)
def upload_dataset(
    user: CurrentUser,
    db: DB,
    file: Annotated[UploadFile, File()],
    name: Annotated[str, Form(min_length=2, max_length=100)],
    category: Annotated[Category, Form()],
    description: Annotated[str, Form(max_length=500)] = "",
) -> DatasetOut:
    if len(name.strip()) < 2:
        raise FieldError("name", "Use at least 2 characters.")
    limit_mb = user.plan.max_dataset_mb
    content = file.file.read(limit_mb * 1024 * 1024 + 1)
    if len(content) > limit_mb * 1024 * 1024:
        raise FieldError(
            "file", f"This file is over the {limit_mb} MB limit of the {user.plan.name} plan.", 413
        )
    filename = (file.filename or "")[-255:]
    frame = csv_files.parse_csv(filename, content)
    columns = csv_files.describe_columns(frame)
    path = csv_files.save_file(user.id, content)
    try:
        dataset = Dataset(
            user_id=user.id,
            name=name.strip(),
            description=description.strip(),
            category=category,
            original_filename=filename,
            file_path=path,
            size_bytes=len(content),
            row_count=len(frame),
            column_count=len(columns),
            columns=columns,
            missing_total=sum(column["missing"] for column in columns),
        )
        db.add(dataset)
        log_activity(db, user.id, "dataset.created", name=dataset.name)
        db.commit()
    except Exception:
        csv_files.delete_file(path)
        raise
    return to_out(db, dataset)


@router.get("/{dataset_id}")
def get_dataset(dataset_id: int, user: CurrentUser, db: DB) -> DatasetOut:
    return to_out(db, get_owned_dataset(db, dataset_id, user))


@router.get("/{dataset_id}/preview")
def preview_dataset(dataset_id: int, user: CurrentUser, db: DB) -> PreviewOut:
    dataset = get_owned_dataset(db, dataset_id, user)
    try:
        return PreviewOut(**csv_files.preview(dataset.file_path))
    except FileNotFoundError:
        raise HTTPException(404, "The CSV file for this dataset is missing from storage.")


@router.put("/{dataset_id}")
def update_dataset(dataset_id: int, data: DatasetIn, user: CurrentUser, db: DB) -> DatasetOut:
    dataset = get_owned_dataset(db, dataset_id, user)
    for field, value in data.model_dump().items():
        setattr(dataset, field, value)
    log_activity(db, user.id, "dataset.updated", name=dataset.name)
    db.commit()
    return to_out(db, dataset)


@router.delete("/{dataset_id}", status_code=204)
def delete_dataset(dataset_id: int, user: CurrentUser, db: DB) -> None:
    dataset = get_owned_dataset(db, dataset_id, user)
    db.delete(dataset)
    log_activity(db, user.id, "dataset.deleted", name=dataset.name)
    db.commit()
    csv_files.delete_file(dataset.file_path)
