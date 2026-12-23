import axios from 'axios';
import { getStoredAccessToken } from '../auth/authStorage';

const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

function attachSessionToken(config) {
  const token = getStoredAccessToken();

  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  } else if (config.headers?.Authorization) {
    delete config.headers.Authorization;
  }

  return config;
}

function handleUnauthorized(error) {
  if (error.response?.status === 401 && unauthorizedHandler) {
    unauthorizedHandler();
  }

  return Promise.reject(error);
}

export const apiClient = axios.create({
  baseURL: configuredBaseUrl || '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 20000,
});
apiClient.interceptors.request.use(attachSessionToken);
apiClient.interceptors.response.use((response) => response, handleUnauthorized);

// Analytics is a separate Spring Boot service behind the same-origin proxy.
// It receives the same signed management JWT, but has its own base path.
export const analyticsClient = axios.create({
  baseURL: import.meta.env.VITE_ANALYTICS_API_BASE_URL?.trim() || '/api/analytics',
  headers: { 'Content-Type': 'application/json' },
  timeout: 20000,
});
analyticsClient.interceptors.request.use(attachSessionToken);
analyticsClient.interceptors.response.use((response) => response, handleUnauthorized);

// Health endpoints are intentionally unauthenticated in the supplied services.
export const healthClient = axios.create({
  baseURL: import.meta.env.VITE_HEALTH_BASE_URL?.trim() || '',
  timeout: 8000,
});

// Do not attach the Management JWT automatically to Gateway traffic. The
// Gateway currently permits all requests in its supplied SecurityConfig and
// forwards incoming Authorization headers to downstream targets. Playground
// authorization headers must therefore be supplied explicitly by its operator.
export const gatewayClient = axios.create({
  baseURL: import.meta.env.VITE_GATEWAY_BASE_URL?.trim() || '/gateway',
  timeout: 60000,
  headers: { Accept: 'application/json, text/plain, */*' },
});
