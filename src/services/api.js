import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 60000,
});

// Interceptor to inject Access Token into request headers
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor to handle expired tokens and retry requests
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    // Check if the error is 401 and not already retried
    if (error.response?.status === 401 && error.response?.data?.code === 'TOKEN_EXPIRED' && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('refreshToken');
      
      if (refreshToken) {
        try {
          // Request new access token using backend refresh endpoint
          const res = await axios.post(`${API_BASE}/auth/refresh`, { refreshToken });
          const { accessToken } = res.data;
          
          localStorage.setItem('accessToken', accessToken);
          originalRequest.headers['Authorization'] = `Bearer ${accessToken}`;
          
          return api(originalRequest); // Retry the original request
        } catch (refreshErr) {
          // Refresh token is invalid/expired as well. Clear tokens.
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          window.dispatchEvent(new Event('auth-logout')); // Notify App.jsx
        }
      }
    }
    
    return Promise.reject(error);
  }
);

// ── Authentication Endpoints ──────────────────────────────────────────
export const loginUser = async (emailOrUsername, password) => {
  const res = await api.post('/auth/login', { emailOrUsername, password });
  if (res.data.accessToken) {
    localStorage.setItem('accessToken', res.data.accessToken);
    localStorage.setItem('refreshToken', res.data.refreshToken);
  }
  return res.data;
};

export const requestRegistrationOtp = async (username, email, password) => {
  const res = await api.post('/auth/register/request-otp', { username, email, password });
  return res.data;
};

export const verifyRegistrationOtp = async (email, otp) => {
  const res = await api.post('/auth/register/verify-otp', { email, otp });
  if (res.data.accessToken) {
    localStorage.setItem('accessToken', res.data.accessToken);
    localStorage.setItem('refreshToken', res.data.refreshToken);
  }
  return res.data;
};

export const loginWithGoogle = async (credential) => {
  const res = await api.post('/auth/google', { credential });
  if (res.data.accessToken) {
    localStorage.setItem('accessToken', res.data.accessToken);
    localStorage.setItem('refreshToken', res.data.refreshToken);
  }
  return res.data;
};

export const logoutUser = async () => {
  const refreshToken = localStorage.getItem('refreshToken');
  try {
    await api.post('/auth/logout', { refreshToken });
  } catch (err) {
    console.warn('Backend logout failed:', err.message);
  } finally {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    window.dispatchEvent(new Event('auth-logout'));
  }
};

export const forgotPassword = async (email) => {
  const res = await api.post('/auth/forgot-password', { email });
  return res.data;
};

export const resetPassword = async (token, password) => {
  const res = await api.post(`/auth/reset-password/${token}`, { password });
  return res.data;
};

export const getCurrentUser = async () => {
  const res = await api.get('/auth/me');
  return res.data.user;
};

// ── Existing Endpoints ────────────────────────────────────────────────
export const convertImage = async (file, onProgress) => {
  const formData = new FormData();
  formData.append('image', file);
  const res = await api.post('/convert', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (e) => {
      if (onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    },
  });
  return res.data;
};

export const getJobStatus = async (jobId) => {
  const res = await api.get(`/convert/status/${jobId}`);
  return res.data;
};

export const getDownloadUrl = (jobId, format = 'glb') => `${API_BASE}/convert/download/${jobId}?format=${format}`;

export const deleteHistoryItem = async (jobId) => {
  const res = await api.delete(`/history/${jobId}`);
  return res.data;
};

export const getHistory = async (limit = 20) => {
  const res = await api.get(`/history?limit=${limit}`);
  return res.data;
};

export const getConfig = async () => {
  const res = await api.get('/config');
  return res.data;
};

export const getModelConfig = async () => {
  const res = await api.get('/config/model');
  return res.data;
};

export const getStats = async () => {
  const res = await api.get('/config/stats');
  return res.data;
};

export const updateModel = async (modelData) => {
  const res = await api.patch('/config/model', modelData);
  return res.data;
};

export default api;
