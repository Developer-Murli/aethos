import { apiClient } from '../../../../services/api/apiClient';

const root = '/platform/organizations';

export const organizationService = {
  async list() { return (await apiClient.get(root)).data; },
  async get(id) { return (await apiClient.get(`${root}/${id}`)).data; },
  async create(payload) { return (await apiClient.post(root, payload)).data; },
  async update(id, payload) { return (await apiClient.put(`${root}/${id}`, payload)).data; },
  async changeStatus(id, status) { return (await apiClient.patch(`${root}/${id}/status`, { status })).data; },
  async remove(id) { return apiClient.delete(`${root}/${id}`); },
  async getTenantAdmin(organizationId) { return (await apiClient.get(`${root}/${organizationId}/tenant-admin`)).data; },
  async createTenantAdmin(organizationId, payload) {
    return (await apiClient.post(`${root}/${organizationId}/tenant-admin`, payload)).data;
  },
  async updateTenantAdmin(organizationId, payload) {
    return (await apiClient.put(`${root}/${organizationId}/tenant-admin`, payload)).data;
  },
  async deleteTenantAdmin(organizationId) {
    return apiClient.delete(`${root}/${organizationId}/tenant-admin`);
  },
};
