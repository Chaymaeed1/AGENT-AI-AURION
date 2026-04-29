import axios from 'axios';

const API_BASE = 'http://localhost:3001/api';

// ─── Axios instance with base URL ────────────────────────
const api = axios.create({ baseURL: API_BASE });

// ─── Request interceptor: attach JWT token automatically ─
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('aurion_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Response interceptor: auto-logout on 401 ────────────
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('aurion_token');
      localStorage.removeItem('aurion_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ─────────────────────────────────────────────────────────
// AUTH
// ─────────────────────────────────────────────────────────
export const authAPI = {
  register: (email, password) =>
    api.post('/auth/register', { email, password }),

  login: (email, password) =>
    api.post('/auth/login', { email, password }),

  getMe: () =>
    api.get('/auth/me'),
};

// ─────────────────────────────────────────────────────────
// PROFILE
// ─────────────────────────────────────────────────────────
export const profileAPI = {
  get: () =>
    api.get('/profile'),

  update: (data) =>
    api.put('/profile', data),
};

// ─────────────────────────────────────────────────────────
// CHAT
// ─────────────────────────────────────────────────────────
export const chatAPI = {
  sendMessage: (conversationId, message) =>
    api.post('/chat', { conversationId, message }),

  getConversations: () =>
    api.get('/chat/conversations'),

  getConversation: (id) =>
    api.get(`/chat/conversations/${id}`),

  createConversation: () =>
    api.post('/chat/conversations'),

  deleteConversation: (id) =>
    api.delete(`/chat/conversations/${id}`),
};

export default api;
