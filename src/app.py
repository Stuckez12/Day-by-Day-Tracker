import logging
from contextlib import asynccontextmanager
from typing import Any, AsyncGenerator, cast

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi_pagination import add_pagination

from src.api import api
from src.core.app_settings import get_configurable_application_settings
from src.core.database.create_db import create_db
from src.core.database.restore_db import (
    application_is_configured_to_be_restored,
    run_restoration_task,
)
from src.core.database.seed_db import seed_db
from src.core.database.upgrade_db import upgrade_db
from src.core.redis import redis_lock
from src.settings import app_config
from src.tasks import backup_scheduler


@asynccontextmanager
async def _lifespan(_: FastAPI) -> AsyncGenerator[None]:
    with redis_lock(
        lock_name="application-startup-restoration-execution",
        timeout=app_config.DATABASE_RESTORATION_UNTIL_TIMEOUT,
    ):
        configurable_settings = get_configurable_application_settings()
        if application_is_configured_to_be_restored(configurable_settings):
            logging.warning("Application is being restored")

            restoration = run_restoration_task(configurable_settings)
            restoration_result = restoration.get(
                timeout=app_config.DATABASE_RESTORATION_UNTIL_TIMEOUT
            )

            detail: Any = restoration_result.get("detail", None)

            if restoration_result.get("detail", None) is None:
                raise SystemError("Restoration Task returned an invalid response")

            detail = cast(str, detail)

            if (
                not isinstance(detail, str)
                or detail != "Database restoration completed"
            ):
                raise SystemError("Unable to restore application to specified backup")

            logging.warning("Restoration successful")

    # Ensure on fresh start of the application, the
    # future backups have been correctly scheduled
    backup_scheduler.s().apply_async()

    yield


def create_app():
    app = FastAPI(
        title="Day by Day Tracker",
        description="A web application that records user inputs regarding their day rankings, activities and summaries.",
        version=app_config.APP_VERSION,
        root_path="/api",
        lifespan=_lifespan,
    )

    origins = ["*"]

    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["*"],
    )

    add_pagination(app)

    app.include_router(api, prefix="/v1")

    logging.info("DB Creation")
    create_db()

    if app_config.APP_ENV == "prod":
        logging.info("Production Environment Detected.")
        logging.info("Running Setup")

        upgrade_db()
        seed_db()

    @app.exception_handler(TypeError)
    @app.exception_handler(ValueError)
    def controlled_user_errors_exception(_: Request, exc: Exception) -> JSONResponse:
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content={"detail": str(exc)},
        )

    @app.exception_handler(Exception)
    def catch_all_exception(_: Request, exc: Exception) -> JSONResponse:
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"detail": "Internal Server Error", "exc": str(exc)},
        )

    return app
