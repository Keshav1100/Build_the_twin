from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError

from app.api import customer_master, health, identity_resolution, kyc, onboarding, staff
from app.core.config import PREFIX

app = FastAPI(title="MIRAI · Customer & KYC", version="0.1.0")
app.include_router(health.router, prefix=PREFIX)


for module in (staff, customer_master, identity_resolution, kyc, onboarding):
    app.include_router(module.router, prefix=PREFIX)


@app.exception_handler(IntegrityError)
async def conflict(request, exc):
    return JSONResponse({"detail": "Duplicate or inconsistent record"}, status_code=409)


@app.exception_handler(RequestValidationError)
async def invalid(request, exc):
    return JSONResponse(
        {"detail": "Check the required fields and simulated references"}, status_code=422
    )
