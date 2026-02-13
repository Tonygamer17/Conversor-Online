from pathlib import Path
import logging
import time
import uuid

from fastapi import FastAPI
from fastapi import Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.core.logging_config import setup_logging
from app.database import init_db
from app.routes.conversions import router as conversion_router
from app.routes.health import router as health_router


def _ensure_storage_dirs() -> None:
    Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
    Path(settings.converted_dir).mkdir(parents=True, exist_ok=True)


def create_app() -> FastAPI:
    app = FastAPI(title=settings.app_name, version=settings.app_version)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_methods=["*"],
        allow_headers=["*"],
        allow_credentials=True,
    )

    @app.on_event("startup")
    def on_startup() -> None:
        setup_logging()
        _ensure_storage_dirs()
        init_db()
        logging.getLogger("app.startup").info("Backend iniciado com sucesso")

    @app.middleware("http")
    async def log_requests(request: Request, call_next):
        logger = logging.getLogger("app.request")
        request_id = str(uuid.uuid4())[:8]
        start = time.perf_counter()
        logger.info("[%s] Inicio %s %s", request_id, request.method, request.url.path)
        try:
            response = await call_next(request)
            elapsed_ms = round((time.perf_counter() - start) * 1000, 2)
            logger.info(
                "[%s] Fim %s %s status=%s tempo_ms=%s",
                request_id,
                request.method,
                request.url.path,
                response.status_code,
                elapsed_ms,
            )
            return response
        except Exception:
            elapsed_ms = round((time.perf_counter() - start) * 1000, 2)
            logger.exception(
                "[%s] Falha %s %s tempo_ms=%s",
                request_id,
                request.method,
                request.url.path,
                elapsed_ms,
            )
            return JSONResponse(status_code=500, content={"detail": "Erro interno no servidor"})

    app.include_router(health_router)
    app.include_router(conversion_router)
    return app


app = create_app()
