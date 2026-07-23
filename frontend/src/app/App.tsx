import { BrowserRouter, Route, Routes } from "react-router-dom";
import { ScopeProvider } from "./ScopeContext";
import { MainLayout } from "../layouts/MainLayout";
import { DashboardPage } from "../pages/DashboardPage";
import { GovernancePage } from "../pages/GovernancePage";
import { HygienePage } from "../pages/HygienePage";
import { InventoryPage } from "../pages/InventoryPage";
import { ModuleLandingPage } from "../pages/ModuleLandingPage";
import { RecommendationsPage } from "../pages/RecommendationsPage";
import { ResourceGroupsPage } from "../pages/ResourceGroupsPage";
import { ScansPage } from "../pages/ScansPage";
import { SubscriptionsPage } from "../pages/SubscriptionsPage";

export function App() {
  return (
    <ScopeProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<MainLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="/inventory" element={<InventoryPage />} />
            <Route path="/subscriptions" element={<SubscriptionsPage />} />
            <Route path="/resource-groups" element={<ResourceGroupsPage />} />
            <Route path="/governance" element={<GovernancePage />} />
            <Route path="/hygiene" element={<HygienePage />} />
            <Route path="/scans" element={<ScansPage />} />
            <Route path="/recommendations" element={<RecommendationsPage />} />

            <Route
              path="/finops"
              element={
                <ModuleLandingPage
                  title="FinOps"
                  description="Cost visibility, optimization, forecasting, and financial accountability."
                  cards={[
                    { title: "Cost Overview", description: "Analyze cloud spend by subscription, service, region, and resource.", to: "/finops/cost", status: "Next release" },
                    { title: "Savings Opportunities", description: "Rightsizing, idle-resource, reservation, and savings-plan recommendations.", to: "/recommendations", status: "Available" },
                    { title: "Budgets and Forecasts", description: "Budget tracking, variance analysis, and future spend projections.", to: "/finops/budgets", status: "Planned" },
                  ]}
                />
              }
            />

            <Route
              path="/security"
              element={
                <ModuleLandingPage
                  title="Security"
                  description="Security posture, compliance, findings, and remediation intelligence."
                  cards={[
                    { title: "Security Posture", description: "Unified Azure security posture and prioritized findings.", to: "/security/posture", status: "Next release" },
                    { title: "Compliance", description: "Regulatory and policy-aligned compliance reporting.", to: "/security/compliance", status: "Planned" },
                    { title: "Remediation", description: "Guided remediation and workflow tracking.", to: "/recommendations", status: "Available foundation" },
                  ]}
                />
              }
            />

            <Route
              path="/monitoring"
              element={
                <ModuleLandingPage
                  title="Monitoring"
                  description="Metrics, alerts, logs, health, and operational intelligence."
                  cards={[
                    { title: "Service Health", description: "Resource availability and service-health visibility.", to: "/monitoring/health", status: "Planned" },
                    { title: "Alerts", description: "Centralized alert inventory and severity analysis.", to: "/monitoring/alerts", status: "Planned" },
                    { title: "Performance", description: "Performance trends and bottleneck detection.", to: "/monitoring/performance", status: "Planned" },
                  ]}
                />
              }
            />

            <Route
              path="/copilot"
              element={
                <ModuleLandingPage
                  title="AI Copilot"
                  description="Natural-language cloud intelligence and guided remediation."
                  cards={[
                    { title: "Ask CloudInsight", description: "Ask questions about inventory, governance, cost, and risk.", to: "/copilot/chat", status: "Planned" },
                    { title: "Explain Finding", description: "AI-generated explanations and recommended actions.", to: "/recommendations", status: "Foundation ready" },
                  ]}
                />
              }
            />

            <Route
              path="/reports"
              element={
                <ModuleLandingPage
                  title="Reports"
                  description="Executive, technical, compliance, and operational reporting."
                  cards={[
                    { title: "Executive Report", description: "Leadership summary of cloud estate, governance, and optimization.", to: "/reports/executive", status: "Planned" },
                    { title: "Inventory Export", description: "Export Azure inventory and findings.", to: "/inventory", status: "Foundation ready" },
                    { title: "Governance Report", description: "Tagging and policy compliance reporting.", to: "/governance", status: "Available" },
                  ]}
                />
              }
            />

            <Route
              path="/administration"
              element={
                <ModuleLandingPage
                  title="Administration"
                  description="Platform configuration, integrations, roles, and data collection controls."
                  cards={[
                    { title: "Azure Connections", description: "Manage tenants, subscriptions, and collection scope.", to: "/subscriptions", status: "Available" },
                    { title: "Scan Management", description: "Review collection history and operational status.", to: "/scans", status: "Available" },
                    { title: "Tagging Standards", description: "Configure mandatory enterprise tags.", to: "/governance", status: "Available foundation" },
                  ]}
                />
              }
            />
          </Route>
        </Routes>
      </BrowserRouter>
    </ScopeProvider>
  );
}
