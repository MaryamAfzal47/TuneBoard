import pytest

from tests.conftest import PASSWORD


def test_register_login_and_me(client, sara):
    login = client.post("/api/auth/login", json={"email": "SARA@example.com", "password": PASSWORD})
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['token']}"}
    me = client.get("/api/auth/me", headers=headers).json()
    assert (me["name"], me["role"], me["plan"]["code"]) == ("Sara", "user", "free")
    assert "password_hash" not in me


def test_wrong_password_and_unknown_email_look_the_same(client, sara):
    wrong = client.post("/api/auth/login", json={"email": "sara@example.com", "password": "nope"})
    unknown = client.post("/api/auth/login", json={"email": "x@example.com", "password": "nope"})
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json()


@pytest.mark.parametrize(
    ("changes", "field", "message"),
    [
        ({"name": "  "}, "name", "required"),
        ({"email": "not-an-email"}, "email", "valid email"),
        ({"password": "short1"}, "password", "8 characters"),
        ({"password": "onlyletters"}, "password", "one number"),
    ],
)
def test_register_checks_input(client, changes, field, message):
    body = {"name": "Sara", "email": "sara@example.com", "password": PASSWORD, **changes}
    response = client.post("/api/auth/register", json=body)
    assert response.status_code == 422
    assert message in response.json()["fields"][field]


def test_email_is_used_once_and_role_cannot_be_chosen(client, sara):
    body = {"name": "Other", "email": "Sara@Example.com", "password": PASSWORD, "role": "admin"}
    assert client.post("/api/auth/register", json=body).status_code == 409
    body["email"] = "other@example.com"
    assert client.post("/api/auth/register", json=body).json()["user"]["role"] == "user"


@pytest.mark.parametrize("token", [None, "garbage"])
def test_private_routes_need_login(client, token):
    headers = {"Authorization": f"Bearer {token}"} if token else {}
    paths = [
        "/api/auth/me",
        "/api/datasets",
        "/api/experiments",
        "/api/runs",
        "/api/algorithms",
        "/api/dashboard/summary",
        "/api/dashboard/activity",
        "/api/admin/users",
        "/api/admin/totals",
    ]
    for path in paths:
        assert client.get(path, headers=headers).status_code == 401, path


def test_edit_profile_and_settings(client, sara, bilal):
    body = {"name": "Sara Khan", "email": "sara.khan@example.com"}
    assert client.put("/api/users/me", headers=sara, json=body).json()["name"] == "Sara Khan"
    taken = client.put("/api/users/me", headers=sara, json={**body, "email": "bilal@example.com"})
    assert taken.status_code == 409 and "email" in taken.json()["fields"]
    good = client.put("/api/users/me/settings", headers=sara, json={"default_test_size": 0.3})
    assert good.json()["settings"]["default_test_size"] == 0.3
    bad = client.put("/api/users/me/settings", headers=sara, json={"default_test_size": 0.9})
    assert bad.status_code == 422


def test_changing_password_logs_out_old_tokens(client, sara):
    body = {"current_password": "wrong", "new_password": "NewPassword2"}
    assert client.put("/api/auth/password", headers=sara, json=body).status_code == 422
    body["current_password"] = PASSWORD
    fresh = client.put("/api/auth/password", headers=sara, json=body).json()["token"]
    assert client.get("/api/auth/me", headers=sara).status_code == 401
    headers = {"Authorization": f"Bearer {fresh}"}
    assert client.get("/api/auth/me", headers=headers).status_code == 200
