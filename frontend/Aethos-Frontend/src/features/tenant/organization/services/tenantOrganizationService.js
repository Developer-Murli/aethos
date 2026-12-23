import { apiClient } from '../../../../services/api/apiClient';

export const tenantOrganizationService = {
  async getOwn() { return (await apiClient.get('/tenant/organization')).data; },
  async updateOwn(payload) { return (await apiClient.put('/tenant/organization', payload)).data; },
};
