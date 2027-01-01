from datetime import datetime, timezone
from typing import Annotated, Generic, TypeVar

from pydantic import AfterValidator, BaseModel, ConfigDict

T = TypeVar("T")


def as_utc(value: datetime) -> datetime:
    # SQLite drops the time zone. All stored times are UTC.
    return value if value.tzinfo else value.replace(tzinfo=timezone.utc)


UtcTime = Annotated[datetime, AfterValidator(as_utc)]


class InputModel(BaseModel):
    """Base for request bodies: trims spaces, so "   " counts as empty."""

    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")


class OutputModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class Page(BaseModel, Generic[T]):
    items: list[T]
    total: int
    page: int
    page_size: int
