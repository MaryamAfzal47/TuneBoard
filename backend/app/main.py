from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.errors import add_error_handlers
from app.routers import admin, auth, dashboard, datasets, experiments, runs, users

app = FastAPI(title="TuneBoard API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in settings.cors_origins.split(",")],
    allow_methods=["*"],
    allow_headers=["*"],
)
add_error_handlers(app)

api = APIRouter(prefix="/api")
api.include_router(auth.router)
api.include_router(users.router)
api.include_router(datasets.router)
api.include_router(experiments.router)
api.include_router(runs.router)
api.include_router(dashboard.router)
api.include_router(admin.router)


@api.get("/health", tags=["health"])
def health() -> dict[str, str]:
    return {"status": "ok"}


app.include_router(api)
