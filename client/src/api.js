const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, options);
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();
  if (!res.ok) {
    const message = typeof data === 'object' && data?.error ? data.error : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data;
}

export const api = {
  getOrganizations: () => request('/organizations'),
  getInventory: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/inventory${qs ? `?${qs}` : ''}`);
  },
  listSos: () => request('/sos'),
  getSos: (id) => request(`/sos/${id}`),
  createSos: (payload) =>
    request('/sos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  createLock: (payload) =>
    request('/locks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  getLocks: () => request('/locks'),
  updateLockStatus: (id, status) =>
    request(`/locks/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    }),
  getPings: (sosId) => request(`/pings${sosId ? `?sos_id=${sosId}` : ''}`),
  respondToPing: (id, payload) =>
    request(`/pings/${id}/respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  messyImportJson: (payload) =>
    request('/inventory/messy-import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  messyImportFile: (formData) =>
    request('/inventory/messy-import', {
      method: 'POST',
      body: formData,
    }),
  getClusterStats: () => request('/cluster-stats'),
};
