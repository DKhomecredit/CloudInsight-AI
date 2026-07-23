export type Summary = {
  subscriptions: number;
  resource_groups: number;
  resources: number;
  resource_types: number;
  last_scan: string | null;
};

export type Resource = {
  resource_id: string;
  name: string;
  resource_type: string;
  subscription_id: string;
  resource_group?: string;
  location?: string;
  kind?: string;
  sku?: Record<string, unknown>;
  tags?: Record<string, unknown>;
  properties?: Record<string, unknown>;
  first_seen_at?: string;
  last_seen_at?: string;
};

export type TypeCount = {
  resource_type: string;
  resource_count: number;
};

export type LocationCount = {
  location: string;
  resource_count: number;
};

export type SubscriptionCount = {
  subscription_id: string;
  name: string;
  resource_count: number;
};

export type ScanRun = {
  scan_id: number;
  started_at: string;
  completed_at?: string;
  status: string;
  subscriptions_scanned: number;
  resources_collected: number;
  message?: string;
};

export type TagFinding = {
  resource_id: string;
  name: string;
  resource_type: string;
  subscription_id: string;
  resource_group?: string;
  location?: string;
  missing_tags: string[];
  tag_count: number;
  compliant: boolean;
};

export type TaggingSummary = {
  required_tags: string[];
  total_resources: number;
  compliant_resources: number;
  non_compliant_resources: number;
  compliance_percentage: number;
  findings: TagFinding[];
};

export type ResourceGroupSummary = {
  resource_group_id: string;
  subscription_id: string;
  subscription_name?: string;
  name: string;
  location?: string;
  tags?: Record<string, unknown>;
  last_seen_at?: string;
  resource_count: number;
};

export type SubscriptionSummary = {
  subscription_id: string;
  name: string;
  state: string;
  tenant_id?: string;
  last_seen_at?: string;
  resource_group_count: number;
  resource_count: number;
  resource_type_count: number;
};

export type HygieneFinding = {
  finding_type: string;
  severity: string;
  category: string;
  resource_id: string;
  name: string;
  resource_type: string;
  subscription_id: string;
  resource_group?: string;
  location?: string;
  title: string;
  description: string;
  recommended_action: string;
};

export type HygieneSummary = {
  total_findings: number;
  severity_counts: Record<string, number>;
  category_counts: Record<string, number>;
  finding_type_counts: Record<string, number>;
  findings: HygieneFinding[];
};

export type Recommendation = {
  recommendation_id: string;
  severity: string;
  category: string;
  status: string;
  title: string;
  description: string;
  recommended_action: string;
  resource_id: string;
  resource_name: string;
  resource_type: string;
  subscription_id: string;
  resource_group?: string;
  location?: string;
  estimated_impact: string;
};

export type RecommendationSummary = {
  total_recommendations: number;
  severity_counts: Record<string, number>;
  category_counts: Record<string, number>;
  status_counts: Record<string, number>;
  recommendations: Recommendation[];
};

export type ExecutiveRiskSummary = {
  critical_findings: number;
  high_findings: number;
  medium_findings: number;
  low_findings: number;
  total_findings: number;
  resource_hygiene_score: number;
  top_affected_subscriptions: Array<{
    subscription_id: string;
    finding_count: number;
  }>;
};

export type TaggingBySubscription = {
  subscription_id: string;
  subscription_name: string;
  total_resources: number;
  compliant_resources: number;
  non_compliant_resources: number;
  compliance_percentage: number;
  missing_tag_counts: Record<string, number>;
};
