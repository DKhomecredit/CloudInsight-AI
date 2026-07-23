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
  tags?: Record<string, unknown>;
};

function App() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [resources, setResources] = useState<Resource[]>([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  async function load() {
    try {
      const [summaryResponse, resourceResponse] = await Promise.all([
        fetch("http://localhost:8000/api/v1/inventory/summary"),
        fetch("http://localhost:8000/api/v1/resources?limit=1000"),
      ]);

      if (!summaryResponse.ok || !resourceResponse.ok) {
        throw new Error("Unable to load inventory from the backend.");
      }

      setSummary(await summaryResponse.json());
      setResources(await resourceResponse.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    }
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const value = search.toLowerCase().trim();
    if (!value) return resources;
    return resources.filter((item) =>
      [item.name, item.resource_type, item.resource_group, item.location]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(value))
    );
  }, [resources, search]);

  return (
    <main className="page">
      <header className="hero">
        <div>
          <p className="eyebrow">Enterprise Cloud Intelligence Platform</p>
          <h1>CloudInsight AI</h1>
          <p>Azure multi-subscription inventory — Sprint 1 Complete.</p>
        </div>
        <button onClick={load}>Refresh</button>
      </header>

      {error && <div className="error">{error}</div>}

      <section className="metrics">
        <article><span>Subscriptions</span><strong>{summary?.subscriptions ?? 0}</strong></article>
        <article><span>Resource Groups</span><strong>{summary?.resource_groups ?? 0}</strong></article>
        <article><span>Resources</span><strong>{summary?.resources ?? 0}</strong></article>
        <article><span>Resource Types</span><strong>{summary?.resource_types ?? 0}</strong></article>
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
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, type, group or region"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="empty">
            <h3>No Azure resources found</h3>
            <p>
              Run <code>.\scripts\scan-azure.ps1</code> from PowerShell.
            </p>
          </div>
        ) : (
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
                  <tr key={item.resource_id}>
                    <td>{item.name}</td>
                    <td>{item.resource_type}</td>
                    <td>{item.resource_group || "—"}</td>
                    <td>{item.location || "—"}</td>
                    <td className="mono">{item.subscription_id}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
