import { useEffect, useMemo, useState } from "react";
import { MetricCard } from "../components/MetricCard";
import { useScope } from "../app/ScopeContext";
import { api } from "../services/api";
import type { SubscriptionSummary } from "../types";

export function SubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState<SubscriptionSummary[]>([]);
  const { subscriptionId } = useScope();

  useEffect(() => {
    api.subscriptionSummary().then(setSubscriptions);
  }, []);

  const filtered = useMemo(
    () =>
      subscriptionId
        ? subscriptions.filter(
            (item) => item.subscription_id === subscriptionId,
          )
        : subscriptions,
    [subscriptions, subscriptionId],
  );

  const totals = useMemo(
    () => ({
      resources: filtered.reduce((sum, item) => sum + item.resource_count, 0),
      groups: filtered.reduce(
        (sum, item) => sum + item.resource_group_count,
        0,
      ),
      types: filtered.reduce(
        (sum, item) => sum + item.resource_type_count,
        0,
      ),
    }),
    [filtered],
  );

  return (
    <>
      <div className="pageHeader">
        <div>
          <p className="eyebrow">Inventory</p>
          <h1>Subscriptions</h1>
          <p>Subscription-level estate, resource, and governance visibility.</p>
        </div>
      </div>

      <section className="metrics">
        <MetricCard label="Subscriptions" value={filtered.length} />
        <MetricCard label="Resources" value={totals.resources} />
        <MetricCard label="Resource Groups" value={totals.groups} />
        <MetricCard label="Resource Types" value={totals.types} />
      </section>

      <section className="card">
        <div className="tableWrap">
          <table>
            <thead>
              <tr>
                <th>Subscription</th>
                <th>State</th>
                <th>Resource Groups</th>
                <th>Resources</th>
                <th>Resource Types</th>
                <th>Last Seen</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.subscription_id}>
                  <td>
                    <strong>{item.name}</strong>
                    <div className="mono secondaryText">
                      {item.subscription_id}
                    </div>
                  </td>
                  <td>
                    <span className="statusGood">{item.state}</span>
                  </td>
                  <td>{item.resource_group_count}</td>
                  <td>{item.resource_count}</td>
                  <td>{item.resource_type_count}</td>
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
