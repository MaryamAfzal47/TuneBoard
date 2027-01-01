"""Password hashing (bcrypt) and login tokens (JWT)."""

from datetime import datetime, timedelta, timezone

import bcrypt
import jwt

from app.config import settings
from app.models import User

ALGORITHM = "HS256"


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, password_hash: str) -> bool:
    data = password.encode()
    # bcrypt only accepts 72 bytes. Nobody can have registered a longer one.
    return len(data) <= 72 and bcrypt.checkpw(data, password_hash.encode())


def create_token(user: User) -> str:
    expires = datetime.now(timezone.utc) + timedelta(days=settings.access_token_days)
    payload = {"sub": str(user.id), "ver": user.token_version, "exp": expires}
    return jwt.encode(payload, settings.jwt_secret, algorithm=ALGORITHM)


def read_token(token: str) -> dict | None:
    try:
        return jwt.decode(
            token,
            settings.jwt_secret,
            algorithms=[ALGORITHM],
            options={"require": ["sub", "ver", "exp"]},
        )
    except jwt.InvalidTokenError:
        return None
