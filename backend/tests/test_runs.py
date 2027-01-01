import pytest


@pytest.fixture
def experiment(sara, make_experiment):
    return make_experiment(sara).json()


@pytest.fixture
def add_run(client, sara, experiment):
    def send(headers=sara, **changes):
        body = {
            "experiment_id": experiment["id"],
            "name": "K = 3",
            "algorithm": "knn",
            "hyperparams": {"n_neighbors": 3},
            **changes,
        }
        return client.post("/api/runs", headers=headers, json=body)

    return send


def test_add_view_edit_delete(client, sara, experiment, add_run):
    created = add_run().json()
    assert created["hyperparams"] == {"n_neighbors": 3, "weights": "uniform"}
    url = f"/api/runs/{created['id']}"
    body = {
        "name": "Tree",
        "algorithm": "decision_tree",
        "hyperparams": {"max_depth": None},
        "status": "ready",
    }
    assert client.put(url, headers=sara, json=body).status_code == 200
    saved = client.get(url, headers=sara).json()
    assert saved["hyperparams"] == {"max_depth": None, "min_samples_split": 2}
    count = client.get(f"/api/experiments/{experiment['id']}", headers=sara).json()["run_count"]
    assert count == 1
    assert client.delete(url, headers=sara).status_code == 204
    assert client.get(url, headers=sara).status_code == 404


def test_other_users_get_404(client, bilal, add_run):
    url = f"/api/runs/{add_run().json()['id']}"
    body = {"name": "Stolen", "algorithm": "knn"}
    assert client.get(url, headers=bilal).status_code == 404
    assert client.put(url, headers=bilal, json=body).status_code == 404
    assert client.delete(url, headers=bilal).status_code == 404
    assert client.get("/api/runs", headers=bilal).json()["total"] == 0
    assert "experiment_id" in add_run(headers=bilal).json()["fields"]


@pytest.mark.parametrize(
    ("changes", "field"),
    [
        ({"name": " "}, "name"),
        ({"algorithm": "linear_regression", "hyperparams": {}}, "algorithm"),
        ({"algorithm": "magic"}, "algorithm"),
        ({"hyperparams": {"n_neighbors": 51}}, "n_neighbors"),
        ({"hyperparams": {"n_neighbors": 2.5}}, "n_neighbors"),
        ({"hyperparams": {"n_neighbors": "3"}}, "n_neighbors"),
        ({"hyperparams": {"n_neighbors": None}}, "n_neighbors"),
        ({"hyperparams": {"weights": "heavy"}}, "weights"),
        ({"hyperparams": {"max_depth": 3}}, "max_depth"),
    ],
)
def test_wrong_input(add_run, changes, field):
    response = add_run(**changes)
    assert response.status_code == 422 and field in response.json()["fields"]


def test_free_plan_allows_six(add_run):
    assert [add_run().status_code for _ in range(7)] == [201] * 6 + [409]


def test_task_cannot_change_under_a_configuration(client, sara, experiment, add_run):
    add_run(algorithm="logistic_regression", hyperparams={})
    body = {
        "name": "x2",
        "dataset_id": experiment["dataset"]["id"],
        "task_type": "regression",
        "target_column": "marks",
        "test_size": 0.2,
    }
    response = client.put(f"/api/experiments/{experiment['id']}", headers=sara, json=body)
    assert response.status_code == 422 and "task_type" in response.json()["fields"]


def test_search_and_filters(client, sara, add_run):
    add_run(name="Near", status="ready")
    add_run(name="Tall tree", algorithm="decision_tree", hyperparams={})

    def names(**params):
        items = client.get("/api/runs", headers=sara, params=params).json()["items"]
        return [item["name"] for item in items]

    assert names(q="tree") == ["Tall tree"]
    assert names(algorithm="knn") == ["Near"]
    assert names(status="draft") == ["Tall tree"]
