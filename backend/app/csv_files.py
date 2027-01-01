"""Reads, checks and stores uploaded CSV files."""

import io
import uuid
from pathlib import Path

import pandas as pd
from pandas.api import types

from app.config import settings
from app.errors import FieldError

MIN_ROWS = 20
MAX_COLUMNS = 500


def fail(message: str) -> FieldError:
    return FieldError("file", message)


def read_csv(content: bytes) -> pd.DataFrame:
    for encoding in ("utf-8-sig", "latin-1"):  # Excel on Windows often saves latin-1.
        try:
            return pd.read_csv(io.BytesIO(content), encoding=encoding)
        except UnicodeDecodeError:
            continue
        except (ValueError, pd.errors.ParserError, pd.errors.EmptyDataError):
            break
    raise fail("This file could not be read as a CSV. Check that every row has the same columns.")


def parse_csv(filename: str, content: bytes) -> pd.DataFrame:
    if not filename.lower().endswith(".csv"):
        raise fail("Only .csv files can be uploaded.")
    if not content.strip():
        raise fail("This file is empty.")
    if b"\x00" in content:
        raise fail("This is not a text file. Export it as CSV and try again.")
    frame = read_csv(content)
    frame.columns = [str(name).strip() for name in frame.columns]
    if len(frame.columns) < 2:
        raise fail("The file needs at least 2 columns, separated by commas.")
    if len(frame.columns) > MAX_COLUMNS:
        raise fail(f"The file can have at most {MAX_COLUMNS} columns.")
    if any(name.startswith("Unnamed:") or is_number(name) for name in frame.columns):
        raise fail("The first row must hold a name for every column.")
    if frame.columns.has_duplicates:
        raise fail("Two columns have the same name. Every column needs its own name.")
    if max(len(name) for name in frame.columns) > 255:
        raise fail("A column name is too long. Use at most 255 characters.")
    if len(frame) < MIN_ROWS:
        raise fail(f"The file needs at least {MIN_ROWS} rows of data. It has {len(frame)}.")
    return frame


def is_number(text: str) -> bool:
    try:
        float(text)
        return True
    except ValueError:
        return False


def describe_columns(frame: pd.DataFrame) -> list[dict]:
    return [
        {
            "name": name,
            "type": "number"
            if types.is_numeric_dtype(frame[name]) and not types.is_bool_dtype(frame[name])
            else "text",
            "missing": int(frame[name].isna().sum()),
            "unique": int(frame[name].nunique()),
        }
        for name in frame.columns
    ]


def save_file(user_id: int, content: bytes) -> str:
    # The stored name is random: the user's own file name never becomes a path.
    relative = Path(str(user_id)) / f"{uuid.uuid4().hex}.csv"
    target = settings.storage_dir / relative
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(content)
    return relative.as_posix()


def delete_file(file_path: str) -> None:
    (settings.storage_dir / file_path).unlink(missing_ok=True)


def preview(file_path: str, limit: int = 20) -> dict:
    """The first rows, exactly as written in the file. Empty cells are None."""
    path = settings.storage_dir / file_path
    if not path.exists():
        raise FileNotFoundError(path)
    for encoding in ("utf-8-sig", "latin-1"):
        try:
            frame = pd.read_csv(path, nrows=limit, encoding=encoding, dtype=str)
            break
        except UnicodeDecodeError:
            continue
    rows = [
        [None if pd.isna(cell) else str(cell) for cell in row]
        for row in frame.itertuples(index=False, name=None)
    ]
    return {"columns": [str(name).strip() for name in frame.columns], "rows": rows}
