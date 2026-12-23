import { analyticsClient } from '../../../services/api/apiClient';

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== ''),
  );
}

export const analyticsService = {
  async summary(params = {}) {
    return (await analyticsClient.get('/summary', { params: cleanParams(params) })).data;
  },
  async outcomes(params = {}) {
    return (await analyticsClient.get('/outcomes', { params: cleanParams(params) })).data;
  },
  async routes(params = {}) {
    return (await analyticsClient.get('/routes', { params: cleanParams(params) })).data;
  },
};
