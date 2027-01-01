"""The algorithms a user may pick, and the allowed range of every hyperparameter.

Sprint 3 adds the scikit-learn model behind each entry.
"""

from app.errors import FieldError

BOTH = ["classification", "regression"]


def whole(label: str, default: int | None, low: int, high: int, optional: bool = False) -> dict:
    return {
        "label": label,
        "type": "int",
        "default": default,
        "min": low,
        "max": high,
        "optional": optional,
    }


def decimal(label: str, default: float, low: float, high: float) -> dict:
    return {
        "label": label,
        "type": "float",
        "default": default,
        "min": low,
        "max": high,
        "optional": False,
    }


def choice(label: str, default: str, options: list[str]) -> dict:
    return {
        "label": label,
        "type": "choice",
        "default": default,
        "options": options,
        "optional": False,
    }


ALGORITHMS: dict[str, dict] = {
    "decision_tree": {
        "label": "Decision Tree",
        "tasks": BOTH,
        "params": {
            "max_depth": whole("Max depth", None, 1, 50, optional=True),
            "min_samples_split": whole("Min samples to split", 2, 2, 100),
        },
    },
    "random_forest": {
        "label": "Random Forest",
        "tasks": BOTH,
        "params": {
            "n_estimators": whole("Number of trees", 100, 10, 500),
            "max_depth": whole("Max depth", None, 1, 50, optional=True),
        },
    },
    "knn": {
        "label": "K-Nearest Neighbours",
        "tasks": BOTH,
        "params": {
            "n_neighbors": whole("Neighbours (k)", 5, 1, 50),
            "weights": choice("Weights", "uniform", ["uniform", "distance"]),
        },
    },
    "logistic_regression": {
        "label": "Logistic Regression",
        "tasks": ["classification"],
        "params": {
            "C": decimal("Regularization (C)", 1.0, 0.001, 1000),
            "max_iter": whole("Max iterations", 200, 50, 5000),
        },
    },
    "linear_regression": {"label": "Linear Regression", "tasks": ["regression"], "params": {}},
}


def check_hyperparams(algorithm: str, given: dict) -> dict:
    """Return a full, valid set of hyperparameters or raise a FieldError."""
    specs = ALGORITHMS[algorithm]["params"]
    for name in given:
        if name not in specs:
            raise FieldError(
                name, f"{ALGORITHMS[algorithm]['label']} has no setting called {name}."
            )
    return {
        name: check_value(name, spec, given.get(name, spec["default"]))
        for name, spec in specs.items()
    }


def check_value(name: str, spec: dict, value):
    label = spec["label"]
    if value is None:
        if spec["optional"]:
            return None
        raise FieldError(name, f"{label} is required.")
    if spec["type"] == "choice":
        if value not in spec["options"]:
            raise FieldError(name, f"{label} must be one of: {', '.join(spec['options'])}.")
        return value
    is_number = isinstance(value, (int, float)) and not isinstance(value, bool)
    if not is_number or (spec["type"] == "int" and value != int(value)):
        kind = "a whole number" if spec["type"] == "int" else "a number"
        raise FieldError(name, f"{label} must be {kind}.")
    if not spec["min"] <= value <= spec["max"]:
        raise FieldError(name, f"{label} must be between {spec['min']} and {spec['max']}.")
    return int(value) if spec["type"] == "int" else float(value)
