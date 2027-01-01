"""Fills the database with demo records.

    python -m app.seed            add the demo records
    python -m app.seed --reset    delete the demo accounts and add them again

Only the demo accounts listed in USERS are ever touched.
"""

import sys
from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth.security import hash_password
from app.database import SessionLocal
from app.models import ActivityLog, Plan, User
from app.models.mixins import utcnow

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


def remove_demo_accounts(db: Session) -> None:
    emails = [email for _, email, _, _ in USERS]
    for user in db.scalars(select(User).where(User.email.in_(emails))):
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
        db.commit()
    print(f"Added {len(users)} demo accounts and their records.")
    print(f"Log in as sara@example.com or admin@example.com with password {DEMO_PASSWORD}")


if __name__ == "__main__":
    main()
