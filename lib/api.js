// Small fetch wrapper. Every API call in the app goes through here,
// so the base URL, JSON handling and the JWT header live in one place.
export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
export const TOKEN_KEY = "sheba_token";

export function getToken() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}
export function setToken(token) {
  if (token) window.localStorage.setItem(TOKEN_KEY, token);
}
export function clearToken() {
  window.localStorage.removeItem(TOKEN_KEY);
}

export async function api(path, options = {}) {
  const token = getToken();
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new Error("Cannot reach the server. Is the backend running?");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || data.error || `Request failed (${res.status})`);
    err.code = data.code || data.errorCode || null;
    err.status = res.status;
    throw err;
  }
  return data;
}

// The backend wraps payloads as { data, meta? } (some endpoints may return
// the value directly). These helpers normalise both shapes.
export function unwrap(res) {
  if (res && typeof res === "object" && "data" in res) return res.data;
  return res;
}
export function asList(res) {
  const d = unwrap(res);
  if (Array.isArray(d)) return d;
  if (d && Array.isArray(d.data)) return d.data;
  return [];
}
export function asMeta(res, fallbackPage = 1) {
  const meta = res?.meta || res?.data?.meta || {};
  return {
    page: meta.page || fallbackPage,
    totalPages: meta.totalPages || meta.pages || 1,
    total: meta.total ?? meta.totalCount ?? null,
  };
}
// Auth endpoints may return { token, user } or { data: { token, user } }.
export function pickAuth(res) {
  const d = unwrap(res) || {};
  return { token: d.token || d.accessToken || res?.token, user: d.user || res?.user || null };
}
export function dashboardFor(role) {
  if (role === "ADMIN") return "/dashboard/admin";
  if (role === "DOCTOR") return "/dashboard/doctor";
  return "/my-appointments"; // patient account lives inside the website
}
