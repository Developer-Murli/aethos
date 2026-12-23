export function getApiError(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data) {
    const body = error.response.data;
    if (typeof body === 'string' && body.trim()) return body;
    if (body.message) return body.message;
    if (body.detail) return body.detail;
    if (body.error) return body.error;
    if (body.errors && typeof body.errors === 'object') {
      const first = Object.values(body.errors).flat().find(Boolean);
      if (first) return String(first);
    }
  }

  if (error?.response?.status === 403) return 'You do not have access to perform this action.';
  if (error?.response?.status === 404) return 'The requested resource was not found.';
  if (error?.response?.status === 409) return 'This record conflicts with an existing record.';
  if (error?.code === 'ECONNABORTED') return 'The request timed out. Check the backend and try again.';
  if (!error?.response) return 'Cannot reach the API Management Service. Check that it is running on port 8082.';
  return fallback;
}

export function getStatusCode(error) {
  return error?.response?.status ?? null;
}
