from fastapi import APIRouter
from sqlalchemy.exc import IntegrityError

from app.activity import log_activity
from app.auth.deps import DB, CurrentUser
from app.errors import FieldError
from app.schemas.user import ProfileIn, SettingsIn, UserOut

router = APIRouter(prefix="/users/me", tags=["profile"])


@router.put("")
def update_profile(data: ProfileIn, user: CurrentUser, db: DB) -> UserOut:
    user.name, user.email = data.name, data.email
    log_activity(db, user.id, "profile.updated")
    try:
        db.commit()
    except IntegrityError:
        raise FieldError("email", "An account with this email already exists.", 409)
    return UserOut.model_validate(user)


@router.put("/settings")
def update_settings(data: SettingsIn, user: CurrentUser, db: DB) -> UserOut:
    user.settings = {**user.settings, **data.model_dump()}
    db.commit()
    return UserOut.model_validate(user)
