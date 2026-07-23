import { useEffect, useState } from "react";
import { api } from "../services/api";
import type { ScanRun } from "../types";

export function ScansPage() {
  const [scans, setScans] = useState<ScanRun[]>([]);

  useEffect(() => {
    api.scans().then(setScans);
  }, []);

  return (
    <>
      <div className="pageHeader">
        <div>
          <p className="eyebrow">Operations</p>
          <h1>Scan History</h1>
          <p>Inventory collection runs and ingestion status.</p>
        </div>
      </div>

      <section className="card">
        <div className="tableWrap">
          <table>
            <thead>
              <tr>
                <th>Scan ID</th>
                <th>Started</th>
                <th>Completed</th>
                <th>Status</th>
                <th>Subscriptions</th>
                <th>Resources</th>
                <th>Message</th>
              </tr>
            </thead>
            <tbody>
              {scans.map((scan) => (
                <tr key={scan.scan_id}>
                  <td>{scan.scan_id}</td>
                  <td>{new Date(scan.started_at).toLocaleString()}</td>
                  <td>{scan.completed_at ? new Date(scan.completed_at).toLocaleString() : "â€”"}</td>
                  <td><span className="statusGood">{scan.status}</span></td>
                  <td>{scan.subscriptions_scanned}</td>
                  <td>{scan.resources_collected}</td>
                  <td>{scan.message || "â€”"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
