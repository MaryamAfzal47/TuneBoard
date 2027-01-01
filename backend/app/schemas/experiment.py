from typing import Literal

from pydantic import Field

from app.schemas.common import InputModel, OutputModel, UtcTime

TaskType = Literal["classification", "regression"]
ExperimentStatus = Literal["draft", "ready", "archived"]


class ExperimentIn(InputModel):
    name: str = Field(min_length=2, max_length=100)
    notes: str = Field(default="", max_length=1000)
    dataset_id: int
    task_type: TaskType
    target_column: str = Field(min_length=1, max_length=255)
    test_size: float = Field(ge=0.1, le=0.5)
    status: ExperimentStatus = "draft"


class DatasetBrief(OutputModel):
    id: int
    name: str


class ExperimentOut(OutputModel):
    id: int
    name: str
    notes: str
    dataset: DatasetBrief
    task_type: str
    target_column: str
    test_size: float
    status: str
    created_at: UtcTime
    updated_at: UtcTime
    run_count: int = 0
