import axios from 'axios';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080',
});

// Dev convenience only — in a real deployment the token comes from a login
// flow, not a build-time env var. Kept explicit and isolated here so it's
// obvious where to swap in real auth.
client.interceptors.request.use((config) => {
  const token = import.meta.env.VITE_DEV_AUTH_TOKEN;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export async function uploadClaim(file, onProgress) {
  const form = new FormData();
  form.append('document', file);

  const { data } = await client.post('/api/claims', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (evt) => {
      if (onProgress && evt.total) {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    },
  });

  return data;
}

export async function confirmClaim(claimId, fields) {
  const { data } = await client.post(`/api/claims/${claimId}/confirm`, { fields });
  return data;
}

export async function listClaims(params = {}) {
  const { data } = await client.get('/api/claims', { params });
  return data;
}

export default client;
