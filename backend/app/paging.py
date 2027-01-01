"""Shared paging for every list endpoint."""

from typing import Annotated, Any

from fastapi import Depends, Query
from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session


class PageParams:
    def __init__(
        self,
        page: Annotated[int, Query(ge=1, le=100_000)] = 1,
        page_size: Annotated[int, Query(ge=1, le=100)] = 10,
    ):
        self.page, self.page_size = page, page_size


Paging = Annotated[PageParams, Depends()]


def paginate(db: Session, query: Select, params: PageParams) -> dict[str, Any]:
    total = db.scalar(select(func.count()).select_from(query.order_by(None).subquery()))
    rows = db.execute(
        query.offset((params.page - 1) * params.page_size).limit(params.page_size)
    ).all()
    return {
        "rows": rows,
        "total": total,
        "page": params.page,
        "page_size": params.page_size,
    }
