import type {
  LocationCount,
  Resource,
  ScanRun,
  SubscriptionCount,
  Summary,
  TaggingSummary,
  TypeCount,
  HygieneSummary,
  RecommendationSummary,
  ExecutiveRiskSummary,
  TaggingBySubscription,
  ResourceGroupSummary,
  SubscriptionSummary,
} from "../types";

const API_BASE = "http://localhost:8000";

async function request<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`);

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export const api = {
  summary: () => request<Summary>("/api/v1/inventory/summary"),
  resources: () => request<Resource[]>("/api/v1/resources?limit=5000"),
  resource: (id: string) =>
    request<Resource>(`/api/v1/resources/${encodeURIComponent(id)}`),
  byType: () => request<TypeCount[]>("/api/v1/inventory/by-type?limit=50"),
  byLocation: () =>
    request<LocationCount[]>("/api/v1/inventory/by-location?limit=50"),
  bySubscription: () =>
    request<SubscriptionCount[]>("/api/v1/inventory/by-subscription"),
  scans: () => request<ScanRun[]>("/api/v1/scans?limit=50"),
  resourceGroups: () => request<ResourceGroupSummary[]>("/api/v1/resource-groups"),
  subscriptionSummary: () => request<SubscriptionSummary[]>("/api/v1/subscriptions/summary"),
  hygiene: () => request<HygieneSummary>("/api/v1/governance/resource-hygiene"),
  recommendations: () => request<RecommendationSummary>("/api/v1/recommendations"),
  executiveRisk: () => request<ExecutiveRiskSummary>("/api/v1/executive/risk-summary"),
  taggingBySubscription: () => request<TaggingBySubscription[]>("/api/v1/governance/tagging-by-subscription"),
  tagging: () =>
    request<TaggingSummary>(
      "/api/v1/governance/tagging-summary?required_tags=owner,environment,projectname",
    ),
};


