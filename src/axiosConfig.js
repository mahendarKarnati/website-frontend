import axios from 'axios';
import { getApiErrorMessage } from './apiError';
import { backendUrl } from './backendUrl';
import { notify } from './toast';

const api = axios.create({ baseURL: backendUrl('/api'), timeout: 15000 });
const writeMessages = {
  post: 'Created successfully.',
  put: 'Changes saved.',
  patch: 'Changes saved.',
  delete: 'Removed successfully.',
};
const publicAuth = new Set(['/auth/login', '/auth/register']);

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token && !publicAuth.has(config.url)) config.headers.Authorization = 'Bearer ' + token;
  return config;
});

api.interceptors.response.use((response) => {
  const { method, toast } = response.config;
  if (toast !== false && writeMessages[method]) notify(toast?.success || writeMessages[method]);
  return response;
}, (error) => {
  const config = error.config;
  if (error.response?.status === 401 && config?.headers?.Authorization === 'Bearer ' + localStorage.getItem('token')) {
    window.dispatchEvent(new Event('store:session-expired'));
  } else if (!axios.isCancel(error) && config?.toast !== false && writeMessages[config?.method]) {
    notify(getApiErrorMessage(error, config.toast?.error || 'Could not save the change.'), 'error');
  }
  return Promise.reject(error);
});

export default api;
