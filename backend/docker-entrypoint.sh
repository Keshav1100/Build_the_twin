#!/bin/sh
set -eu
alembic upgrade head
fixtures=/app/demo-fixtures/testing_users.py
if [ "${DEMO_MODE:-false}" = "true" ] && [ -f "$fixtures" ]; then
  PYTHONPATH=/app python "$fixtures"
fi
exec uvicorn app.main:app --host 0.0.0.0 --port 8000 --no-access-log
