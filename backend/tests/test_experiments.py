import pytest


def test_add_view_edit_delete(client, sara, make_experiment):
    created = make_experiment(sara).json()
    assert created["status"] == "draft" and created["dataset"]["name"] == "Marks"
    url = f"/api/experiments/{created['id']}"
    body = {
        "name": "Marks",
        "dataset_id": created["dataset"]["id"],
        "task_type": "regression",
        "target_column": "marks",
        "test_size": 0.3,
        "status": "ready",
        "notes": "x",
    }
    assert client.put(url, headers=sara, json=body).status_code == 200
    saved = client.get(url, headers=sara).json()
    assert (saved["task_type"], saved["target_column"], saved["status"]) == (
        "regression",
        "marks",
        "ready",
    )
    assert client.delete(url, headers=sara).status_code == 204
    assert client.get(url, headers=sara).status_code == 404


def test_other_users_get_404(client, sara, bilal, make_experiment):
    created = make_experiment(sara).json()
    url = f"/api/experiments/{created['id']}"
    body = {
        "name": "Stolen",
        "dataset_id": created["dataset"]["id"],
        "task_type": "classification",
        "target_column": "passed",
        "test_size": 0.2,
    }
    assert client.get(url, headers=bilal).status_code == 404
    assert client.put(url, headers=bilal, json=body).status_code == 404
    assert client.delete(url, headers=bilal).status_code == 404
    # Nor can Bilal build on Sara's dataset.
    response = client.post("/api/experiments", headers=bilal, json=body)
    assert response.status_code == 422 and "dataset_id" in response.json()["fields"]


@pytest.mark.parametrize(
    ("changes", "field"),
    [
        ({"name": ""}, "name"),
        ({"target_column": "nope"}, "target_column"),
        ({"task_type": "regression"}, "target_column"),
        ({"target_column": "marks"}, "target_column"),
        ({"test_size": 0.9}, "test_size"),
        ({"status": "flying"}, "status"),
    ],
)
def test_wrong_input(sara, make_experiment, changes, field):
    response = make_experiment(sara, **changes)
    assert response.status_code == 422 and field in response.json()["fields"]


def test_deleting_a_dataset_deletes_its_experiments(client, sara, make_experiment):
    created = make_experiment(sara).json()
    url = f"/api/datasets/{created['dataset']['id']}"
    assert client.get(url, headers=sara).json()["experiment_count"] == 1
    client.delete(url, headers=sara)
    assert client.get(f"/api/experiments/{created['id']}", headers=sara).status_code == 404


def test_search_and_filters(client, sara, make_experiment, upload):
    first = upload(sara, name="School").json()["id"]
    make_experiment(sara, first, name="Alpha", status="ready")
    make_experiment(sara, first, name="Beta", task_type="regression", target_column="marks")

    def names(**params):
        items = client.get("/api/experiments", headers=sara, params=params).json()["items"]
        return sorted(item["name"] for item in items)

    assert names(q="alp") == ["Alpha"]
    assert names(q="school") == ["Alpha", "Beta"]
    assert names(status="ready") == ["Alpha"]
    assert names(task_type="regression") == ["Beta"]
    assert names(date_to="2020-01-01") == []
    assert names(date_from="2020-01-01") == ["Alpha", "Beta"]
    assert names(dataset_id=first + 1) == []
