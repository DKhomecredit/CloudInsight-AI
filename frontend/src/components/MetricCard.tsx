import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";

type Props = {
  label: string;
  value: string | number;
  helper?: string;
  to?: string;
  icon?: ReactNode;
};

export function MetricCard({ label, value, helper, to, icon }: Props) {
  const navigate = useNavigate();

  return (
    <article
      className={to ? "metricCard clickableMetric" : "metricCard"}
      onClick={() => to && navigate(to)}
      role={to ? "button" : undefined}
      tabIndex={to ? 0 : undefined}
      onKeyDown={(event) => {
        if (to && (event.key === "Enter" || event.key === " ")) {
          navigate(to);
        }
      }}
    >
      <div className="metricTop">
        <span>{label}</span>
        {icon && <span className="metricIcon">{icon}</span>}
      </div>
      <strong>{value}</strong>
      {helper && <small>{helper}</small>}
      {to && <div className="metricLink">View details â†’</div>}
    </article>
  );
}
