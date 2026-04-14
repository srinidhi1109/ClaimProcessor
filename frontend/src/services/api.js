import axios from 'axios';

const API_BASE = 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

// ── Claims ─────────────────────────────────────────
export const createClaim = (data) => api.post('/claims', data);
export const getClaims = (params = {}) => api.get('/claims', { params });
export const getClaim = (claimId) => api.get(`/claims/${claimId}`);
export const retryClaim = (claimId) => api.post(`/claims/retry/${claimId}`);
export const completeClaim = (claimId) => api.post(`/claims/complete/${claimId}`);

// ── Metrics ────────────────────────────────────────
export const getMetrics = () => api.get('/metrics');

// ── Logs ───────────────────────────────────────────
export const getLogs = (params = {}) => api.get('/logs', { params });

export default api;
