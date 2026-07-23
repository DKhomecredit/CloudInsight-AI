import { useEffect, useMemo, useState } from "react";
import { MetricCard } from "../components/MetricCard";
import { useScope } from "../app/ScopeContext";
import { api } from "../services/api";
import type { RecommendationSummary } from "../types";

export function RecommendationsPage() {
  const [data, setData] = useState<RecommendationSummary | null>(null);
  const [severity, setSeverity] = useState("");
  const [category, setCategory] = useState("");
  const { subscriptionId } = useScope();

  useEffect(() => {
    api.recommendations().then(setData);
  }, []);

  const recommendations = useMemo(() => {
    return (data?.recommendations ?? []).filter(
      (item) =>
        (!severity || item.severity === severity) &&
        (!category || item.category === category) &&
        (!subscriptionId || item.subscription_id === subscriptionId),
    );
  }, [data, severity, category, subscriptionId]);

  return (
    <>
      <div className="pageHeader">
        <div>
          <p className="eyebrow">Recommendation Engine</p>
          <h1>Cloud Recommendations</h1>
          <p>Prioritized cost, governance, and resource-hygiene actions.</p>
        </div>
      </div>

      <section className="metrics">
        <MetricCard label="Open Recommendations" value={recommendations.length} />
        <MetricCard label="High" value={recommendations.filter((item) => item.severity === "high").length} />
        <MetricCard label="Cost" value={recommendations.filter((item) => item.category === "cost").length} />
        <MetricCard label="Governance" value={recommendations.filter((item) => item.category === "governance").length} />
      </section>

      <section className="card">
        <div className="filters twoFilters">
          <select value={severity} onChange={(e) => setSeverity(e.target.value)}>
            <option value="">All severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            <option value="cost">Cost</option>
            <option value="governance">Governance</option>
          </select>
        </div>

        <div className="recommendationGrid">
          {recommendations.map((item) => (
            <article className="recommendationCard" key={item.recommendation_id}>
              <div className="recommendationHeader">
                <span className={`severityBadge ${item.severity}`}>{item.severity}</span>
                <span className="categoryBadge">{item.category}</span>
              </div>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
              <dl>
                <dt>Resource</dt><dd>{item.resource_name}</dd>
                <dt>Type</dt><dd>{item.resource_type}</dd>
                <dt>Impact</dt><dd>{item.estimated_impact}</dd>
                <dt>Action</dt><dd>{item.recommended_action}</dd>
              </dl>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
