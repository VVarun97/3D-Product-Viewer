const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const response = await fetch(url, options);
  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const err = new Error(
      data?.message || data?.error || `Request failed with status ${response.status}`
    );
    err.status = response.status;
    err.details = data?.details;
    throw err;
  }

  return data;
}

export async function checkApiHealth() {
  return request('/api/health');
}

export async function uploadModelToServer(file) {
  const formData = new FormData();
  formData.append('model', file);
  return request('/api/models/upload', {
    method: 'POST',
    body: formData,
  });
}

export async function fetchUploadedModels() {
  return request('/api/models');
}

export async function deleteUploadedModel(id) {
  return request(`/api/models/${id}`, { method: 'DELETE' });
}

export async function saveViewerSettings(payload) {
  return request('/api/settings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function fetchViewerSettings() {
  return request('/api/settings');
}

export async function deleteViewerSetting(id) {
  return request(`/api/settings/${id}`, { method: 'DELETE' });
}
