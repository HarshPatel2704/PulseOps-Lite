import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('pulseops_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const path = window.location.pathname;
      const publicAuthPage = path === '/login' || path === '/register';
      if (!publicAuthPage) {
        localStorage.removeItem('pulseops_token');
        localStorage.removeItem('pulseops_user');
        window.dispatchEvent(new CustomEvent('pulseops:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export default api;
