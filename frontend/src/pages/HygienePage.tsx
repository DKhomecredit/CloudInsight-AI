import { useEffect, useMemo, useState } from "react";
import { MetricCard } from "../components/MetricCard";
import { api } from "../services/api";
import type { HygieneSummary } from "../types";

export function HygienePage() {
  const [data, setData] = useState<HygieneSummary | null>(null);
  const [severity, setSeverity] = useState("");
  const [category, setCategory] = useState("");

  useEffect(() => {
    api.hygiene().then(setData);
  }, []);

  const findings = useMemo(() => {
    return (data?.findings ?? []).filter(
      (item) =>
        (!severity || item.severity === severity) &&
        (!category || item.category === category),
    );
  }, [data, severity, category]);

  return (
    <>
      <div className="pageHeader">
        <div>
          <p className="eyebrow">Governance and Optimization</p>
          <h1>Resource Hygiene</h1>
          <p>Unused, orphaned, empty, and untagged Azure resources.</p>
        </div>
      </div>

      <section className="metrics">
        <MetricCard label="Total Findings" value={data?.total_findings ?? 0} />
        <MetricCard label="High" value={data?.severity_counts.high ?? 0} />
        <MetricCard label="Medium" value={data?.severity_counts.medium ?? 0} />
        <MetricCard label="Low" value={data?.severity_counts.low ?? 0} />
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

        <div className="tableWrap">
          <table>
            <thead>
              <tr>
                <th>Severity</th>
                <th>Finding</th>
                <th>Resource</th>
                <th>Type</th>
                <th>Resource Group</th>
                <th>Recommended Action</th>
              </tr>
            </thead>
            <tbody>
              {findings.map((item, index) => (
                <tr key={`${item.resource_id}-${item.finding_type}-${index}`}>
                  <td><span className={`severityBadge ${item.severity}`}>{item.severity}</span></td>
                  <td><strong>{item.title}</strong><div className="secondaryText">{item.description}</div></td>
                  <td>{item.name}</td>
                  <td>{item.resource_type}</td>
                  <td>{item.resource_group || "â€”"}</td>
                  <td>{item.recommended_action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
