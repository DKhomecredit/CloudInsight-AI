import { useEffect, useMemo, useState } from "react";
import { useScope } from "../app/ScopeContext";
import { ResourceDrawer } from "../components/ResourceDrawer";
import { api } from "../services/api";
import type {
  LocationCount,
  Resource,
  SubscriptionCount,
  TypeCount,
} from "../types";

export function InventoryPage() {
  const [resources, setResources] = useState<Resource[]>([]);
  const { subscriptionId: globalSubscriptionId, region: globalRegion } = useScope();
  const [types, setTypes] = useState<TypeCount[]>([]);
  const [locations, setLocations] = useState<LocationCount[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionCount[]>([]);
  const [selected, setSelected] = useState<Resource | null>(null);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [subscriptionFilter, setSubscriptionFilter] = useState("");

  useEffect(() => {
    Promise.all([
      api.resources(),
      api.byType(),
      api.byLocation(),
      api.bySubscription(),
    ]).then(([resourceData, typeData, locationData, subscriptionData]) => {
      setResources(resourceData);
      setTypes(typeData);
      setLocations(locationData);
      setSubscriptions(subscriptionData);
    });
  }, []);

  async function openResource(resource: Resource) {
    setSelected(await api.resource(resource.resource_id));
  }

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
  }, [resources, search, typeFilter, locationFilter, subscriptionFilter, globalSubscriptionId, globalRegion]);

  return (
    <>
      <div className="pageHeader">
        <div>
          <p className="eyebrow">Inventory</p>
          <h1>Azure Resources</h1>
          <p>Search and explore the complete Azure estate across all subscriptions.</p>
        </div>
      </div>

      <section className="card">
        <div className="filters">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search resources" />
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="">All resource types</option>
            {types.map((item) => <option key={item.resource_type}>{item.resource_type}</option>)}
          </select>
          <select value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)}>
            <option value="">All regions</option>
            {locations.map((item) => <option key={item.location}>{item.location}</option>)}
          </select>
          <select value={subscriptionFilter} onChange={(e) => setSubscriptionFilter(e.target.value)}>
            <option value="">All subscriptions</option>
            {subscriptions.map((item) => (
              <option key={item.subscription_id} value={item.subscription_id}>{item.name}</option>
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
                <th>Subscription</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.resource_id} className="clickableRow" onClick={() => openResource(item)}>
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

      <ResourceDrawer resource={selected} onClose={() => setSelected(null)} />
    </>
  );
}

