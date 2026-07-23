import { useState } from "react";
import type { Resource } from "../types";

type Props = {
  resource: Resource | null;
  onClose: () => void;
};

function JsonBlock({ value }: { value?: Record<string, unknown> }) {
  if (!value || Object.keys(value).length === 0) {
    return <p className="muted">No data available</p>;
  }

  return <pre>{JSON.stringify(value, null, 2)}</pre>;
}

export function ResourceDrawer({ resource, onClose }: Props) {
  const [tab, setTab] = useState<"overview" | "tags" | "sku" | "properties">(
    "overview",
  );

  if (!resource) return null;

  return (
    <div className="drawerOverlay" onClick={onClose}>
      <aside className="drawer" onClick={(event) => event.stopPropagation()}>
        <div className="drawerHeader">
          <div>
            <p className="eyebrow">Resource 360</p>
            <h2>{resource.name}</h2>
            <p>{resource.resource_type}</p>
          </div>
          <button onClick={onClose}>Close</button>
        </div>

        <div className="tabs">
          {(["overview", "tags", "sku", "properties"] as const).map((item) => (
            <button
              key={item}
              className={tab === item ? "active" : ""}
              onClick={() => setTab(item)}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="drawerBody">
          {tab === "overview" && (
            <dl className="detailGrid">
              <dt>Resource ID</dt><dd className="mono">{resource.resource_id}</dd>
              <dt>Subscription</dt><dd className="mono">{resource.subscription_id}</dd>
              <dt>Resource Group</dt><dd>{resource.resource_group || "â€”"}</dd>
              <dt>Region</dt><dd>{resource.location || "â€”"}</dd>
              <dt>Kind</dt><dd>{resource.kind || "â€”"}</dd>
              <dt>First Seen</dt><dd>{resource.first_seen_at ? new Date(resource.first_seen_at).toLocaleString() : "â€”"}</dd>
              <dt>Last Seen</dt><dd>{resource.last_seen_at ? new Date(resource.last_seen_at).toLocaleString() : "â€”"}</dd>
            </dl>
          )}

          {tab === "tags" && <JsonBlock value={resource.tags} />}
          {tab === "sku" && <JsonBlock value={resource.sku} />}
          {tab === "properties" && <JsonBlock value={resource.properties} />}
        </div>
      </aside>
    </div>
  );
}
