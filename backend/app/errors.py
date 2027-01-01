"""Every error leaves the API as {"detail": "...", "fields": {"name": "..."}}."""

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

log = logging.getLogger("tuneboard")


class FieldError(Exception):
    """Wrong input in one form field. The screen shows the message beside it."""

    def __init__(self, field: str, message: str, status: int = 422):
        self.field, self.message, self.status = field, message, status


def friendly(error: dict) -> str:
    kind, ctx = error["type"], error.get("ctx", {})
    if kind == "missing" or error.get("input") in ("", None):
        return "This field is required."
    if kind == "string_too_short":
        return f"Use at least {ctx['min_length']} characters."
    if kind == "string_too_long":
        return f"Use at most {ctx['max_length']} characters."
    if kind in ("int_parsing", "float_parsing", "int_type", "float_type"):
        return "Enter a number."
    if kind == "greater_than_equal":
        return f"Must be {ctx['ge']} or more."
    if kind == "less_than_equal":
        return f"Must be {ctx['le']} or less."
    if kind == "literal_error":
        return f"Choose one of: {ctx['expected']}."
    if kind == "value_error" and "email" in error["msg"]:
        return "Enter a valid email address, such as name@example.com."
    return error["msg"].removeprefix("Value error, ")


def add_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(RequestValidationError)
    def invalid_request(_: Request, exc: RequestValidationError):
        fields = {}
        for error in exc.errors():
            name = str(error["loc"][-1]) if error["loc"] else "form"
            fields.setdefault(name, friendly(error))
        return JSONResponse(
            {"detail": "Please check the highlighted fields.", "fields": fields}, 422
        )

    @app.exception_handler(FieldError)
    def invalid_field(_: Request, exc: FieldError):
        return JSONResponse({"detail": exc.message, "fields": {exc.field: exc.message}}, exc.status)

    @app.exception_handler(Exception)
    def unexpected(request: Request, exc: Exception):
        log.exception("Unhandled error on %s %s", request.method, request.url.path, exc_info=exc)
        return JSONResponse({"detail": "Something went wrong on the server."}, 500)
