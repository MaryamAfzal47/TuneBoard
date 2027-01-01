"""Dependencies that protect routes."""

from typing import Annotated

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.auth.security import read_token
from app.database import get_db
from app.models import User

bearer = HTTPBearer(auto_error=False)
DB = Annotated[Session, Depends(get_db)]


def get_current_user(
    db: DB,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> User:
    payload = read_token(credentials.credentials) if credentials else None
    user = db.get(User, int(payload["sub"])) if payload else None
    if user is None or user.token_version != payload["ver"]:
        raise HTTPException(401, "Please log in to continue.")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_admin(user: CurrentUser) -> User:
    if user.role != "admin":
        raise HTTPException(403, "Only an admin can do this.")
    return user


AdminUser = Annotated[User, Depends(require_admin)]
