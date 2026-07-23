import { useEffect, useState } from "react";
import { MetricCard } from "../components/MetricCard";
import { api } from "../services/api";
import type {
  ExecutiveRiskSummary,
  LocationCount,
  ScanRun,
  Summary,
  TaggingSummary,
  TypeCount,
} from "../types";

export function DashboardPage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [types, setTypes] = useState<TypeCount[]>([]);
  const [locations, setLocations] = useState<LocationCount[]>([]);
  const [scans, setScans] = useState<ScanRun[]>([]);
  const [tagging, setTagging] = useState<TaggingSummary | null>(null);
  const [risk, setRisk] = useState<ExecutiveRiskSummary | null>(null);

  useEffect(() => {
    Promise.all([
      api.summary(),
      api.byType(),
      api.byLocation(),
      api.scans(),
      api.tagging(),
      api.executiveRisk(),
    ]).then(([summaryData, typeData, locationData, scanData, taggingData, riskData]) => {
      setSummary(summaryData);
      setTypes(typeData);
      setLocations(locationData);
      setScans(scanData);
      setTagging(taggingData);
      setRisk(riskData);
    });
  }, []);

  return (
    <>
      <div className="pageHeader">
        <div>
          <p className="eyebrow">Executive Dashboard</p>
          <h1>Cloud Estate Overview</h1>
          <p>Enterprise-wide Azure inventory, governance, optimization, and operational visibility.</p>
        </div>
      </div>

      <section className="metrics">
        <MetricCard label="Subscriptions" value={summary?.subscriptions ?? 0} to="/subscriptions" icon="â—‰" />
        <MetricCard label="Resource Groups" value={summary?.resource_groups ?? 0} to="/resource-groups" icon="â–£" />
        <MetricCard label="Resources" value={summary?.resources ?? 0} to="/inventory" icon="â–¦" />
        <MetricCard label="Tag Compliance" value={`${tagging?.compliance_percentage ?? 0}%`} to="/governance" icon="âœ“" />
      </section>

      <section className="riskStrip">
        <article className="clickablePanel" onClick={() => location.assign("/hygiene")}>
          <span>Resource hygiene score</span>
          <strong>{risk?.resource_hygiene_score ?? 0}%</strong>
          <small>Open hygiene findings â†’</small>
        </article>
        <article className="clickablePanel" onClick={() => location.assign("/recommendations")}>
          <span>Total hygiene findings</span>
          <strong>{risk?.total_findings ?? 0}</strong>
          <small>Open recommendations â†’</small>
        </article>
        <article className="clickablePanel" onClick={() => location.assign("/hygiene")}>
          <span>Medium findings</span>
          <strong>{risk?.medium_findings ?? 0}</strong>
          <small>Review medium findings â†’</small>
        </article>
        <article className="clickablePanel" onClick={() => location.assign("/hygiene")}>
          <span>Low findings</span>
          <strong>{risk?.low_findings ?? 0}</strong>
          <small>Review low findings â†’</small>
        </article>
      </section>

      <section className="dashboardGrid">
        <article className="card spanTwo">
          <div className="sectionHeader">
            <div>
              <h2>Resource Distribution</h2>
              <p>Top Azure resource types</p>
            </div>
            <a href="/inventory">Open inventory</a>
          </div>
          <div className="barList">
            {types.slice(0, 12).map((item) => (
              <div key={item.resource_type}>
                <span>{item.resource_type}</span>
                <div className="barTrack">
                  <div
                    className="barFill"
                    style={{
                      width: `${Math.max(
                        4,
                        (item.resource_count / (types[0]?.resource_count || 1)) * 100,
                      )}%`,
                    }}
                  />
                </div>
                <strong>{item.resource_count}</strong>
              </div>
            ))}
          </div>
        </article>

        <article className="card">
          <div className="sectionHeader">
            <h2>Top Regions</h2>
            <a href="/inventory">Explore</a>
          </div>
          <div className="rankList">
            {locations.slice(0, 10).map((item) => (
              <div key={item.location}>
                <span>{item.location}</span>
                <strong>{item.resource_count}</strong>
              </div>
            ))}
          </div>
        </article>

        <article className="card">
          <div className="sectionHeader">
            <h2>Governance Posture</h2>
            <a href="/governance">Open governance</a>
          </div>
          <div className="governanceScore">
            <strong>{tagging?.compliance_percentage ?? 0}%</strong>
            <span>Tagging compliance</span>
          </div>
          <div className="rankList">
            <div><span>Compliant</span><strong>{tagging?.compliant_resources ?? 0}</strong></div>
            <div><span>Non-compliant</span><strong>{tagging?.non_compliant_resources ?? 0}</strong></div>
          </div>
        </article>

        <article className="card spanTwo">
          <div className="sectionHeader">
            <h2>Recent Inventory Scans</h2>
            <a href="/scans">Open scan history</a>
          </div>
          <div className="tableWrap">
            <table>
              <thead>
                <tr>
                  <th>Started</th>
                  <th>Status</th>
                  <th>Subscriptions</th>
                  <th>Resources</th>
                </tr>
              </thead>
              <tbody>
                {scans.slice(0, 6).map((scan) => (
                  <tr key={scan.scan_id}>
                    <td>{new Date(scan.started_at).toLocaleString()}</td>
                    <td><span className="statusGood">{scan.status}</span></td>
                    <td>{scan.subscriptions_scanned}</td>
                    <td>{scan.resources_collected}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      </section>
    </>
  );
}
