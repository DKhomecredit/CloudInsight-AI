import { useEffect, useMemo, useState } from "react";
import { api } from "../services/api";
import type { LocationCount, SubscriptionCount } from "../types";
import { useScope } from "../app/ScopeContext";

export function ScopeBar() {
  const [subscriptions, setSubscriptions] = useState<SubscriptionCount[]>([]);
  const [locations, setLocations] = useState<LocationCount[]>([]);
  const {
    subscriptionId,
    region,
    setSubscriptionId,
    setRegion,
  } = useScope();

  useEffect(() => {
    Promise.all([api.bySubscription(), api.byLocation()]).then(
      ([subscriptionData, locationData]) => {
        setSubscriptions(subscriptionData);
        setLocations(locationData);
      },
    );
  }, []);

  const selectedSubscription = useMemo(
    () =>
      subscriptions.find(
        (item) => item.subscription_id === subscriptionId,
      ),
    [subscriptions, subscriptionId],
  );

  return (
    <div className="scopeBar">
      <div>
        <span>Global scope</span>
        <strong>
          {selectedSubscription?.name || "All subscriptions"}
          {region ? ` Â· ${region}` : ""}
        </strong>
      </div>

      <div className="scopeControls">
        <select
          value={subscriptionId}
          onChange={(event) => setSubscriptionId(event.target.value)}
        >
          <option value="">All subscriptions</option>
          {subscriptions.map((item) => (
            <option key={item.subscription_id} value={item.subscription_id}>
              {item.name}
            </option>
          ))}
        </select>

        <select value={region} onChange={(event) => setRegion(event.target.value)}>
          <option value="">All regions</option>
          {locations.map((item) => (
            <option key={item.location} value={item.location}>
              {item.location}
            </option>
          ))}
        </select>

        {(subscriptionId || region) && (
          <button
            onClick={() => {
              setSubscriptionId("");
              setRegion("");
            }}
          >
            Clear scope
          </button>
        )}
      </div>
    </div>
  );
}
