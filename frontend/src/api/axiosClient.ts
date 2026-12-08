import axios from 'axios';
import qs from 'qs';
export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:1337';
export const TOKEN_KEY = 'jwt';
export const SESSION_EXPIRED_EVENT = 'auth:expired';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  paramsSerializer: (params) => qs.stringify(params, { encodeValuesOnly: true }),
});

// 1) Attach the JWT to authenticated requests, not login/register calls
api.interceptors.request.use((config) => {
  if (config.url?.startsWith('/auth/')) {
    return config;
  }

  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 2) If the token is rejected, clear it and go to the login page
// If the token is rejected, tell the app (AuthProvider logs the user out)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthCall = error.config?.url?.startsWith('/auth/');
    if (error.response?.status === 401 && !isAuthCall) {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  }
);

/** Turns a Strapi upload path like /uploads/a.jpg into a full URL */
export const mediaUrl = (url?: string | null): string => {
  if (!url) return '';
  return url.startsWith('http') ? url : `${API_URL}${url}`;
};

/** Pulls a readable message out of any error */
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.error?.message ?? error.message;
  }
  return error instanceof Error ? error.message : 'Something went wrong';
}

export default api;