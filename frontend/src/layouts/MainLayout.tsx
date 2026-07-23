import { NavLink, Outlet } from "react-router-dom";
import { ScopeBar } from "../components/ScopeBar";

const navigation = [
  { path: "/", label: "Executive Dashboard", icon: "Ã¢â€”Â«" },
  { path: "/inventory", label: "Inventory", icon: "Ã¢â€“Â¦" },
  { path: "/subscriptions", label: "Subscriptions", icon: "Ã¢â€”â€°" },
  { path: "/resource-groups", label: "Resource Groups", icon: "Ã¢â€“Â£" },
  { path: "/governance", label: "Governance", icon: "Ã¢Å“â€œ" },
  { path: "/scans", label: "Scan History", icon: "Ã¢â€ Â»" },
  { path: "/finops", label: "FinOps", icon: "$" },
  { path: "/security", label: "Security", icon: "Ã¢â€”Ë†" },
  { path: "/monitoring", label: "Monitoring", icon: "Ã¢Å’Â" },
  { path: "/recommendations", label: "Recommendations", icon: "Ã¢Ëœâ€¦" },
  { path: "/copilot", label: "AI Copilot", icon: "Ã¢Å“Â¦" },
  { path: "/reports", label: "Reports", icon: "Ã¢â€“Â¤" },
  { path: "/administration", label: "Administration", icon: "Ã¢Å¡â„¢" },
];

export function MainLayout() {
  return (
    <div className="appShell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brandMark">CI</div>
          <div>
            <strong>CloudInsight AI</strong>
            <span>Enterprise Cloud Intelligence</span>
          </div>
        </div>

        <nav>
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              className={({ isActive }) => (isActive ? "navItem active" : "navItem")}
            >
              <span className="navIcon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="mainArea">
        <header className="topBar">
          <div>
            <p>AzureCloud</p>
            <strong>HC Consumer Finance Philippines</strong>
          </div>
          <div className="topBarActions">
            <span className="statusDot" />
            <span>Connected</span>
            <button>Durgesh Rathore</button>
          </div>
        </header>

        <ScopeBar />
        <section className="contentArea">
          <Outlet />
        </section>
      </div>
    </div>
  );
}



