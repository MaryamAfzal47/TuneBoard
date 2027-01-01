"""Demo records. The CSV rows are generated, so they describe no real person."""

import numpy as np
import pandas as pd

# file key, owner, name, category, description
DATASETS = [
    (
        "student_marks",
        "sara",
        "Student final marks",
        "education",
        "Study hours, attendance and past marks of one semester.",
    ),
    (
        "house_prices",
        "sara",
        "Lahore house prices",
        "housing",
        "Area, rooms and age of houses with the asking price in lakh.",
    ),
    (
        "diabetes_screening",
        "sara",
        "Diabetes screening",
        "health",
        "Clinic measurements with the screening result. Some readings are missing.",
    ),
    (
        "telecom_churn",
        "sara",
        "Telecom customer churn",
        "business",
        "Monthly usage of mobile customers and whether they left.",
    ),
    (
        "iris_flowers",
        "sara",
        "Iris flowers",
        "science",
        "Petal and sepal sizes of three iris species.",
    ),
    (
        "loan_approval",
        "bilal",
        "Loan approvals",
        "business",
        "Income, credit score and the bank's decision.",
    ),
    (
        "heart_checkup",
        "bilal",
        "Heart check-up results",
        "health",
        "Blood pressure, cholesterol and heart disease result.",
    ),
    (
        "flat_rents",
        "bilal",
        "Islamabad flat rents",
        "housing",
        "Monthly rent of flats by sector and size.",
    ),
    (
        "course_dropout",
        "hina",
        "Online course dropout",
        "education",
        "Weekly activity of learners and whether they finished.",
    ),
    ("air_quality", "usman", "City air quality", "science", "Hourly weather readings with PM2.5."),
    (
        "store_sales",
        "zainab",
        "Grocery store sales",
        "business",
        "Daily sales with promotions and holidays.",
    ),
    (
        "crop_yield",
        "hamza",
        "Wheat crop yield",
        "science",
        "Rainfall, fertiliser and yield per acre.",
    ),
    (
        "bike_rentals",
        "fatima",
        "Campus bike rentals",
        "other",
        "Bikes rented per day with the weather.",
    ),
]

# key, dataset, name, task, target, test size, status, days ago, notes
EXPERIMENTS = [
    (
        "marks_reg",
        "student_marks",
        "Predict final marks",
        "regression",
        "final_marks",
        0.2,
        "ready",
        18,
        "Compare a simple line with tree models.",
    ),
    (
        "marks_pass",
        "student_marks",
        "Pass or fail",
        "classification",
        "passed",
        0.25,
        "ready",
        15,
        "Useful for warning students early.",
    ),
    (
        "house_base",
        "house_prices",
        "House price baseline",
        "regression",
        "price_lakh",
        0.2,
        "ready",
        13,
        "Linear model first, then forests.",
    ),
    (
        "house_split",
        "house_prices",
        "House price with a larger test set",
        "regression",
        "price_lakh",
        0.3,
        "draft",
        10,
        "",
    ),
    (
        "diabetes",
        "diabetes_screening",
        "Diabetes risk",
        "classification",
        "diabetic",
        0.2,
        "ready",
        8,
        "Recall matters most here: missing a patient is costly.",
    ),
    (
        "churn",
        "telecom_churn",
        "Who will leave next month",
        "classification",
        "churned",
        0.2,
        "draft",
        5,
        "Check if contract type is enough on its own.",
    ),
    (
        "iris_knn",
        "iris_flowers",
        "Iris species with KNN",
        "classification",
        "species",
        0.3,
        "ready",
        3,
        "Small and quick. Good for the demo.",
    ),
    (
        "iris_old",
        "iris_flowers",
        "Iris first try",
        "classification",
        "species",
        0.2,
        "archived",
        16,
        "Replaced by the KNN version.",
    ),
    (
        "loan",
        "loan_approval",
        "Loan decision model",
        "classification",
        "approved",
        0.2,
        "ready",
        12,
        "",
    ),
    (
        "heart",
        "heart_checkup",
        "Heart disease screening",
        "classification",
        "heart_disease",
        0.25,
        "ready",
        9,
        "Scale the columns before KNN.",
    ),
    ("rent", "flat_rents", "Rent estimator", "regression", "rent_thousand", 0.2, "draft", 6, ""),
    (
        "dropout",
        "course_dropout",
        "Dropout early warning",
        "classification",
        "dropped_out",
        0.2,
        "ready",
        7,
        "Use the first four weeks only.",
    ),
    ("air", "air_quality", "PM2.5 forecast", "regression", "pm25", 0.2, "draft", 4, ""),
    (
        "sales",
        "store_sales",
        "Daily sales forecast",
        "regression",
        "sales_thousand",
        0.2,
        "ready",
        2,
        "Holidays are the hard part.",
    ),
]

# experiment, name, algorithm, hyperparameters, status
RUNS = [
    ("marks_reg", "Straight line", "linear_regression", {}, "ready"),
    ("marks_reg", "Shallow tree", "decision_tree", {"max_depth": 4}, "ready"),
    ("marks_reg", "Forest of 100", "random_forest", {"n_estimators": 100}, "ready"),
    ("marks_pass", "Logistic default", "logistic_regression", {}, "ready"),
    ("marks_pass", "KNN with 7 neighbours", "knn", {"n_neighbors": 7}, "ready"),
    ("marks_pass", "Tree with depth 6", "decision_tree", {"max_depth": 6}, "draft"),
    ("house_base", "Linear baseline", "linear_regression", {}, "ready"),
    (
        "house_base",
        "Forest of 200",
        "random_forest",
        {"n_estimators": 200, "max_depth": 12},
        "ready",
    ),
    ("house_base", "KNN by distance", "knn", {"n_neighbors": 9, "weights": "distance"}, "draft"),
    ("house_split", "Forest of 300", "random_forest", {"n_estimators": 300}, "draft"),
    ("diabetes", "Logistic, strong penalty", "logistic_regression", {"C": 0.1}, "ready"),
    ("diabetes", "Logistic, weak penalty", "logistic_regression", {"C": 10}, "ready"),
    ("diabetes", "Forest of 150", "random_forest", {"n_estimators": 150, "max_depth": 8}, "ready"),
    (
        "diabetes",
        "Tree with depth 5",
        "decision_tree",
        {"max_depth": 5, "min_samples_split": 10},
        "draft",
    ),
    ("churn", "Forest of 100", "random_forest", {}, "draft"),
    ("iris_knn", "K = 3", "knn", {"n_neighbors": 3}, "ready"),
    ("iris_knn", "K = 5", "knn", {"n_neighbors": 5}, "ready"),
    ("iris_knn", "K = 11", "knn", {"n_neighbors": 11}, "ready"),
    ("iris_old", "Single tree", "decision_tree", {}, "draft"),
    ("loan", "Logistic default", "logistic_regression", {}, "ready"),
    ("loan", "Forest of 250", "random_forest", {"n_estimators": 250}, "ready"),
    ("heart", "KNN with 15 neighbours", "knn", {"n_neighbors": 15}, "ready"),
    ("heart", "Tree with depth 3", "decision_tree", {"max_depth": 3}, "ready"),
    ("rent", "Linear baseline", "linear_regression", {}, "draft"),
    ("dropout", "Forest of 120", "random_forest", {"n_estimators": 120}, "ready"),
    ("air", "Tree with depth 10", "decision_tree", {"max_depth": 10}, "draft"),
    ("sales", "Forest of 180", "random_forest", {"n_estimators": 180}, "ready"),
]


def make_csv(key: str) -> bytes:
    """Rows for one dataset. The same key always gives the same file."""
    rng = np.random.default_rng([ord(letter) for letter in key])
    frame: pd.DataFrame = BUILDERS[key](rng)
    return frame.to_csv(index=False).encode()


def yes_no(mask) -> np.ndarray:
    return np.where(mask, "yes", "no")


def student_marks(rng, n=240):
    hours, attendance = rng.uniform(0, 30, n).round(1), rng.integers(45, 101, n)
    midterm = rng.normal(62, 14, n).clip(10, 100).round()
    final = (
        (8 + hours * 0.9 + attendance * 0.25 + midterm * 0.4 + rng.normal(0, 5, n))
        .clip(0, 100)
        .round()
    )
    return pd.DataFrame(
        {
            "study_hours": hours,
            "attendance": attendance,
            "midterm_marks": midterm,
            "assignments_done": rng.integers(2, 11, n),
            "final_marks": final,
            "passed": yes_no(final >= 50),
        }
    )


def house_prices(rng, n=320):
    marla, beds, age = (
        rng.choice([3, 5, 7, 10, 20], n),
        rng.integers(2, 8, n),
        rng.integers(0, 35, n),
    )
    area = rng.choice(["DHA", "Johar Town", "Model Town", "Wapda Town", "Bahria Town"], n)
    price = (
        (marla * 22 + beds * 9 - age * 1.5 + (area == "DHA") * 90 + rng.normal(0, 18, n))
        .clip(35)
        .round(1)
    )
    return pd.DataFrame(
        {"area": area, "size_marla": marla, "bedrooms": beds, "age_years": age, "price_lakh": price}
    )


def diabetes_screening(rng, n=400):
    glucose, bmi, age = (
        rng.normal(122, 30, n).clip(60, 220).round(),
        rng.normal(28, 6, n).clip(15, 50).round(1),
        rng.integers(21, 80, n),
    )
    sick = glucose * 0.03 + bmi * 0.06 + age * 0.02 + rng.normal(0, 0.8, n) > 7
    glucose[rng.random(n) < 0.05], bmi[rng.random(n) < 0.04] = np.nan, np.nan
    return pd.DataFrame(
        {
            "glucose": glucose,
            "bmi": bmi,
            "age": age,
            "pregnancies": rng.integers(0, 9, n),
            "diabetic": yes_no(sick),
        }
    )


def telecom_churn(rng, n=500):
    contract, months = rng.choice(["monthly", "yearly"], n, p=[0.65, 0.35]), rng.integers(1, 72, n)
    calls = rng.poisson(2, n)
    left = (contract == "monthly") * 1.4 - months * 0.03 + calls * 0.35 + rng.normal(
        0, 0.8, n
    ) > 1.2
    return pd.DataFrame(
        {
            "contract": contract,
            "months_active": months,
            "monthly_bill": rng.normal(1450, 420, n).clip(300).round(),
            "support_calls": calls,
            "churned": yes_no(left),
        }
    )


def iris_flowers(rng, n=50):
    centres = {
        "setosa": (5.0, 3.4, 1.5, 0.2),
        "versicolor": (5.9, 2.8, 4.3, 1.3),
        "virginica": (6.6, 3.0, 5.6, 2.0),
    }
    parts = [
        pd.DataFrame(
            rng.normal(c, (0.4, 0.3, 0.3, 0.15), (n, 4)).clip(0.1).round(1),
            columns=["sepal_length", "sepal_width", "petal_length", "petal_width"],
        ).assign(species=name)
        for name, c in centres.items()
    ]
    return pd.concat(parts)


def loan_approval(rng, n=360):
    income, score, loan = (
        rng.normal(95, 35, n).clip(25).round(),
        rng.integers(350, 850, n),
        rng.integers(100, 3000, n),
    )
    return pd.DataFrame(
        {
            "income_thousand": income,
            "credit_score": score,
            "loan_thousand": loan,
            "employed": yes_no(rng.random(n) < 0.8),
            "approved": yes_no(
                score / 100 + income / 40 - loan / 900 + rng.normal(0, 0.9, n) > 6.5
            ),
        }
    )


def heart_checkup(rng, n=300):
    age, pressure, chol = (
        rng.integers(29, 78, n),
        rng.normal(132, 17, n).round(),
        rng.normal(245, 50, n).round(),
    )
    sick = age * 0.05 + pressure * 0.02 + chol * 0.006 + rng.normal(0, 0.9, n) > 7
    chol[rng.random(n) < 0.03] = np.nan
    return pd.DataFrame(
        {
            "age": age,
            "blood_pressure": pressure,
            "cholesterol": chol,
            "max_heart_rate": rng.normal(150, 22, n).round(),
            "heart_disease": yes_no(sick),
        }
    )


def flat_rents(rng, n=220):
    sector, size = rng.choice(["F-10", "G-11", "E-11", "I-8"], n), rng.integers(500, 2600, n)
    return pd.DataFrame(
        {
            "sector": sector,
            "size_sqft": size,
            "furnished": yes_no(rng.random(n) < 0.4),
            "rent_thousand": (size * 0.06 + (sector == "F-10") * 40 + rng.normal(15, 9, n))
            .clip(20)
            .round(),
        }
    )


def course_dropout(rng, n=380):
    videos, quizzes = rng.integers(0, 40, n), rng.integers(0, 9, n)
    return pd.DataFrame(
        {
            "videos_watched": videos,
            "quizzes_taken": quizzes,
            "forum_posts": rng.poisson(1.5, n),
            "dropped_out": yes_no(videos * 0.08 + quizzes * 0.3 + rng.normal(0, 0.8, n) < 2.2),
        }
    )


def air_quality(rng, n=700):
    temp, wind, humidity = (
        rng.normal(24, 8, n).round(1),
        rng.gamma(2, 2, n).round(1),
        rng.integers(20, 95, n),
    )
    pm = (150 - temp * 2 - wind * 6 + humidity * 0.5 + rng.normal(0, 18, n)).clip(5).round()
    wind[rng.random(n) < 0.02] = np.nan
    return pd.DataFrame({"temperature": temp, "wind_speed": wind, "humidity": humidity, "pm25": pm})


def store_sales(rng, n=365):
    days = pd.date_range("2025-01-01", periods=n)
    promo, holiday = rng.random(n) < 0.25, rng.random(n) < 0.05
    sales = 180 + promo * 45 - holiday * 70 + (days.dayofweek >= 5) * 60 + rng.normal(0, 15, n)
    return pd.DataFrame(
        {
            "date": days.date,
            "weekday": days.day_name(),
            "promotion": yes_no(promo),
            "holiday": yes_no(holiday),
            "sales_thousand": sales.round(1),
        }
    )


def crop_yield(rng, n=260):
    rain, fert = rng.normal(310, 80, n).clip(80).round(), rng.integers(20, 160, n)
    return pd.DataFrame(
        {
            "rainfall_mm": rain,
            "fertiliser_kg": fert,
            "soil": rng.choice(["clay", "loam", "sandy"], n),
            "yield_maund": (12 + rain * 0.05 + fert * 0.11 + rng.normal(0, 3, n)).round(1),
        }
    )


def bike_rentals(rng, n=330):
    temp, rain = rng.normal(25, 7, n).round(1), rng.random(n) < 0.2
    return pd.DataFrame(
        {
            "temperature": temp,
            "raining": yes_no(rain),
            "weekend": yes_no(rng.random(n) < 0.28),
            "rentals": (60 + temp * 2 - rain * 45 + rng.normal(0, 12, n)).clip(0).round(),
        }
    )


BUILDERS = {
    builder.__name__: builder
    for builder in (
        student_marks,
        house_prices,
        diabetes_screening,
        telecom_churn,
        iris_flowers,
        loan_approval,
        heart_checkup,
        flat_rents,
        course_dropout,
        air_quality,
        store_sales,
        crop_yield,
        bike_rentals,
    )
}
