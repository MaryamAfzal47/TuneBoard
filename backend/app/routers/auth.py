from fastapi import APIRouter, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.activity import log_activity
from app.auth.deps import DB, CurrentUser
from app.auth.security import create_token, hash_password, verify_password
from app.errors import FieldError
from app.models import Plan, User
from app.schemas.user import LoginIn, PasswordIn, RegisterIn, TokenOut, UserOut

router = APIRouter(prefix="/auth", tags=["auth"])

# Checked when the email is unknown, so both failures take the same time.
DUMMY_HASH = hash_password("not-a-real-password")


@router.post("/register", status_code=201)
def register(data: RegisterIn, db: DB) -> TokenOut:
    free = db.scalar(select(Plan).where(Plan.code == "free"))
    # The role is never read from the request: everyone signs up as a user.
    user = User(
        name=data.name,
        email=data.email,
        password_hash=hash_password(data.password),
        plan=free,
        settings={"default_test_size": 0.2},
    )
    db.add(user)
    try:
        db.flush()
    except IntegrityError:
        raise FieldError("email", "An account with this email already exists.", 409)
    log_activity(db, user.id, "account.created")
    db.commit()
    return TokenOut(token=create_token(user), user=UserOut.model_validate(user))


@router.post("/login")
def login(data: LoginIn, db: DB) -> TokenOut:
    user = db.scalar(select(User).where(User.email == data.email.strip().lower()))
    valid = verify_password(data.password, user.password_hash if user else DUMMY_HASH)
    if not user or not valid:
        raise HTTPException(401, "Wrong email or password.")
    return TokenOut(token=create_token(user), user=UserOut.model_validate(user))


@router.get("/me")
def me(user: CurrentUser) -> UserOut:
    return UserOut.model_validate(user)


@router.put("/password")
def change_password(data: PasswordIn, user: CurrentUser, db: DB) -> TokenOut:
    if not verify_password(data.current_password, user.password_hash):
        raise FieldError("current_password", "This is not your current password.")
    if data.new_password == data.current_password:
        raise FieldError("new_password", "Choose a password you are not using now.")
    user.password_hash = hash_password(data.new_password)
    user.token_version += 1
    log_activity(db, user.id, "password.changed")
    db.commit()
    return TokenOut(token=create_token(user), user=UserOut.model_validate(user))
