import os
import tempfile

# Set before the app is imported, so tests never touch the real database or files.
TEMP = tempfile.mkdtemp(prefix="tuneboard-tests-")
os.environ["DATABASE_URL"] = os.environ.get("TEST_DATABASE_URL", f"sqlite:///{TEMP}/test.db")
os.environ["JWT_SECRET"] = "test-secret-that-is-long-enough-for-tests"
os.environ["STORAGE_DIR"] = f"{TEMP}/storage"

import bcrypt
import pytest
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import delete

from alembic import command
from app.config import BACKEND_DIR
from app.database import SessionLocal
from app.main import app
from app.models import User

PASSWORD = "Password1"

# Hash at the lowest cost: real hashing is slow on purpose and only slows tests.
real_gensalt = bcrypt.gensalt
bcrypt.gensalt = lambda: real_gensalt(rounds=4)


@pytest.fixture(scope="session", autouse=True)
def database():
    config = Config(str(BACKEND_DIR / "alembic.ini"))
    command.upgrade(config, "head")
    yield
    command.downgrade(config, "base")


@pytest.fixture(autouse=True)
def clean_users():
    yield
    with SessionLocal() as db:
        db.execute(delete(User))  # Everything a user owns goes with them.
        db.commit()


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def signup(client):
    """Returns a function that registers someone and gives their request headers."""

    def register(name: str, role: str = "user") -> dict[str, str]:
        email = f"{name.lower()}@example.com"
        response = client.post(
            "/api/auth/register", json={"name": name, "email": email, "password": PASSWORD}
        )
        assert response.status_code == 201, response.text
        if role == "admin":
            with SessionLocal() as db:
                db.query(User).filter_by(email=email).one().role = "admin"
                db.commit()
        return {"Authorization": f"Bearer {response.json()['token']}"}

    return register


@pytest.fixture
def sara(signup):
    return signup("Sara")


@pytest.fixture
def bilal(signup):
    return signup("Bilal")


CSV = b"hours,city,marks,passed\n" + b"".join(
    f"{i},{'Lahore' if i % 2 else ''},{i * 1.5 + 0.25},{'yes' if i > 30 else 'no'}\n".encode()
    for i in range(60)
)


@pytest.fixture
def upload(client):
    def send(
        headers, name="Marks", category="education", content=CSV, filename="marks.csv", **extra
    ):
        return client.post(
            "/api/datasets",
            headers=headers,
            files={"file": (filename, content, "text/csv")},
            data={"name": name, "category": category, **extra},
        )

    return send


@pytest.fixture
def make_experiment(client, upload):
    def send(headers, dataset_id=None, **changes):
        body = {
            "name": "Pass or fail",
            "dataset_id": dataset_id or upload(headers).json()["id"],
            "task_type": "classification",
            "target_column": "passed",
            "test_size": 0.2,
            **changes,
        }
        return client.post("/api/experiments", headers=headers, json=body)

    return send
