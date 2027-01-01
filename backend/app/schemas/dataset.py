from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.common import InputModel, OutputModel, UtcTime

Category = Literal["business", "education", "health", "housing", "science", "other"]


class DatasetIn(InputModel):
    name: str = Field(min_length=2, max_length=100)
    description: str = Field(default="", max_length=500)
    category: Category


class ColumnOut(BaseModel):
    name: str
    type: Literal["number", "text"]
    missing: int
    unique: int


class DatasetOut(OutputModel):
    id: int
    name: str
    description: str
    category: str
    original_filename: str
    size_bytes: int
    row_count: int
    column_count: int
    columns: list[ColumnOut]
    missing_total: int
    created_at: UtcTime
    updated_at: UtcTime
    experiment_count: int = 0


class PreviewOut(BaseModel):
    columns: list[str]
    rows: list[list[str | None]]
