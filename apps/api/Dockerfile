FROM python:3.12-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

RUN groupadd --system repopilot \
    && useradd --system --gid repopilot --home-dir /app repopilot

COPY pyproject.toml README.md ./
COPY apps/api ./apps/api

RUN python -m pip install --no-cache-dir . \
    && mkdir -p /app/apps/api/alembic \
    && chown -R repopilot:repopilot /app

COPY alembic.ini ./alembic.ini
COPY apps/api/alembic ./apps/api/alembic
COPY apps/api/docker-entrypoint.sh /usr/local/bin/repopilot-entrypoint

RUN chmod 0555 /usr/local/bin/repopilot-entrypoint \
    && chown -R repopilot:repopilot /app

USER repopilot
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/v1/health', timeout=3)"

ENTRYPOINT ["repopilot-entrypoint"]
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers"]
