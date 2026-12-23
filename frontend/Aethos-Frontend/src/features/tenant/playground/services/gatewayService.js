import { gatewayClient } from '../../../../services/api/apiClient';

export const gatewayService = {
  async send({ method, path, headers = {}, body }) {
    return gatewayClient.request({
      method,
      url: path,
      headers,
      ...(body !== undefined && body !== '' ? { data: body } : {}),
      transformResponse: [(data) => {
        if (typeof data !== 'string') return data;
        try { return JSON.parse(data); } catch { return data; }
      }],
    });
  },
};
