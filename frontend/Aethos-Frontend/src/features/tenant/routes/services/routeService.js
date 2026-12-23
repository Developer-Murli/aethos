import { apiClient } from '../../../../services/api/apiClient';

export const routeService = {
  async list() { return (await apiClient.get('/tenant/routes')).data; },
  async get(id) { return (await apiClient.get(`/tenant/routes/${id}`)).data; },
  async create(payload) { return (await apiClient.post('/tenant/routes', payload)).data; },
  async update(id, payload) { return (await apiClient.put(`/tenant/routes/${id}`, payload)).data; },
  async changeStatus(id, active) {
    return (await apiClient.patch(`/tenant/routes/${id}/status`, { active })).data;
  },
  async remove(id) { return apiClient.delete(`/tenant/routes/${id}`); },
  async versions(routeId) {
    return (await apiClient.get(`/tenant/route-versions/${encodeURIComponent(routeId)}`)).data;
  },
  async auditRecords() { return (await apiClient.get('/tenant/audit-records')).data; },
};
