import { healthClient } from '../api/apiClient';

export const healthService = {
  async management() {
    return (await healthClient.get('/health/management')).data;
  },
  async gateway() {
    return (await healthClient.get('/health/gateway')).data;
  },
  async analytics() {
    return (await healthClient.get('/health/analytics')).data;
  },
  async all() {
    const [management, gateway, analytics] = await Promise.allSettled([
      this.management(),
      this.gateway(),
      this.analytics(),
    ]);
    return { management, gateway, analytics, checkedAt: new Date().toISOString() };
  },
};
