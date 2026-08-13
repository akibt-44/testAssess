import axios from 'axios';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080',
});

// No real login flow exists yet. If a build-time token is provided, use it.
// Otherwise, fetch a short-lived dev token from the backend's /api/dev/token
// endpoint (only present when the backend has ENABLE_DEV_AUTH on — see
// backend/src/routes/devAuth.js) so the UI is usable immediately on a local
// run without any manual token wrangling. Swap this whole block out for a
// real auth flow before any shared/real deployment.
let devTokenPromise = null;

async function getAuthToken() {
  const buildTimeToken = import.meta.env.VITE_DEV_AUTH_TOKEN;
  if (buildTimeToken) return buildTimeToken;

  if (!devTokenPromise) {
    devTokenPromise = axios
      .post(`${client.defaults.baseURL}/api/dev/token`)
      .then((res) => res.data.token)
      .catch((err) => {
        devTokenPromise = null; // allow retry on the next request
        throw err;
      });
  }
  return devTokenPromise;
}

client.interceptors.request.use(async (config) => {
  if (!config.url.includes('/api/dev/token')) {
    try {
      const token = await getAuthToken();
      if (token) config.headers.Authorization = `Bearer ${token}`;
    } catch {
      // Let the request proceed without a token — the backend will return a
      // clear 401 rather than this silently hanging.
    }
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
