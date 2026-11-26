import axios from 'axios';
import { refreshSocketAuth } from './socket';

const isAbsoluteHttpUrl = (value) => /^https?:\/\//i.test(String(value || '').trim());

export const resolveApiBaseUrl = (rawUrl, { isProd = import.meta.env.PROD } = {}) => {
  const cleaned = String(rawUrl || '').trim().replace(/\/+$/, '');

  if (!cleaned || cleaned === '/api') {
    return isProd ? '' : '/api';
  }

  if (!isAbsoluteHttpUrl(cleaned)) {
    if (isProd) {
      return '';
    }
    const withLeadingSlash = cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
    return `${withLeadingSlash.replace(/(?:\/api)+$/i, '')}/api`;
  }

  const withoutDuplicateApi = cleaned.replace(/(?:\/api)+$/i, '');
  return `${withoutDuplicateApi}/api`;
};

export const API_BASE_URL = resolveApiBaseUrl(import.meta.env.VITE_API_URL);
export const isApiConfigured = import.meta.env.PROD
  ? isAbsoluteHttpUrl(API_BASE_URL)
  : Boolean(API_BASE_URL);

if (import.meta.env.PROD && !isApiConfigured) {
  console.error(
    '[SmartQ API] VITE_API_URL must be set to your backend HTTPS URL (for example, https://your-backend.onrender.com). Relative "/api" URLs are disabled in production.'
  );
}

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: validate production URL, prevent duplicate /api prefixes, attach JWT
api.interceptors.request.use(
  (config) => {
    const effectiveBase = config.baseURL ?? API_BASE_URL;
    if (import.meta.env.PROD && !isAbsoluteHttpUrl(effectiveBase) && !isAbsoluteHttpUrl(config.url)) {
      return Promise.reject(
        new Error(
          'Production API URL is not configured. Set VITE_API_URL to your Render backend URL.'
        )
      );
    }

    if (typeof config.url === 'string' && !isAbsoluteHttpUrl(config.url)) {
      const normalizedPath = config.url.startsWith('/') ? config.url : `/${config.url}`;
      if (/\/api$/i.test(String(effectiveBase)) && /^\/api(?:\/|$)/i.test(normalizedPath)) {
        config.url = normalizedPath.replace(/^\/api(?=\/|$)/i, '') || '/';
      } else {
        config.url = normalizedPath;
      }
    }

    const token = localStorage.getItem('smartq_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle 401s and token refreshing
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

const clearAuthStorage = () => {
  localStorage.removeItem('smartq_token');
  localStorage.removeItem('smartq_session');
};

api.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest?._retry) {
      const url = originalRequest?.url || '';
      if (
        url.includes('/auth/login') ||
        url.includes('/auth/refresh') ||
        url.includes('/auth/super-admin/setup')
      ) {
        return Promise.reject(error.response?.data || error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        if (import.meta.env.PROD && !isAbsoluteHttpUrl(API_BASE_URL)) {
          throw new Error('Production API URL (VITE_API_URL) is not configured.');
        }

        const refreshResponse = await axios.post(
          `${API_BASE_URL}/auth/refresh`,
          {},
          { withCredentials: true }
        );

        const newAccessToken = refreshResponse.data?.data?.accessToken;
        if (newAccessToken) {
          localStorage.setItem('smartq_token', newAccessToken);
          api.defaults.headers.common.Authorization = `Bearer ${newAccessToken}`;
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          refreshSocketAuth();
          processQueue(null, newAccessToken);
          return api(originalRequest);
        }
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        clearAuthStorage();
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error.response?.data || error);
  }
);

export default api;
