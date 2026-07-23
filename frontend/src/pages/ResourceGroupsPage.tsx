import { useEffect, useMemo, useState } from "react";
import { MetricCard } from "../components/MetricCard";
import { useScope } from "../app/ScopeContext";
import { api } from "../services/api";
import type { ResourceGroupSummary } from "../types";

export function ResourceGroupsPage() {
  const [groups, setGroups] = useState<ResourceGroupSummary[]>([]);
  const [search, setSearch] = useState("");
  const { subscriptionId, region } = useScope();

  useEffect(() => {
    api.resourceGroups().then(setGroups);
  }, []);

  const filtered = useMemo(() => {
    const value = search.toLowerCase().trim();

    return groups.filter((item) => {
      const matchesSearch =
        !value ||
        [item.name, item.subscription_name, item.location]
          .filter(Boolean)
          .some((field) =>
            String(field).toLowerCase().includes(value),
          );

      return (
        matchesSearch &&
        (!subscriptionId || item.subscription_id === subscriptionId) &&
        (!region || item.location === region)
      );
    });
  }, [groups, search, subscriptionId, region]);

  const resourceTotal = useMemo(
    () => filtered.reduce((sum, item) => sum + item.resource_count, 0),
    [filtered],
  );

  return (
    <>
      <div className="pageHeader">
        <div>
          <p className="eyebrow">Inventory</p>
          <h1>Resource Groups</h1>
          <p>Business and technical organization of Azure resources.</p>
        </div>
      </div>

      <section className="metrics">
        <MetricCard label="Resource Groups" value={filtered.length} />
        <MetricCard label="Resources" value={resourceTotal} />
        <MetricCard
          label="Regions"
          value={new Set(filtered.map((item) => item.location)).size}
        />
        <MetricCard
          label="Subscriptions"
          value={new Set(filtered.map((item) => item.subscription_id)).size}
        />
      </section>

      <section className="card">
        <div className="filters singleSearch">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search resource groups"
          />
        </div>

        <div className="tableWrap">
          <table>
            <thead>
              <tr>
                <th>Resource Group</th>
                <th>Subscription</th>
                <th>Region</th>
                <th>Resources</th>
                <th>Tag Count</th>
                <th>Last Seen</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.resource_group_id}>
                  <td>
                    <strong>{item.name}</strong>
                    <div className="mono secondaryText">
                      {item.resource_group_id}
                    </div>
                  </td>
                  <td>{item.subscription_name || item.subscription_id}</td>
                  <td>{item.location || "â€”"}</td>
                  <td>{item.resource_count}</td>
                  <td>{Object.keys(item.tags || {}).length}</td>
                  <td>
                    {item.last_seen_at
                      ? new Date(item.last_seen_at).toLocaleString()
                      : "â€”"}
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
