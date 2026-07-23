from __future__ import annotations

import os
from typing import Any

from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.services.azure_connection import AzureConnectionService


router = APIRouter(prefix="/api/v1/azure", tags=["Azure Connection"])

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://cloudinsight:cloudinsight_dev@postgres:5432/cloudinsight",
)


class AzureAccountPayload(BaseModel):
    account: dict[str, Any]
    subscriptions: list[dict[str, Any]] = Field(default_factory=list)


@router.get("/status")
def azure_status() -> dict[str, Any]:
    return AzureConnectionService(DATABASE_URL).get_status()


@router.post("/synchronize")
def synchronize_azure(payload: AzureAccountPayload) -> dict[str, Any]:
    return AzureConnectionService(DATABASE_URL).synchronize(
        account=payload.account,
        subscriptions=payload.subscriptions,
    )
