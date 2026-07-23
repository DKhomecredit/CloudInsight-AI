import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

type Summary = {
  subscriptions: number;
  resource_groups: number;
  resources: number;
  resource_types: number;
  last_scan: string | null;
};

type Resource = {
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

type CountItem = {
  resource_count: number;
};

type TypeCount = CountItem & {
  resource_type: string;
};

type LocationCount = CountItem & {
  location: string;
};

type SubscriptionCount = CountItem & {
  subscription_id: string;
  name: string;
};

type ScanRun = {
  scan_id: number;
  started_at: string;
  completed_at?: string;
  status: string;
  subscriptions_scanned: number;
  resources_collected: number;
  message?: string;
};

const API = "http://localhost:8000";

function JsonBlock({ value }: { value?: Record<string, unknown> }) {
  if (!value || Object.keys(value).length === 0) {
    return <p className="muted">No data available</p>;
  }

  return <pre>{JSON.stringify(value, null, 2)}</pre>;
}

function App() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [resources, setResources] = useState<Resource[]>([]);
  const [typeCounts, setTypeCounts] = useState<TypeCount[]>([]);
  const [locationCounts, setLocationCounts] = useState<LocationCount[]>([]);
  const [subscriptionCounts, setSubscriptionCounts] = useState<SubscriptionCount[]>([]);
  const [scanRuns, setScanRuns] = useState<ScanRun[]>([]);
  const [selectedResource, setSelectedResource] = useState<Resource | null>(null);
  const [selectedTab, setSelectedTab] = useState<"overview" | "tags" | "sku" | "properties">("overview");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [subscriptionFilter, setSubscriptionFilter] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    setError("");

    try {
      const responses = await Promise.all([
        fetch(`${API}/api/v1/inventory/summary`),
        fetch(`${API}/api/v1/resources?limit=5000`),
        fetch(`${API}/api/v1/inventory/by-type?limit=50`),
        fetch(`${API}/api/v1/inventory/by-location?limit=50`),
        fetch(`${API}/api/v1/inventory/by-subscription`),
        fetch(`${API}/api/v1/scans?limit=10`),
      ]);

      if (responses.some((response) => !response.ok)) {
        throw new Error("Unable to load Azure inventory.");
      }

      const [
        summaryData,
        resourceData,
        typeData,
        locationData,
        subscriptionData,
        scanData,
      ] = await Promise.all(responses.map((response) => response.json()));

      setSummary(summaryData);
      setResources(resourceData);
      setTypeCounts(typeData);
      setLocationCounts(locationData);
      setSubscriptionCounts(subscriptionData);
      setScanRuns(scanData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  async function openResource(resource: Resource) {
    try {
      const response = await fetch(
        `${API}/api/v1/resources/${encodeURIComponent(resource.resource_id)}`,
      );

      if (!response.ok) {
        throw new Error("Unable to load resource details.");
      }

      setSelectedResource(await response.json());
      setSelectedTab("overview");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    }
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const value = search.toLowerCase().trim();

    return resources.filter((item) => {
      const matchesSearch =
        !value ||
        [item.name, item.resource_type, item.resource_group, item.location]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(value));

      return (
        matchesSearch &&
        (!typeFilter || item.resource_type === typeFilter) &&
        (!locationFilter || item.location === locationFilter) &&
        (!subscriptionFilter || item.subscription_id === subscriptionFilter)
      );
    });
  }, [resources, search, typeFilter, locationFilter, subscriptionFilter]);

  return (
    <main className="page">
      <header className="hero">
        <div>
          <p className="eyebrow">Enterprise Cloud Intelligence Platform</p>
          <h1>CloudInsight AI</h1>
          <p>Azure multi-subscription inventory intelligence</p>
        </div>
        <button onClick={load} disabled={loading}>
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </header>

      {error && <div className="error">{error}</div>}

      <section className="metrics">
        <article><span>Subscriptions</span><strong>{summary?.subscriptions ?? 0}</strong></article>
        <article><span>Resource Groups</span><strong>{summary?.resource_groups ?? 0}</strong></article>
        <article><span>Resources</span><strong>{summary?.resources ?? 0}</strong></article>
        <article><span>Resource Types</span><strong>{summary?.resource_types ?? 0}</strong></article>
      </section>

      <section className="analyticsGrid">
        <article className="card">
          <h2>Top Resource Types</h2>
          <div className="rankList">
            {typeCounts.slice(0, 10).map((item) => (
              <div key={item.resource_type}>
                <span>{item.resource_type}</span>
                <strong>{item.resource_count}</strong>
              </div>
            ))}
          </div>
        </article>

        <article className="card">
          <h2>Top Regions</h2>
          <div className="rankList">
            {locationCounts.slice(0, 10).map((item) => (
              <div key={item.location}>
                <span>{item.location}</span>
                <strong>{item.resource_count}</strong>
              </div>
            ))}
          </div>
        </article>

        <article className="card">
          <h2>Recent Scans</h2>
          <div className="rankList">
            {scanRuns.slice(0, 6).map((scan) => (
              <div key={scan.scan_id}>
                <span>
                  {new Date(scan.started_at).toLocaleString()} Â· {scan.status}
                </span>
                <strong>{scan.resources_collected}</strong>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="card">
        <div className="sectionHeader">
          <div>
            <h2>Azure Inventory</h2>
            <p>
              {summary?.last_scan
                ? `Last scan: ${new Date(summary.last_scan).toLocaleString()}`
                : "No inventory scan has been imported yet."}
            </p>
          </div>
        </div>

        <div className="filters">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search resources"
          />

          <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
            <option value="">All resource types</option>
            {typeCounts.map((item) => (
              <option key={item.resource_type} value={item.resource_type}>
                {item.resource_type}
              </option>
            ))}
          </select>

          <select value={locationFilter} onChange={(event) => setLocationFilter(event.target.value)}>
            <option value="">All regions</option>
            {locationCounts.map((item) => (
              <option key={item.location} value={item.location}>
                {item.location}
              </option>
            ))}
          </select>

          <select
            value={subscriptionFilter}
            onChange={(event) => setSubscriptionFilter(event.target.value)}
          >
            <option value="">All subscriptions</option>
            {subscriptionCounts.map((item) => (
              <option key={item.subscription_id} value={item.subscription_id}>
                {item.name}
              </option>
            ))}
          </select>
        </div>

        <p>{filtered.length} resources shown</p>

        <div className="tableWrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Type</th>
                <th>Resource Group</th>
                <th>Region</th>
                <th>Subscription ID</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr
                  key={item.resource_id}
                  className="clickableRow"
                  onClick={() => openResource(item)}
                >
                  <td>{item.name}</td>
                  <td>{item.resource_type}</td>
                  <td>{item.resource_group || "â€”"}</td>
                  <td>{item.location || "â€”"}</td>
                  <td className="mono">{item.subscription_id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {selectedResource && (
        <div className="drawerOverlay" onClick={() => setSelectedResource(null)}>
          <aside className="drawer" onClick={(event) => event.stopPropagation()}>
            <div className="drawerHeader">
              <div>
                <p className="eyebrow">Resource 360</p>
                <h2>{selectedResource.name}</h2>
                <p>{selectedResource.resource_type}</p>
              </div>
              <button onClick={() => setSelectedResource(null)}>Close</button>
            </div>

            <div className="tabs">
              {(["overview", "tags", "sku", "properties"] as const).map((tab) => (
                <button
                  key={tab}
                  className={selectedTab === tab ? "active" : ""}
                  onClick={() => setSelectedTab(tab)}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="drawerBody">
              {selectedTab === "overview" && (
                <dl className="detailGrid">
                  <dt>Resource ID</dt><dd className="mono">{selectedResource.resource_id}</dd>
                  <dt>Subscription</dt><dd className="mono">{selectedResource.subscription_id}</dd>
                  <dt>Resource Group</dt><dd>{selectedResource.resource_group || "â€”"}</dd>
                  <dt>Region</dt><dd>{selectedResource.location || "â€”"}</dd>
                  <dt>Kind</dt><dd>{selectedResource.kind || "â€”"}</dd>
                  <dt>First Seen</dt><dd>{selectedResource.first_seen_at ? new Date(selectedResource.first_seen_at).toLocaleString() : "â€”"}</dd>
                  <dt>Last Seen</dt><dd>{selectedResource.last_seen_at ? new Date(selectedResource.last_seen_at).toLocaleString() : "â€”"}</dd>
                </dl>
              )}

              {selectedTab === "tags" && <JsonBlock value={selectedResource.tags} />}
              {selectedTab === "sku" && <JsonBlock value={selectedResource.sku} />}
              {selectedTab === "properties" && <JsonBlock value={selectedResource.properties} />}
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
