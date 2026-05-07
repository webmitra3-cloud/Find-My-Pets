import axios from 'axios';

const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api';

const apiClient = axios.create({
  baseURL: apiUrl,
  withCredentials: true
});

const getToken = () => localStorage.getItem('accessToken');

apiClient.interceptors.request.use((config) => {
  const accessToken = getToken();
  if (accessToken && config.headers) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

let isRefreshing = false;
let refreshQueue: Array<(token: string | null) => void> = [];

const processQueue = (token: string | null) => {
  refreshQueue.forEach((cb) => cb(token));
  refreshQueue = [];
};

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          refreshQueue.push((token) => {
            if (!token) return reject(error);
            original.headers.Authorization = `Bearer ${token}`;
            resolve(apiClient(original));
          });
        });
      }

      isRefreshing = true;
      try {
        const res = await apiClient.post('/auth/refresh');
        const newToken = res.data.accessToken as string;
        localStorage.setItem('accessToken', newToken);
        processQueue(newToken);
        original.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(original);
      } catch (refreshError) {
        localStorage.removeItem('accessToken');
        processQueue(null);
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
