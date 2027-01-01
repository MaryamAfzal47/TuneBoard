import pytest

from app.config import settings
from tests.conftest import CSV


def stored_files():
    return list(settings.storage_dir.rglob("*.csv"))


def test_add_view_edit_delete(client, sara, upload):
    before = len(stored_files())
    created = upload(sara).json()
    assert (created["row_count"], created["column_count"], created["missing_total"]) == (60, 4, 30)
    types = {c["name"]: c["type"] for c in created["columns"]}
    assert types == {"hours": "number", "city": "text", "marks": "number", "passed": "text"}
    url = f"/api/datasets/{created['id']}"

    preview = client.get(f"{url}/preview", headers=sara).json()
    assert preview["rows"][0] == ["0", None, "0.25", "no"] and len(preview["rows"]) == 20

    body = {"name": "Renamed", "category": "other", "description": "New"}
    assert client.put(url, headers=sara, json=body).json()["name"] == "Renamed"
    assert client.get(url, headers=sara).json()["category"] == "other"

    assert client.delete(url, headers=sara).status_code == 204
    assert client.get(url, headers=sara).status_code == 404
    assert len(stored_files()) == before


def test_other_users_get_404(client, sara, bilal, upload):
    url = f"/api/datasets/{upload(sara).json()['id']}"
    body = {"name": "Mine now", "category": "other"}
    assert client.get(url, headers=bilal).status_code == 404
    assert client.get(f"{url}/preview", headers=bilal).status_code == 404
    assert client.put(url, headers=bilal, json=body).status_code == 404
    assert client.delete(url, headers=bilal).status_code == 404
    assert client.get("/api/datasets", headers=bilal).json()["total"] == 0
    assert client.get(url, headers=sara).json()["name"] == "Marks"


@pytest.mark.parametrize(
    ("filename", "content", "message"),
    [
        ("marks.txt", CSV, "Only .csv"),
        ("marks.csv", b"", "empty"),
        ("marks.csv", b"a,b\n1,2\n", "at least 20 rows"),
        ("marks.csv", b"only\n" + b"1\n" * 30, "at least 2 columns"),
        ("marks.csv", b"1,2\n" * 30, "name for every column"),
        ("marks.csv", b"a,b\n" + b"1,2\n" * 20 + b"1,2,3,4\n", "could not be read"),
        ("photo.csv", b"PK\x03\x04\x00\x00" * 50, "not a text file"),
        ("marks.csv", CSV + b"x" * 5 * 1024 * 1024, "5 MB limit"),
    ],
)
def test_bad_files_are_refused(sara, upload, filename, content, message):
    before = len(stored_files())
    response = upload(sara, filename=filename, content=content)
    assert response.status_code in (413, 422)
    assert message in response.json()["fields"]["file"]
    assert len(stored_files()) == before


def test_form_fields_are_checked(sara, upload):
    response = upload(sara, name="", category="cars")
    assert set(response.json()["fields"]) == {"name", "category"}


def test_search_and_filters(client, sara, upload):
    upload(sara, name="House prices", category="housing")
    upload(sara, name="100% clean", category="health", content=b"a,b\n" + b"1,2\n" * 25)

    def names(**params):
        items = client.get("/api/datasets", headers=sara, params=params).json()["items"]
        return [item["name"] for item in items]

    assert names(q="HOUSE") == ["House prices"]
    assert names(q="%") == ["100% clean"]
    assert names(category="health") == ["100% clean"]
    assert names(missing="yes") == ["House prices"]
    assert names(q="house", category="health") == []
    assert names(sort="name") == ["100% clean", "House prices"]
    page = client.get("/api/datasets", headers=sara, params={"page_size": 1, "page": 2}).json()
    assert page["total"] == 2 and len(page["items"]) == 1
