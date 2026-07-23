from app.api.governance_recommendations import router as governance_recommendations_router
from app.api.azure import router as azure_router
from datetime import datetime, timezone
from typing import Any
import json
import os

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import psycopg
from psycopg.rows import dict_row
import redis

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://cloudinsight:cloudinsight_dev@postgres:5432/cloudinsight",
)
REDIS_URL = os.getenv("REDIS_URL", "redis://redis:6379/0")

app = FastAPI(
    title="CloudInsight AI API",
    version="0.2.0",
    description="Sprint 1 complete Azure inventory API",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(azure_router)
app.include_router(governance_recommendations_router)


class SubscriptionIn(BaseModel):
    subscription_id: str
    name: str
    state: str = "Enabled"
    tenant_id: str | None = None


class ResourceGroupIn(BaseModel):
    resource_group_id: str
    subscription_id: str
    name: str
    location: str | None = None
    tags: dict[str, Any] = Field(default_factory=dict)


class ResourceIn(BaseModel):
    resource_id: str
    name: str
    resource_type: str
    subscription_id: str
    resource_group: str | None = None
    location: str | None = None
    kind: str | None = None
    sku: dict[str, Any] = Field(default_factory=dict)
    tags: dict[str, Any] = Field(default_factory=dict)
    properties: dict[str, Any] = Field(default_factory=dict)


class InventoryPayload(BaseModel):
    subscriptions: list[SubscriptionIn]
    resource_groups: list[ResourceGroupIn] = Field(default_factory=list)
    resources: list[ResourceIn]
    collected_at: datetime | None = None


def get_db():
    return psycopg.connect(DATABASE_URL, row_factory=dict_row)


@app.get("/")
def root() -> dict:
    return {
        "product": "CloudInsight AI",
        "version": "0.2.0",
        "status": "running",
        "sprint": "Sprint 1",
    }


@app.get("/health")
def health() -> dict:
    checks: dict[str, str] = {}
    try:
        with get_db() as conn:
            conn.execute("SELECT 1")
        checks["database"] = "healthy"
    except Exception as exc:
        checks["database"] = f"unhealthy: {exc.__class__.__name__}"

    try:
        client = redis.from_url(REDIS_URL, socket_connect_timeout=5)
        client.ping()
        checks["redis"] = "healthy"
    except Exception as exc:
        checks["redis"] = f"unhealthy: {exc.__class__.__name__}"

    status = "healthy" if all(v == "healthy" for v in checks.values()) else "degraded"
    return {
        "status": status,
        "checks": checks,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.post("/api/v1/inventory/import")
def import_inventory(payload: InventoryPayload) -> dict:
    collected_at = payload.collected_at or datetime.now(timezone.utc)
    started_at = datetime.now(timezone.utc)

    try:
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "INSERT INTO scan_runs (started_at, status) VALUES (%s, %s) RETURNING scan_id",
                    (started_at, "running"),
                )
                scan_id = cur.fetchone()["scan_id"]

                for item in payload.subscriptions:
                    cur.execute(
                        """
                        INSERT INTO subscriptions
                            (subscription_id, name, state, tenant_id, last_seen_at)
                        VALUES (%s, %s, %s, %s, %s)
                        ON CONFLICT (subscription_id) DO UPDATE SET
                            name = EXCLUDED.name,
                            state = EXCLUDED.state,
                            tenant_id = EXCLUDED.tenant_id,
                            last_seen_at = EXCLUDED.last_seen_at
                        """,
                        (
                            item.subscription_id,
                            item.name,
                            item.state,
                            item.tenant_id,
                            collected_at,
                        ),
                    )

                for item in payload.resource_groups:
                    cur.execute(
                        """
                        INSERT INTO resource_groups
                            (resource_group_id, subscription_id, name, location, tags, last_seen_at)
                        VALUES (%s, %s, %s, %s, %s::jsonb, %s)
                        ON CONFLICT (resource_group_id) DO UPDATE SET
                            subscription_id = EXCLUDED.subscription_id,
                            name = EXCLUDED.name,
                            location = EXCLUDED.location,
                            tags = EXCLUDED.tags,
                            last_seen_at = EXCLUDED.last_seen_at
                        """,
                        (
                            item.resource_group_id,
                            item.subscription_id,
                            item.name,
                            item.location,
                            json.dumps(item.tags),
                            collected_at,
                        ),
                    )

                for item in payload.resources:
                    cur.execute(
                        """
                        INSERT INTO azure_resources
                            (resource_id, name, resource_type, subscription_id,
                             resource_group, location, kind, sku, tags, properties,
                             first_seen_at, last_seen_at)
                        VALUES (%s,%s,%s,%s,%s,%s,%s,%s::jsonb,%s::jsonb,%s::jsonb,%s,%s)
                        ON CONFLICT (resource_id) DO UPDATE SET
                            name = EXCLUDED.name,
                            resource_type = EXCLUDED.resource_type,
                            subscription_id = EXCLUDED.subscription_id,
                            resource_group = EXCLUDED.resource_group,
                            location = EXCLUDED.location,
                            kind = EXCLUDED.kind,
                            sku = EXCLUDED.sku,
                            tags = EXCLUDED.tags,
                            properties = EXCLUDED.properties,
                            last_seen_at = EXCLUDED.last_seen_at
                        """,
                        (
                            item.resource_id,
                            item.name,
                            item.resource_type,
                            item.subscription_id,
                            item.resource_group,
                            item.location,
                            item.kind,
                            json.dumps(item.sku),
                            json.dumps(item.tags),
                            json.dumps(item.properties),
                            collected_at,
                            collected_at,
                        ),
                    )

                cur.execute(
                    """
                    UPDATE scan_runs
                    SET completed_at=%s,
                        status='completed',
                        subscriptions_scanned=%s,
                        resources_collected=%s,
                        message=%s
                    WHERE scan_id=%s
                    """,
                    (
                        datetime.now(timezone.utc),
                        len(payload.subscriptions),
                        len(payload.resources),
                        "Inventory imported successfully",
                        scan_id,
                    ),
                )
            conn.commit()
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Inventory import failed: {exc}",
        ) from exc

    return {
        "status": "imported",
        "subscriptions": len(payload.subscriptions),
        "resource_groups": len(payload.resource_groups),
        "resources": len(payload.resources),
        "collected_at": collected_at,
    }


@app.get("/api/v1/inventory/summary")
def inventory_summary() -> dict:
    with get_db() as conn:
        return conn.execute(
            """
            SELECT
              (SELECT COUNT(*) FROM subscriptions) AS subscriptions,
              (SELECT COUNT(*) FROM resource_groups) AS resource_groups,
              (SELECT COUNT(*) FROM azure_resources) AS resources,
              (SELECT COUNT(DISTINCT resource_type) FROM azure_resources) AS resource_types,
              (SELECT MAX(last_seen_at) FROM azure_resources) AS last_scan
            """
        ).fetchone()


@app.get("/api/v1/subscriptions")
def subscriptions() -> list[dict]:
    with get_db() as conn:
        return conn.execute(
            """
            SELECT subscription_id, name, state, tenant_id, last_seen_at
            FROM subscriptions
            ORDER BY name
            """
        ).fetchall()


@app.get("/api/v1/resources")
def resources(
    limit: int = Query(default=500, ge=1, le=5000),
    subscription_id: str | None = None,
    resource_type: str | None = None,
    search: str | None = None,
) -> list[dict]:
    clauses: list[str] = []
    values: list[Any] = []

    if subscription_id:
        clauses.append("subscription_id = %s")
        values.append(subscription_id)
    if resource_type:
        clauses.append("resource_type = %s")
        values.append(resource_type)
    if search:
        clauses.append("(name ILIKE %s OR resource_group ILIKE %s OR resource_type ILIKE %s)")
        term = f"%{search}%"
        values.extend([term, term, term])

    where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    values.append(limit)

    query = f"""
        SELECT resource_id, name, resource_type, subscription_id,
               resource_group, location, kind, sku, tags, last_seen_at
        FROM azure_resources
        {where}
        ORDER BY name
        LIMIT %s
    """

    with get_db() as conn:
        return conn.execute(query, tuple(values)).fetchall()


@app.get("/api/v1/resources/{resource_id:path}")
def resource_detail(resource_id: str) -> dict:
    with get_db() as conn:
        row = conn.execute(
            """
            SELECT *
            FROM azure_resources
            WHERE resource_id = %s
            """,
            (resource_id,),
        ).fetchone()

    if not row:
        raise HTTPException(status_code=404, detail="Resource not found")
    return row


@app.get("/api/v1/scans")
def scan_history(limit: int = Query(default=20, ge=1, le=100)) -> list[dict]:
    with get_db() as conn:
        return conn.execute(
            """
            SELECT scan_id, started_at, completed_at, status,
                   subscriptions_scanned, resources_collected, message
            FROM scan_runs
            ORDER BY scan_id DESC
            LIMIT %s
            """,
            (limit,),
        ).fetchall()



@app.get("/api/v1/inventory/by-type")
def inventory_by_type(limit: int = Query(default=20, ge=1, le=100)) -> list[dict]:
    with get_db() as conn:
        return conn.execute(
            """
            SELECT resource_type, COUNT(*) AS resource_count
            FROM azure_resources
            GROUP BY resource_type
            ORDER BY resource_count DESC, resource_type
            LIMIT %s
            """,
            (limit,),
        ).fetchall()


@app.get("/api/v1/inventory/by-location")
def inventory_by_location(limit: int = Query(default=20, ge=1, le=100)) -> list[dict]:
    with get_db() as conn:
        return conn.execute(
            """
            SELECT COALESCE(NULLIF(location, ''), 'unknown') AS location,
                   COUNT(*) AS resource_count
            FROM azure_resources
            GROUP BY COALESCE(NULLIF(location, ''), 'unknown')
            ORDER BY resource_count DESC, location
            LIMIT %s
            """,
            (limit,),
        ).fetchall()


@app.get("/api/v1/inventory/by-subscription")
def inventory_by_subscription() -> list[dict]:
    with get_db() as conn:
        return conn.execute(
            """
            SELECT s.subscription_id,
                   s.name,
                   COUNT(r.resource_id) AS resource_count
            FROM subscriptions s
            LEFT JOIN azure_resources r
                ON r.subscription_id = s.subscription_id
            GROUP BY s.subscription_id, s.name
            ORDER BY resource_count DESC, s.name
            """
        ).fetchall()


@app.get("/api/v1/governance/tagging-summary")
def tagging_summary(
    required_tags: str = Query(default="owner,environment,projectname"),
) -> dict:
    required = [tag.strip().lower() for tag in required_tags.split(",") if tag.strip()]

    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT resource_id, name, resource_type, subscription_id,
                   resource_group, location, tags
            FROM azure_resources
            ORDER BY name
            """
        ).fetchall()

    findings: list[dict] = []
    compliant = 0

    for row in rows:
        tags = row.get("tags") or {}
        normalized = {str(key).lower(): value for key, value in tags.items()}
        missing = [tag for tag in required if tag not in normalized or normalized[tag] in (None, "")]

        if not missing:
            compliant += 1

        findings.append(
            {
                "resource_id": row["resource_id"],
                "name": row["name"],
                "resource_type": row["resource_type"],
                "subscription_id": row["subscription_id"],
                "resource_group": row["resource_group"],
                "location": row["location"],
                "missing_tags": missing,
                "tag_count": len(tags),
                "compliant": len(missing) == 0,
            }
        )

    total = len(rows)
    compliance_percentage = round((compliant / total) * 100, 2) if total else 0.0

    return {
        "required_tags": required,
        "total_resources": total,
        "compliant_resources": compliant,
        "non_compliant_resources": total - compliant,
        "compliance_percentage": compliance_percentage,
        "findings": findings,
    }


@app.get("/api/v1/resource-groups")
def resource_groups(
    subscription_id: str | None = None,
    location: str | None = None,
) -> list[dict]:
    clauses: list[str] = []
    values: list[Any] = []

    if subscription_id:
        clauses.append("rg.subscription_id = %s")
        values.append(subscription_id)

    if location:
        clauses.append("rg.location = %s")
        values.append(location)

    where = f"WHERE {' AND '.join(clauses)}" if clauses else ""

    query = f"""
        SELECT
            rg.resource_group_id,
            rg.subscription_id,
            s.name AS subscription_name,
            rg.name,
            rg.location,
            rg.tags,
            rg.last_seen_at,
            COUNT(r.resource_id) AS resource_count
        FROM resource_groups rg
        LEFT JOIN subscriptions s
            ON s.subscription_id = rg.subscription_id
        LEFT JOIN azure_resources r
            ON r.subscription_id = rg.subscription_id
           AND r.resource_group = rg.name
        {where}
        GROUP BY
            rg.resource_group_id,
            rg.subscription_id,
            s.name,
            rg.name,
            rg.location,
            rg.tags,
            rg.last_seen_at
        ORDER BY rg.name
    """

    with get_db() as conn:
        return conn.execute(query, tuple(values)).fetchall()


@app.get("/api/v1/subscriptions/summary")
def subscription_summary() -> list[dict]:
    with get_db() as conn:
        return conn.execute(
            """
            SELECT
                s.subscription_id,
                s.name,
                s.state,
                s.tenant_id,
                s.last_seen_at,
                COUNT(DISTINCT rg.resource_group_id) AS resource_group_count,
                COUNT(DISTINCT r.resource_id) AS resource_count,
                COUNT(DISTINCT r.resource_type) AS resource_type_count
            FROM subscriptions s
            LEFT JOIN resource_groups rg
                ON rg.subscription_id = s.subscription_id
            LEFT JOIN azure_resources r
                ON r.subscription_id = s.subscription_id
            GROUP BY
                s.subscription_id,
                s.name,
                s.state,
                s.tenant_id,
                s.last_seen_at
            ORDER BY s.name
            """
        ).fetchall()


