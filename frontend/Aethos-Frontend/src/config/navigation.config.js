import {
  Activity, Building2, BarChart3, Gauge, LayoutDashboard,
  Network, Settings2, TerminalSquare,
} from 'lucide-react';
import { ROLES } from './roles';
import { ROUTES } from './access.config';

export const NAVIGATION = [
  {
    section: 'PLATFORM',
    roles: [ROLES.PLATFORM_ADMIN],
    items: [
      { label: 'Overview', to: ROUTES.platformDashboard, icon: LayoutDashboard },
      { label: 'Organizations', to: ROUTES.organizations, icon: Building2 },
      { label: 'Platform analytics', to: ROUTES.platformAnalytics, icon: BarChart3 },
      { label: 'System health', to: ROUTES.platformHealth, icon: Gauge },
    ],
  },
  {
    section: 'API MANAGEMENT',
    roles: [ROLES.TENANT_ADMIN],
    items: [
      { label: 'Overview', to: ROUTES.tenantDashboard, icon: LayoutDashboard },
      { label: 'API routes', to: ROUTES.tenantRoutes, icon: Network },
      { label: 'Traffic analytics', to: ROUTES.tenantAnalytics, icon: BarChart3 },
      { label: 'API Playground', to: ROUTES.tenantPlayground, icon: TerminalSquare },
    ],
  },
  {
    section: 'ORGANIZATION',
    roles: [ROLES.TENANT_ADMIN],
    items: [
      { label: 'Audit log', to: ROUTES.tenantAudit, icon: Activity },
      { label: 'Organization settings', to: ROUTES.tenantSettings, icon: Settings2 },
    ],
  },
];
