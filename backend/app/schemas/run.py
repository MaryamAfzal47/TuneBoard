from typing import Any, Literal

from pydantic import Field

from app.schemas.common import InputModel, OutputModel, UtcTime

Algorithm = Literal[
    "decision_tree", "random_forest", "knn", "logistic_regression", "linear_regression"
]
RunStatus = Literal["draft", "ready"]


class RunUpdate(InputModel):
    name: str = Field(min_length=2, max_length=100)
    algorithm: Algorithm
    hyperparams: dict[str, Any] = Field(default_factory=dict)
    status: RunStatus = "draft"


class RunCreate(RunUpdate):
    experiment_id: int


class ExperimentBrief(OutputModel):
    id: int
    name: str
    task_type: str


class RunOut(OutputModel):
    id: int
    name: str
    experiment: ExperimentBrief
    algorithm: str
    hyperparams: dict[str, Any]
    status: str
    created_at: UtcTime
    updated_at: UtcTime
