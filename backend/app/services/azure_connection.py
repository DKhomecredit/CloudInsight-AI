from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

import psycopg
from psycopg.rows import dict_row


class AzureConnectionService:
    def __init__(self, database_url: str) -> None:
        self.database_url = database_url

    def _connect(self):
        return psycopg.connect(self.database_url, row_factory=dict_row)

    def ensure_schema(self) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS azure_connection_status (
                    id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
                    account_name TEXT,
                    tenant_id TEXT,
                    default_subscription_id TEXT,
                    default_subscription_name TEXT,
                    cloud_name TEXT,
                    subscription_count INTEGER NOT NULL DEFAULT 0,
                    connected BOOLEAN NOT NULL DEFAULT FALSE,
                    synchronized_at TIMESTAMPTZ NOT NULL
                )
                """
            )
            conn.commit()

    def synchronize(
        self,
        account: dict[str, Any],
        subscriptions: list[dict[str, Any]],
    ) -> dict[str, Any]:
        self.ensure_schema()
        synchronized_at = datetime.now(timezone.utc)
        user = account.get("user") or {}
        account_name = user.get("name") if isinstance(user, dict) else None

        with self._connect() as conn:
            with conn.cursor() as cur:
                for subscription in subscriptions:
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
                            subscription.get("id"),
                            subscription.get("name"),
                            subscription.get("state", "Enabled"),
                            subscription.get("tenantId"),
                            synchronized_at,
                        ),
                    )

                cur.execute(
                    """
                    INSERT INTO azure_connection_status (
                        id,
                        account_name,
                        tenant_id,
                        default_subscription_id,
                        default_subscription_name,
                        cloud_name,
                        subscription_count,
                        connected,
                        synchronized_at
                    )
                    VALUES (1, %s, %s, %s, %s, %s, %s, TRUE, %s)
                    ON CONFLICT (id) DO UPDATE SET
                        account_name = EXCLUDED.account_name,
                        tenant_id = EXCLUDED.tenant_id,
                        default_subscription_id = EXCLUDED.default_subscription_id,
                        default_subscription_name = EXCLUDED.default_subscription_name,
                        cloud_name = EXCLUDED.cloud_name,
                        subscription_count = EXCLUDED.subscription_count,
                        connected = EXCLUDED.connected,
                        synchronized_at = EXCLUDED.synchronized_at
                    """,
                    (
                        account_name,
                        account.get("tenantId"),
                        account.get("id"),
                        account.get("name"),
                        account.get("environmentName"),
                        len(subscriptions),
                        synchronized_at,
                    ),
                )
            conn.commit()

        return self.get_status()

    def get_status(self) -> dict[str, Any]:
        self.ensure_schema()

        with self._connect() as conn:
            row = conn.execute(
                """
                SELECT
                    account_name,
                    tenant_id,
                    default_subscription_id,
                    default_subscription_name,
                    cloud_name,
                    subscription_count,
                    connected,
                    synchronized_at
                FROM azure_connection_status
                WHERE id = 1
                """
            ).fetchone()

        if row:
            return dict(row)

        return {
            "account_name": None,
            "tenant_id": None,
            "default_subscription_id": None,
            "default_subscription_name": None,
            "cloud_name": None,
            "subscription_count": 0,
            "connected": False,
            "synchronized_at": None,
        }
