# TuneBoard

AI/ML experiment management platform demonstrating OS concepts: multiprocessing, pipes (IPC),
semaphores and mutex.

Users upload CSV datasets, plan experiments on them and choose the algorithms and settings to try.
Sprint 2 covers accounts and the core features. Model training, in separate OS processes, comes in
Sprint 3.

## Features

- **Accounts:** register, log in, stay logged in after a refresh, edit the profile, change the
  password. Private pages open the login page first.
- **Datasets:** upload a CSV, see its columns, missing values and first 20 rows, edit, delete.
  Search, and filter by category or missing values.
- **Experiments:** pick a dataset, a task and the column to predict. Search, and filter by dataset,
  task, status or date.
- **Configurations:** add algorithms with their hyperparameters to an experiment. Search, and filter
  by algorithm or status.
- **Dashboard:** totals, charts and recent activity, all counted from the database.
- **Admin:** search accounts and change their role and plan.

| Role | Can do |
| --- | --- |
| User | Everything above with their own records. Another user's record answers "not found". |
| Admin | The same, plus the Admin page. Admins see accounts and totals, not private datasets. |

## How to run it

You need [Python](https://www.python.org/downloads/) 3.11 to 3.13,
[Node.js](https://nodejs.org/) 20.19 or newer, and PostgreSQL 16 (or Docker). The commands are for
Windows PowerShell. On macOS or Linux, use `source .venv/bin/activate` and `cp` instead.

### 1. Database

With Docker, run this in the project folder:

```powershell
docker compose up -d
```

With PostgreSQL installed, create a user and a database, both named `tuneboard`, and put your
password in `DATABASE_URL` in step 2. With neither, use the SQLite line in `.env.example`.

### 2. Backend

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
copy .env.example .env
python -c "import secrets; print(secrets.token_hex(32))"
```

Open `backend\.env` and paste the printed text after `JWT_SECRET=`. Then create the tables, add the
demo records and start the server:

```powershell
alembic upgrade head
python -m app.seed
uvicorn app.main:app --reload
```

The API runs on http://localhost:8000, with its documentation on http://localhost:8000/docs.

### 3. Frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 and log in with a demo account:

| Email | Password | Role |
| --- | --- | --- |
| `sara@example.com` | `TuneBoard1` | User |
| `admin@example.com` | `TuneBoard1` | Admin |

These passwords are public. Do not run `python -m app.seed` on a server that is open to the internet.

### Tests

```powershell
cd backend
pytest
```

## Database

```text
plans 1───* users 1───* activity_log
            users 1───* datasets
                        datasets 1───* experiments
                                       experiments 1───* runs
```

| Table | Holds |
| --- | --- |
| `plans` | Free and Pro limits |
| `users` | Accounts, with role and plan |
| `activity_log` | What each user did |
| `datasets` | Uploaded CSV files and a summary of their columns |
| `experiments` | A dataset, a task and a target column |
| `runs` | One algorithm with its settings, inside an experiment |

Deleting a user, dataset or experiment also deletes what belongs to it.

## Tech

FastAPI, SQLAlchemy, Alembic and PostgreSQL in `backend/`. React, TypeScript, Vite, Tailwind CSS and
TanStack Query in `frontend/`.

## Who did what

Draft, to be confirmed by the group.

| Member | Owns |
| --- | --- |
| Maryam Afzal | Experiments, configurations |
| Amna | Datasets |
| Not assigned yet | Accounts, dashboard and admin |
