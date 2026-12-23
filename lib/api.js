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

// --- Speed: stale-while-revalidate cache for public GETs + in-flight dedupe.
// Repeat visits / page switches render instantly from cache while a fresh
// copy loads in the background. Render free-tier cold starts + a far-away
// database make every uncached round-trip slow, so we avoid repeat trips.
const PUBLIC_GET = /^\/api\/(doctors|stats|offers|notices|specialties)(\?|$)/;
const FRESH_MS = 30_000, STALE_MS = 5 * 60_000, CACHE_KEY = "sheba_cache_v1";
const inflight = new Map();
let memCache = null;
function cacheStore() {
  if (memCache) return memCache;
  memCache = {};
  try { memCache = JSON.parse(window.sessionStorage.getItem(CACHE_KEY) || "{}"); } catch {}
  return memCache;
}
function cacheSave() {
  try { window.sessionStorage.setItem(CACHE_KEY, JSON.stringify(memCache)); } catch {}
}
const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));

export async function api(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const cacheable = method === "GET" && typeof window !== "undefined" && PUBLIC_GET.test(path);
  if (cacheable) {
    const hit = cacheStore()[path];
    if (hit) {
      const age = Date.now() - hit.t;
      if (age < FRESH_MS) return clone(hit.data);
      if (age < STALE_MS) { rawApi(path, options).catch(() => {}); return clone(hit.data); }
    }
  }
  if (method === "GET" && inflight.has(path)) return clone(await inflight.get(path));
  const run = rawApi(path, options);
  if (method === "GET") { inflight.set(path, run); run.finally(() => inflight.delete(path)).catch(() => {}); }
  const data = await run;
  if (method !== "GET" && typeof window !== "undefined") { memCache = {}; cacheSave(); }
  return data;
}

// Warm the backend (cold start) + public cache in parallel, fire-and-forget.
export function prefetchPublic() {
  if (typeof window === "undefined") return;
  ["/api/stats", "/api/doctors?page=1&limit=9&sort=newest", "/api/offers", "/api/notices"]
    .forEach((path) => api(path).catch(() => {}));
}

async function rawApi(path, options = {}) {
  const token = getToken();
  const { timeoutMs = 45_000, ...fetchOptions } = options;
  // Hard timeout so a hung request shows an error instead of loading
  // forever (45s still leaves room for a Render free-tier cold start).
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...fetchOptions,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch (e) {
    if (e?.name === "AbortError") {
      const err = new Error("The server is taking too long to respond. Please try again in a moment.");
      err.code = "TIMEOUT";
      throw err;
    }
    throw new Error("Cannot reach the server. Is the backend running?");
  } finally {
    clearTimeout(timer);
  }
  const data = await res.json().catch(() => ({}));
  if (res.ok && (options.method || "GET").toUpperCase() === "GET" && typeof window !== "undefined" && PUBLIC_GET.test(path)) {
    cacheStore()[path] = { t: Date.now(), data: clone(data) }; cacheSave();
  }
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
