"""Fills the database with demo records.

    python -m app.seed            add the demo records
    python -m app.seed --reset    delete the demo accounts and add them again

Only the demo accounts listed in USERS are ever touched.
"""

import sys
from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app import csv_files
from app.auth.security import hash_password
from app.database import SessionLocal
from app.ml.algorithms import check_hyperparams
from app.models import ActivityLog, Dataset, Experiment, Plan, Run, User
from app.models.mixins import utcnow
from app.seed_data import DATASETS, EXPERIMENTS, RUNS, make_csv

DEMO_PASSWORD = "TuneBoard1"

# name, email, role, plan
USERS = [
    ("Ayesha Malik", "admin@example.com", "admin", "pro"),
    ("Sara Khan", "sara@example.com", "user", "free"),
    ("Bilal Ahmed", "bilal@example.com", "user", "pro"),
    ("Hina Raza", "hina@example.com", "user", "free"),
    ("Usman Tariq", "usman@example.com", "user", "free"),
    ("Zainab Ali", "zainab@example.com", "user", "free"),
    ("Hamza Sheikh", "hamza@example.com", "user", "pro"),
    ("Fatima Noor", "fatima@example.com", "user", "free"),
    ("Ali Hassan", "ali@example.com", "user", "free"),
    ("Mahnoor Iqbal", "mahnoor@example.com", "user", "free"),
    ("Omar Farooq", "omar@example.com", "user", "free"),
    ("Iqra Javed", "iqra@example.com", "user", "free"),
]


def add_users(db: Session) -> dict[str, User]:
    plans = {plan.code: plan for plan in db.scalars(select(Plan))}
    password_hash = hash_password(DEMO_PASSWORD)
    users = {}
    for number, (name, email, role, plan) in enumerate(USERS):
        joined = utcnow() - timedelta(days=40 - number)
        user = User(
            name=name,
            email=email,
            role=role,
            plan=plans[plan],
            created_at=joined,
            password_hash=password_hash,
            settings={"default_test_size": 0.2},
        )
        db.add(user)
        db.flush()
        add_activity(db, user, "account.created", joined)
        users[email.split("@")[0]] = user
    return users


def add_activity(db: Session, user: User, action: str, when, **details) -> None:
    db.add(ActivityLog(user_id=user.id, action=action, details=details, created_at=when))


def add_datasets(db: Session, users: dict[str, User]) -> dict[str, Dataset]:
    datasets = {}
    for number, (key, owner, name, category, description) in enumerate(DATASETS):
        content = make_csv(key)
        frame = csv_files.parse_csv(f"{key}.csv", content)
        columns = csv_files.describe_columns(frame)
        when = utcnow() - timedelta(days=26 - number * 2, hours=number)
        dataset = Dataset(
            user_id=users[owner].id,
            name=name,
            category=category,
            description=description,
            original_filename=f"{key}.csv",
            file_path=csv_files.save_file(users[owner].id, content),
            size_bytes=len(content),
            row_count=len(frame),
            column_count=len(columns),
            columns=columns,
            missing_total=sum(c["missing"] for c in columns),
            created_at=when,
            updated_at=when,
        )
        db.add(dataset)
        add_activity(db, users[owner], "dataset.created", when, name=name)
        datasets[key] = dataset
    db.flush()
    return datasets


def add_experiments(db: Session, datasets: dict[str, Dataset]) -> dict[str, Experiment]:
    experiments = {}
    for key, dataset_key, name, task, target, test_size, status, days_ago, notes in EXPERIMENTS:
        dataset = datasets[dataset_key]
        when = utcnow() - timedelta(days=days_ago, hours=3)
        experiment = Experiment(
            user_id=dataset.user_id,
            dataset=dataset,
            name=name,
            notes=notes,
            task_type=task,
            target_column=target,
            test_size=test_size,
            status=status,
            created_at=when,
            updated_at=when,
        )
        db.add(experiment)
        add_activity(db, db.get(User, dataset.user_id), "experiment.created", when, name=name)
        experiments[key] = experiment
    db.flush()
    return experiments


def add_runs(db: Session, experiments: dict[str, Experiment]) -> None:
    for experiment_key, name, algorithm, hyperparams, status in RUNS:
        experiment = experiments[experiment_key]
        when = experiment.created_at + timedelta(hours=1)
        db.add(
            Run(
                experiment=experiment,
                name=name,
                algorithm=algorithm,
                status=status,
                hyperparams=check_hyperparams(algorithm, hyperparams),
                created_at=when,
                updated_at=when,
            )
        )
        add_activity(db, db.get(User, experiment.user_id), "run.created", when, name=name)


def remove_demo_accounts(db: Session) -> None:
    emails = [email for _, email, _, _ in USERS]
    for user in db.scalars(select(User).where(User.email.in_(emails))):
        for path in db.scalars(select(Dataset.file_path).where(Dataset.user_id == user.id)):
            csv_files.delete_file(path)
        db.delete(user)
    db.flush()


def main() -> None:
    with SessionLocal() as db:
        if "--reset" in sys.argv:
            remove_demo_accounts(db)
        elif db.scalar(select(User).where(User.email == USERS[0][1])):
            print("The demo records are already here. Use --reset to start them again.")
            return
        users = add_users(db)
        datasets = add_datasets(db, users)
        experiments = add_experiments(db, datasets)
        add_runs(db, experiments)
        db.commit()
    print(f"Added {len(users)} demo accounts and their records.")
    print(f"Log in as sara@example.com or admin@example.com with password {DEMO_PASSWORD}")


if __name__ == "__main__":
    main()
