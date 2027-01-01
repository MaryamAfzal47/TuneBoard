from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, BeforeValidator, EmailStr, Field

from app.schemas.common import InputModel, OutputModel, UtcTime


def check_password(value: str) -> str:
    if len(value) < 8:
        raise ValueError("Use at least 8 characters.")
    if len(value.encode()) > 72:
        raise ValueError("Use at most 72 characters.")
    if not any(c.isalpha() for c in value) or not any(c.isdigit() for c in value):
        raise ValueError("Use at least one letter and one number.")
    return value


def strip(value):
    return value.strip() if isinstance(value, str) else value


NewPassword = Annotated[str, AfterValidator(check_password)]
Name = Annotated[str, Field(min_length=2, max_length=80)]
Email = Annotated[EmailStr, AfterValidator(str.lower)]


class ProfileIn(InputModel):
    name: Name
    email: Email


class SettingsIn(InputModel):
    default_test_size: float = Field(ge=0.1, le=0.5)


# Passwords keep their spaces, so these do not use InputModel.
class RegisterIn(BaseModel):
    name: Annotated[Name, BeforeValidator(strip)]
    email: Email
    password: NewPassword


class LoginIn(BaseModel):
    email: str = Field(min_length=1)
    password: str = Field(min_length=1)


class PasswordIn(BaseModel):
    current_password: str = Field(min_length=1)
    new_password: NewPassword


class PlanOut(OutputModel):
    code: str
    name: str
    max_concurrent_runs: int
    max_dataset_mb: int
    max_configs: int


class UserOut(OutputModel):
    id: int
    name: str
    email: str
    role: str
    plan: PlanOut
    settings: dict
    created_at: UtcTime


class TokenOut(BaseModel):
    token: str
    user: UserOut


class AdminUserOut(UserOut):
    dataset_count: int
    experiment_count: int


class AdminUserIn(InputModel):
    role: Literal["user", "admin"]
    plan: Literal["free", "pro"]
