import { useEffect, useMemo, useState } from "react";
import { MetricCard } from "../components/MetricCard";
import { api } from "../services/api";
import type { TaggingSummary, TaggingBySubscription } from "../types";

export function GovernancePage() {
  const [data, setData] = useState<TaggingSummary | null>(null);
  const [bySubscription, setBySubscription] = useState<TaggingBySubscription[]>([]);
  const [onlyNonCompliant, setOnlyNonCompliant] = useState(true);

  useEffect(() => {
    Promise.all([api.tagging(), api.taggingBySubscription()]).then(([taggingData, subscriptionData]) => {
      setData(taggingData);
      setBySubscription(subscriptionData);
    });
  }, []);

  const findings = useMemo(() => {
    const all = data?.findings ?? [];
    return onlyNonCompliant ? all.filter((item) => !item.compliant) : all;
  }, [data, onlyNonCompliant]);

  return (
    <>
      <div className="pageHeader">
        <div>
          <p className="eyebrow">Governance</p>
          <h1>Tagging Compliance</h1>
          <p>Required tags: {data?.required_tags.join(", ")}</p>
        </div>
      </div>

      <section className="metrics">
        <MetricCard label="Compliance" value={`${data?.compliance_percentage ?? 0}%`} />
        <MetricCard label="Compliant" value={data?.compliant_resources ?? 0} />
        <MetricCard label="Non-compliant" value={data?.non_compliant_resources ?? 0} />
        <MetricCard label="Assessed" value={data?.total_resources ?? 0} />
      </section>

      <section className="card">
        <div className="sectionHeader">
          <div>
            <h2>Compliance Findings</h2>
            <p>Resources missing mandatory business tags.</p>
          </div>
          <label className="toggleLabel">
            <input
              type="checkbox"
              checked={onlyNonCompliant}
              onChange={(event) => setOnlyNonCompliant(event.target.checked)}
            />
            Show only non-compliant
          </label>
        </div>

        <div className="tableWrap">
          <table>
            <thead>
              <tr>
                <th>Resource</th>
                <th>Type</th>
                <th>Resource Group</th>
                <th>Missing Tags</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {findings.map((item) => (
                <tr key={item.resource_id}>
                  <td>{item.name}</td>
                  <td>{item.resource_type}</td>
                  <td>{item.resource_group || "Ã¢â‚¬â€"}</td>
                  <td>{item.missing_tags.join(", ") || "None"}</td>
                  <td>
                    <span className={item.compliant ? "statusGood" : "statusBad"}>
                      {item.compliant ? "Compliant" : "Missing tags"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

