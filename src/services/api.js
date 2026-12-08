import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Attach JWT token to every outgoing request
api.interceptors.request.use((config) => {
  let token = null;
  try {
    token = localStorage.getItem('token');
  } catch {
    return config;
  }
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-logout when the server returns 401 (expired or invalid token)
// Only redirect if the user actually had a token — a 401 with no token is
// expected (e.g. SearchContext fetching while logged out) and should be ignored.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthRequest = /^\/auth\//.test(error.config?.url || '');
    if (error.response?.status === 401 && !isAuthRequest) {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          localStorage.removeItem('token');
          localStorage.removeItem('username');
          localStorage.removeItem('userId');
        } catch {
          // The rejected token is still cleared from the current view by redirecting.
        }
        try {
          sessionStorage.setItem('authNotice', 'Your session has expired or is no longer valid. Please sign in again.');
        } catch {
          // Redirecting still clears the in-memory view when session storage is unavailable.
        }
        window.location.href = `${import.meta.env.BASE_URL}?session=expired`;
      }
    }
    return Promise.reject(error);
  }
);

export const getFriendlyApiError = (error, fallback) => {
  if (error?.request && !error.response) {
    return 'Unable to reach the BOYC backend. Check that the server is running and try again.';
  }
  if (!error?.response) return fallback;

  const message = error.response.data?.error;
  if (typeof message === 'string' && message.length <= 200 && error.response.status < 500) {
    return message;
  }

  if (error.response.status >= 500) {
    return 'BOYC is temporarily unavailable. Please try again later.';
  }
  return fallback;
};

// Auth API
export const authAPI = {
  register: (userData) => api.post('/auth/register', userData),
  login: (credentials) => api.post('/auth/login', credentials),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  validateResetToken: (token) => api.get(`/auth/reset-password/${encodeURIComponent(token)}`),
  resetPassword: (data) => api.post('/auth/reset-password', data)
};

// Reviews API
export const reviewsAPI = {
  getAll: () => api.get('/reviews'),
  create: (reviewData) => api.post('/reviews', reviewData),
  update: (id, reviewData) => api.put(`/reviews/${id}`, reviewData),
  delete: (id) => api.delete(`/reviews/${id}`),
  search: (query) => api.get(`/reviews/search?q=${query}`),
  toggleFavorite: (id, isFavorite) => api.put(`/reviews/${id}`, { isFavorite }),
  updateRewatch: (id, rewatchCount) => api.put(`/reviews/${id}`, { rewatchCount }),
  updateWatchProgress: (id, watchedEpisodes) => api.put(`/reviews/${id}`, { watchedEpisodes })
};

export const uploadsAPI = {
  uploadPoster: (file, options = {}) => {
    const formData = new FormData();
    formData.append('poster', file);
    return api.post('/uploads/poster', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: options.onUploadProgress,
      signal: options.signal
    });
  }
};

// Users API
export const usersAPI = {
  getProfile: () => api.get('/users/profile'),
  updateTheme: (themeData) => api.put('/users/theme', themeData)
};

export default api;
