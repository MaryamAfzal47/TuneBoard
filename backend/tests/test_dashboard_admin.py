def test_dashboard_counts_only_own_records(client, sara, bilal, make_experiment, upload):
    experiment = make_experiment(sara, status="ready").json()
    body = {
        "experiment_id": experiment["id"],
        "name": "K = 3",
        "algorithm": "knn",
        "status": "ready",
    }
    client.post("/api/runs", headers=sara, json=body)
    upload(bilal)

    data = client.get("/api/dashboard/summary", headers=sara).json()
    assert (
        data["datasets"],
        data["rows_stored"],
        data["experiments"],
        data["experiments_ready"],
    ) == (1, 60, 1, 1)
    assert (data["runs"], data["runs_ready"]) == (1, 1)
    assert {c["key"]: c["count"] for c in data["runs_by_algorithm"]}["knn"] == 1
    assert client.get("/api/dashboard/summary", headers=bilal).json()["experiments"] == 0

    actions = [a["action"] for a in client.get("/api/dashboard/activity", headers=sara).json()]
    assert actions == ["run.created", "experiment.created", "dataset.created", "account.created"]


def test_admin_pages_are_for_admins(client, sara):
    assert client.get("/api/admin/users", headers=sara).status_code == 403
    assert client.get("/api/admin/totals", headers=sara).status_code == 403
    body = {"role": "admin", "plan": "pro"}
    assert client.put("/api/admin/users/1", headers=sara, json=body).status_code == 403


def test_admin_manages_users_but_not_their_data(client, signup, sara, upload):
    dataset = upload(sara).json()
    admin = signup("Boss", role="admin")
    found = client.get("/api/admin/users", headers=admin, params={"q": "sara"}).json()["items"]
    assert [(u["name"], u["dataset_count"]) for u in found] == [("Sara", 1)]
    assert (
        client.get("/api/admin/users", headers=admin, params={"role": "admin"}).json()["total"] == 1
    )

    url = f"/api/admin/users/{found[0]['id']}"
    assert client.put(url, headers=admin, json={"role": "user", "plan": "pro"}).status_code == 200
    assert client.get("/api/auth/me", headers=sara).json()["plan"]["code"] == "pro"
    assert (
        client.get("/api/admin/users", headers=admin, params={"plan": "pro"}).json()["total"] == 1
    )

    me = client.get("/api/auth/me", headers=admin).json()
    own = client.put(
        f"/api/admin/users/{me['id']}", headers=admin, json={"role": "user", "plan": "pro"}
    )
    assert own.status_code == 422
    assert client.get("/api/admin/totals", headers=admin).json()["datasets"] == 1
    assert client.get(f"/api/datasets/{dataset['id']}", headers=admin).status_code == 404
