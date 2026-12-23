import { ROLES } from './roles';

export const ROUTES = Object.freeze({
  login: '/login',
  platformDashboard: '/platform',
  organizations: '/platform/organizations',
  organizationDetails: '/platform/organizations/:organizationId',
  platformAnalytics: '/platform/analytics',
  platformHealth: '/platform/system-health',
  tenantDashboard: '/tenant',
  tenantRoutes: '/tenant/routes',
  tenantRouteDetails: '/tenant/routes/:routeDbId',
  tenantVersions: '/tenant/routes/:routeId/versions',
  tenantAnalytics: '/tenant/analytics',
  tenantPlayground: '/tenant/playground',
  tenantAudit: '/tenant/audit',
  tenantSettings: '/tenant/settings',
  forbidden: '/forbidden',
  notFound: '/404',
});

export const ROUTE_ACCESS = Object.freeze({
  platformDashboard: [ROLES.PLATFORM_ADMIN],
  organizations: [ROLES.PLATFORM_ADMIN],
  organizationDetails: [ROLES.PLATFORM_ADMIN],
  platformAnalytics: [ROLES.PLATFORM_ADMIN],
  platformHealth: [ROLES.PLATFORM_ADMIN],
  tenantDashboard: [ROLES.TENANT_ADMIN],
  tenantRoutes: [ROLES.TENANT_ADMIN],
  tenantRouteDetails: [ROLES.TENANT_ADMIN],
  tenantVersions: [ROLES.TENANT_ADMIN],
  tenantAnalytics: [ROLES.TENANT_ADMIN],
  tenantPlayground: [ROLES.TENANT_ADMIN],
  tenantAudit: [ROLES.TENANT_ADMIN],
  tenantSettings: [ROLES.TENANT_ADMIN],
});

export function getHomePath(role) {
  if (role === ROLES.PLATFORM_ADMIN) return ROUTES.platformDashboard;
  if (role === ROLES.TENANT_ADMIN) return ROUTES.tenantDashboard;
  return ROUTES.login;
}

export function getPostLoginPath(requestedLocation, role) {
  const homePath = getHomePath(role);
  const workspaceRoot = role === ROLES.PLATFORM_ADMIN
    ? ROUTES.platformDashboard
    : role === ROLES.TENANT_ADMIN ? ROUTES.tenantDashboard : null;
  const requestedPath = requestedLocation?.pathname;
  if (!workspaceRoot || typeof requestedPath !== 'string') return homePath;
  const belongsToWorkspace = requestedPath === workspaceRoot || requestedPath.startsWith(`${workspaceRoot}/`);
  if (!belongsToWorkspace) return homePath;
  return `${requestedPath}${requestedLocation.search || ''}${requestedLocation.hash || ''}`;
}
