from __future__ import annotations

import os
from collections import Counter, defaultdict
from typing import Any

import psycopg
from fastapi import APIRouter, Query
from psycopg.rows import dict_row


router = APIRouter(prefix="/api/v1", tags=["Governance and Recommendations"])

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://cloudinsight:cloudinsight_dev@postgres:5432/cloudinsight",
)


def get_db():
    return psycopg.connect(DATABASE_URL, row_factory=dict_row)


def normalize_tags(tags: dict[str, Any] | None) -> dict[str, Any]:
    return {str(key).strip().lower(): value for key, value in (tags or {}).items()}


def severity_rank(value: str) -> int:
    return {"critical": 4, "high": 3, "medium": 2, "low": 1}.get(value, 0)


@router.get("/governance/tagging-by-subscription")
def tagging_by_subscription(
    required_tags: str = Query(default="owner,environment,projectname"),
) -> list[dict]:
    required = [item.strip().lower() for item in required_tags.split(",") if item.strip()]

    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT
                r.subscription_id,
                s.name AS subscription_name,
                r.tags
            FROM azure_resources r
            LEFT JOIN subscriptions s
                ON s.subscription_id = r.subscription_id
            """
        ).fetchall()

    grouped: dict[str, dict[str, Any]] = {}

    for row in rows:
        subscription_id = row["subscription_id"]
        item = grouped.setdefault(
            subscription_id,
            {
                "subscription_id": subscription_id,
                "subscription_name": row.get("subscription_name") or subscription_id,
                "total_resources": 0,
                "compliant_resources": 0,
                "missing_tag_counts": Counter(),
            },
        )

        item["total_resources"] += 1
        tags = normalize_tags(row.get("tags"))
        missing = [
            tag
            for tag in required
            if tag not in tags or tags[tag] in (None, "", "unknown", "n/a")
        ]

        if not missing:
            item["compliant_resources"] += 1

        item["missing_tag_counts"].update(missing)

    result: list[dict] = []

    for item in grouped.values():
        total = item["total_resources"]
        compliant = item["compliant_resources"]

        result.append(
            {
                "subscription_id": item["subscription_id"],
                "subscription_name": item["subscription_name"],
                "total_resources": total,
                "compliant_resources": compliant,
                "non_compliant_resources": total - compliant,
                "compliance_percentage": round((compliant / total) * 100, 2) if total else 0,
                "missing_tag_counts": dict(item["missing_tag_counts"]),
            }
        )

    return sorted(result, key=lambda item: (item["compliance_percentage"], item["subscription_name"]))


@router.get("/governance/resource-hygiene")
def resource_hygiene() -> dict:
    with get_db() as conn:
        resources = conn.execute(
            """
            SELECT resource_id, name, resource_type, subscription_id,
                   resource_group, location, tags, properties
            FROM azure_resources
            """
        ).fetchall()

        resource_groups = conn.execute(
            """
            SELECT rg.resource_group_id, rg.subscription_id, rg.name, rg.location,
                   COUNT(r.resource_id) AS resource_count
            FROM resource_groups rg
            LEFT JOIN azure_resources r
                ON r.subscription_id = rg.subscription_id
               AND r.resource_group = rg.name
            GROUP BY rg.resource_group_id, rg.subscription_id, rg.name, rg.location
            """
        ).fetchall()

    findings: list[dict] = []

    for row in resources:
        resource_type = (row.get("resource_type") or "").lower()
        properties = row.get("properties") or {}
        tags = row.get("tags") or {}
        managed_by = properties.get("managedBy") or properties.get("managed_by")

        if resource_type == "microsoft.compute/disks":
            disk_state = str(properties.get("diskState") or properties.get("disk_state") or "").lower()
            if disk_state == "unattached" or (not managed_by and disk_state in ("", "reserved")):
                findings.append(
                    {
                        "finding_type": "unattached_disk",
                        "severity": "high",
                        "category": "cost",
                        "resource_id": row["resource_id"],
                        "name": row["name"],
                        "resource_type": row["resource_type"],
                        "subscription_id": row["subscription_id"],
                        "resource_group": row["resource_group"],
                        "location": row["location"],
                        "title": "Unattached managed disk",
                        "description": "Managed disk appears unattached and may be generating avoidable storage cost.",
                        "recommended_action": "Validate ownership, snapshot if required, then delete or attach the disk.",
                    }
                )

        if resource_type == "microsoft.network/publicipaddresses":
            ip_configuration = properties.get("ipConfiguration") or properties.get("ip_configuration")
            if not ip_configuration:
                findings.append(
                    {
                        "finding_type": "unused_public_ip",
                        "severity": "medium",
                        "category": "cost",
                        "resource_id": row["resource_id"],
                        "name": row["name"],
                        "resource_type": row["resource_type"],
                        "subscription_id": row["subscription_id"],
                        "resource_group": row["resource_group"],
                        "location": row["location"],
                        "title": "Unused public IP address",
                        "description": "Public IP does not appear to be associated with an IP configuration.",
                        "recommended_action": "Confirm the address is not reserved for a planned deployment, then remove it.",
                    }
                )

        if resource_type == "microsoft.network/networkinterfaces":
            virtual_machine = properties.get("virtualMachine") or properties.get("virtual_machine")
            private_endpoint = properties.get("privateEndpoint") or properties.get("private_endpoint")
            if not virtual_machine and not private_endpoint:
                findings.append(
                    {
                        "finding_type": "orphaned_nic",
                        "severity": "medium",
                        "category": "cost",
                        "resource_id": row["resource_id"],
                        "name": row["name"],
                        "resource_type": row["resource_type"],
                        "subscription_id": row["subscription_id"],
                        "resource_group": row["resource_group"],
                        "location": row["location"],
                        "title": "Potentially orphaned network interface",
                        "description": "Network interface is not linked to a virtual machine or private endpoint.",
                        "recommended_action": "Validate dependencies and remove the NIC if it is no longer required.",
                    }
                )

        if not tags:
            findings.append(
                {
                    "finding_type": "untagged_resource",
                    "severity": "low",
                    "category": "governance",
                    "resource_id": row["resource_id"],
                    "name": row["name"],
                    "resource_type": row["resource_type"],
                    "subscription_id": row["subscription_id"],
                    "resource_group": row["resource_group"],
                    "location": row["location"],
                    "title": "Resource has no tags",
                    "description": "Resource has no business, ownership, environment, or cost-allocation metadata.",
                    "recommended_action": "Apply the enterprise mandatory tag set.",
                }
            )

    for group in resource_groups:
        if group["resource_count"] == 0:
            findings.append(
                {
                    "finding_type": "empty_resource_group",
                    "severity": "low",
                    "category": "governance",
                    "resource_id": group["resource_group_id"],
                    "name": group["name"],
                    "resource_type": "microsoft.resources/subscriptions/resourcegroups",
                    "subscription_id": group["subscription_id"],
                    "resource_group": group["name"],
                    "location": group["location"],
                    "title": "Empty resource group",
                    "description": "Resource group currently contains no discovered Azure resources.",
                    "recommended_action": "Confirm whether the resource group is still required and remove it if obsolete.",
                }
            )

    severity_counts = Counter(item["severity"] for item in findings)
    category_counts = Counter(item["category"] for item in findings)
    type_counts = Counter(item["finding_type"] for item in findings)

    return {
        "total_findings": len(findings),
        "severity_counts": dict(severity_counts),
        "category_counts": dict(category_counts),
        "finding_type_counts": dict(type_counts),
        "findings": sorted(
            findings,
            key=lambda item: (-severity_rank(item["severity"]), item["title"], item["name"]),
        ),
    }


@router.get("/recommendations")
def recommendations(
    severity: str | None = None,
    category: str | None = None,
    subscription_id: str | None = None,
) -> dict:
    hygiene = resource_hygiene()
    findings = hygiene["findings"]

    recommendations_list: list[dict] = []

    for index, item in enumerate(findings, start=1):
        recommendation = {
            "recommendation_id": f"REC-{index:06d}",
            "severity": item["severity"],
            "category": item["category"],
            "status": "open",
            "title": item["title"],
            "description": item["description"],
            "recommended_action": item["recommended_action"],
            "resource_id": item["resource_id"],
            "resource_name": item["name"],
            "resource_type": item["resource_type"],
            "subscription_id": item["subscription_id"],
            "resource_group": item["resource_group"],
            "location": item["location"],
            "estimated_impact": (
                "Potential direct cost saving"
                if item["category"] == "cost"
                else "Improved governance and ownership visibility"
            ),
        }

        if severity and recommendation["severity"] != severity:
            continue
        if category and recommendation["category"] != category:
            continue
        if subscription_id and recommendation["subscription_id"] != subscription_id:
            continue

        recommendations_list.append(recommendation)

    return {
        "total_recommendations": len(recommendations_list),
        "severity_counts": dict(Counter(item["severity"] for item in recommendations_list)),
        "category_counts": dict(Counter(item["category"] for item in recommendations_list)),
        "status_counts": {"open": len(recommendations_list)},
        "recommendations": recommendations_list,
    }


@router.get("/executive/risk-summary")
def executive_risk_summary() -> dict:
    hygiene = resource_hygiene()
    findings = hygiene["findings"]

    affected_subscriptions: dict[str, int] = defaultdict(int)
    for item in findings:
        affected_subscriptions[item["subscription_id"]] += 1

    top_subscriptions = [
        {"subscription_id": key, "finding_count": value}
        for key, value in sorted(
            affected_subscriptions.items(),
            key=lambda pair: pair[1],
            reverse=True,
        )[:10]
    ]

    weighted_score = sum(severity_rank(item["severity"]) for item in findings)
    maximum = max(len(findings) * 4, 1)
    hygiene_score = round(max(0, 100 - ((weighted_score / maximum) * 100)), 2)

    return {
        "critical_findings": hygiene["severity_counts"].get("critical", 0),
        "high_findings": hygiene["severity_counts"].get("high", 0),
        "medium_findings": hygiene["severity_counts"].get("medium", 0),
        "low_findings": hygiene["severity_counts"].get("low", 0),
        "total_findings": hygiene["total_findings"],
        "resource_hygiene_score": hygiene_score,
        "top_affected_subscriptions": top_subscriptions,
    }
