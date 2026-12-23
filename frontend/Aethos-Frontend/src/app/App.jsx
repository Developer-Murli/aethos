import { Navigate, Route, Routes, Link } from "react-router-dom";
import { ArrowLeft, Home, ShieldAlert } from "lucide-react";
import { Toaster } from "sonner";
import { useAuth } from "../hooks/useAuth";
import { ROUTES, ROUTE_ACCESS, getHomePath } from "../config/access.config";
import GuestRoute from "./routes/GuestRoute";
import ProtectedRoute from "./routes/ProtectedRoute";
import DashboardLayout from "../components/layout/DashboardLayout";
import LoginPage from "../features/auth/pages/LoginPage";
import PlatformDashboard from "../features/platform/dashboard/PlatformDashboard";
import OrganizationsPage from "../features/platform/organizations/pages/OrganizationsPage";
import OrganizationDetailsPage from "../features/platform/organizations/pages/OrganizationDetailsPage";
import TenantDashboard from "../features/tenant/dashboard/TenantDashboard";
import RoutesPage from "../features/tenant/routes/pages/RoutesPage";
import RouteVersionsPage from "../features/tenant/route-versions/pages/RouteVersionsPage";
import AuditPage from "../features/tenant/audit/pages/AuditPage";
import OrganizationSettingsPage from "../features/tenant/organization/pages/OrganizationSettingsPage";
import AnalyticsPage from "../features/analytics/pages/AnalyticsPage";
import SystemHealthPage from "../features/platform/operations/pages/SystemHealthPage";
import ApiPlaygroundPage from "../features/tenant/playground/pages/ApiPlaygroundPage";
import RouteDetailsPage from "../features/tenant/routes/pages/RouteDetailsPage";
import { useTheme } from "./providers/ThemeProvider";

function HomeRedirect() {
  const { isAuthenticated, role } = useAuth();
  return (
    <Navigate to={isAuthenticated ? getHomePath(role) : ROUTES.login} replace />
  );
}

function AccessDeniedPage() {
  const { role } = useAuth();
  return (
    <div className="standalone-state">
      <div className="standalone-icon">
        <ShieldAlert size={28} />
      </div>
      <span className="eyebrow">403 · ACCESS DENIED</span>
      <h1>This area is outside your role.</h1>
      <p>
        Your current account does not have access to this workspace. Ask your
        platform administrator if you believe this is incorrect.
      </p>
      <Link className="btn btn-primary" to={getHomePath(role)}>
        <Home size={15} />
        Back to my workspace
      </Link>
    </div>
  );
}

function NotFoundPage() {
  return (
    <div className="standalone-state">
      <div className="standalone-icon">
        <Home size={28} />
      </div>
      <span className="eyebrow">404 · PAGE NOT FOUND</span>
      <h1>We couldn’t find that page.</h1>
      <p>The URL may be incorrect, or the page may have moved.</p>
      <Link className="btn btn-primary" to="/">
        <ArrowLeft size={15} />
        Return to Aethos
      </Link>
    </div>
  );
}

export default function App() {
  const { theme } = useTheme();

  return (
    <>
      <Toaster position="top-right" closeButton richColors theme={theme} />
      <Routes>
        <Route element={<GuestRoute />}>
          <Route path={ROUTES.login} element={<LoginPage />} />
        </Route>
        <Route path="/" element={<HomeRedirect />} />

        <Route
          element={
            <ProtectedRoute allowedRoles={ROUTE_ACCESS.platformDashboard} />
          }
        >
          <Route element={<DashboardLayout />}>
            <Route
              path={ROUTES.platformDashboard}
              element={<PlatformDashboard />}
            />
            <Route
              path={ROUTES.organizations}
              element={<OrganizationsPage />}
            />
            <Route
              path={ROUTES.organizationDetails}
              element={<OrganizationDetailsPage />}
            />
            <Route path={ROUTES.platformAnalytics} element={<AnalyticsPage />} />
            <Route path={ROUTES.platformHealth} element={<SystemHealthPage />} />
          </Route>
        </Route>

        <Route
          element={
            <ProtectedRoute allowedRoles={ROUTE_ACCESS.tenantDashboard} />
          }
        >
          <Route element={<DashboardLayout />}>
            <Route
              path={ROUTES.tenantDashboard}
              element={<TenantDashboard />}
            />
            <Route path={ROUTES.tenantRoutes} element={<RoutesPage />} />
            <Route path={ROUTES.tenantRouteDetails} element={<RouteDetailsPage />} />
            <Route path={ROUTES.tenantAnalytics} element={<AnalyticsPage />} />
            <Route path={ROUTES.tenantPlayground} element={<ApiPlaygroundPage />} />
            <Route
              path={ROUTES.tenantVersions}
              element={<RouteVersionsPage />}
            />
            <Route path={ROUTES.tenantAudit} element={<AuditPage />} />
            <Route
              path={ROUTES.tenantSettings}
              element={<OrganizationSettingsPage />}
            />
          </Route>
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path={ROUTES.forbidden} element={<AccessDeniedPage />} />
        </Route>
        <Route path="/404" element={<NotFoundPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}
