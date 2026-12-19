const RAW_BASE_URL = import.meta.env.VITE_API_URL || '';
export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '');

const SECRET_STORAGE_KEY = 'future_fs_02_admin_secret';

export function getSavedAdminSecret() {
  try {
    return sessionStorage.getItem(SECRET_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setSavedAdminSecret(secret) {
  try {
    if (secret) {
      sessionStorage.setItem(SECRET_STORAGE_KEY, secret);
    } else {
      sessionStorage.removeItem(SECRET_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted browsing contexts
  }
}

export function clearSavedAdminSecret() {
  setSavedAdminSecret('');
}

async function request(path, { method = 'GET', body, adminSecret, params } = {}) {
  const url = new URL(`${API_BASE_URL}${path}`, window.location.origin);

  if (params && typeof params === 'object') {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    });
  }

  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const secret = adminSecret ?? getSavedAdminSecret();
  if (secret) {
    headers['x-admin-secret'] = secret;
  }

  const finalUrl = API_BASE_URL
    ? `${API_BASE_URL}${path}${url.search}`
    : `${path}${url.search}`;

  const res = await fetch(finalUrl, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err = new Error(
      data.message || data.error || `Request failed (${res.status})`
    );
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

// Public intake (used by LeadForm.jsx or Task 1 portfolio webhook)
export async function createLead(payload, apiBaseUrl = API_BASE_URL) {
  const base = (apiBaseUrl || '').replace(/\/+$/, '');
  const res = await fetch(`${base}/api/leads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Failed to create lead (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data.lead || data;
}

// Admin-protected CRM operations
export async function fetchLeads({ status, search, limit, adminSecret } = {}) {
  const data = await request('/api/leads', {
    method: 'GET',
    adminSecret,
    params: { status, search, limit },
  });
  return Array.isArray(data) ? data : data.leads || [];
}

export async function updateLeadStatus(leadId, status, adminSecret) {
  const data = await request(`/api/leads/${leadId}/status`, {
    method: 'PATCH',
    adminSecret,
    body: { status },
  });
  return data.lead || data;
}

export async function addLeadNote(leadId, notePayload, adminSecret) {
  const data = await request(`/api/leads/${leadId}/notes`, {
    method: 'POST',
    adminSecret,
    body: notePayload,
  });
  return data.lead || data;
}

export async function deleteLead(leadId, adminSecret) {
  return request(`/api/leads/${leadId}`, {
    method: 'DELETE',
    adminSecret,
  });
}