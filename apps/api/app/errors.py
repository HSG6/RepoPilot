import logging

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.middleware.cors import CORSMiddleware

from app.config import settings
from app.github.client import GitHubAuthenticationError, GitHubNotFound, GitHubRateLimitError

logger = logging.getLogger("repopilot")


def install_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(RequestValidationError)
    async def validation_error(request: Request, exc: RequestValidationError) -> JSONResponse:
        fields: dict[str, list[str]] = {}
        for error in exc.errors():
            location = ".".join(
                str(item) for item in error.get("loc", []) if item not in {"body", "query"}
            )
            fields.setdefault(location or "request", []).append(error.get("msg", "Invalid value"))
        return JSONResponse(
            status_code=422,
            content={
                "error": {
                    "code": "validation_error",
                    "message": "Request validation failed.",
                    "field_errors": fields,
                }
            },
        )

    @app.exception_handler(HTTPException)
    async def http_error(request: Request, exc: HTTPException) -> JSONResponse:
        detail = exc.detail
        if isinstance(detail, dict):
            body = {"error": detail}
        else:
            body = {"error": {"code": f"http_{exc.status_code}", "message": str(detail)}}
        return JSONResponse(status_code=exc.status_code, content=body, headers=exc.headers)

    @app.exception_handler(GitHubNotFound)
    async def github_not_found(request: Request, exc: GitHubNotFound) -> JSONResponse:
        return JSONResponse(
            status_code=404,
            content={
                "error": {
                    "code": "github_resource_not_found",
                    "message": str(exc),
                }
            },
        )

    @app.exception_handler(GitHubAuthenticationError)
    async def github_authentication_error(
        request: Request, exc: GitHubAuthenticationError
    ) -> JSONResponse:
        return JSONResponse(
            status_code=401,
            content={
                "error": {
                    "code": "github_authorization_expired",
                    "message": str(exc),
                }
            },
        )

    @app.exception_handler(GitHubRateLimitError)
    async def github_rate_limit_error(request: Request, exc: GitHubRateLimitError) -> JSONResponse:
        headers = {"Retry-After": "60"}
        if exc.reset_at:
            headers["X-RateLimit-Reset"] = str(exc.reset_at)
        return JSONResponse(
            status_code=429,
            content={
                "error": {
                    "code": "github_rate_limit_exceeded",
                    "message": str(exc),
                }
            },
            headers=headers,
        )

    @app.exception_handler(Exception)
    async def unhandled_error(request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled request error", extra={"path": request.url.path})
        return JSONResponse(
            status_code=500,
            content={
                "error": {
                    "code": "internal_error",
                    "message": "An unexpected error occurred. Please try again.",
                }
            },
        )


def install_middleware(app: FastAPI) -> None:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "X-CSRF-Token", "X-Request-ID"],
        expose_headers=[
            "X-GitHub-RateLimit-Limit",
            "X-GitHub-RateLimit-Remaining",
            "X-GitHub-RateLimit-Reset",
        ],
    )
