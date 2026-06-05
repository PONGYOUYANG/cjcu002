import { auth } from './firebase.js';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

async function getAuthHeaders() {
  const user = auth.currentUser;
  if (!user) throw new Error('尚未登入');

  const token = await user.getIdToken();
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json'
  };
}

async function request(path, options = {}) {
  const headers = await getAuthHeaders();

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...headers,
      ...(options.headers || {})
    }
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || 'API request failed');
  }

  return data;
}

export const api = {
  getMe() {
    return request('/me');
  },

  getRecords() {
    return request('/records');
  },

  createRecord(payload) {
    return request('/records', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  updateRecord(id, payload) {
    return request(`/records/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  },

  deleteRecord(id) {
    return request(`/records/${id}`, {
      method: 'DELETE'
    });
  }
};
