const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api/v1";

export const REALTIME_URL =
  import.meta.env.VITE_REALTIME_URL || "http://localhost:4005";

let inMemoryAccessToken = null;

export function setAccessToken(token) {
  inMemoryAccessToken = token || null;
}

export function getAccessToken() {
  return inMemoryAccessToken;
}

let pendingRefresh = null;

export async function refreshAccessToken() {
  if (pendingRefresh) return pendingRefresh;
  pendingRefresh = (async () => {
    try {
      const refreshed = await rawRequest("/auth/refresh", { method: "POST", auth: false });
      if (refreshed.ok && refreshed.payload?.data?.accessToken) {
        setAccessToken(refreshed.payload.data.accessToken);
        return refreshed.payload.data.accessToken;
      }
    } catch {
      // Ignore network error during refresh
    } finally {
      pendingRefresh = null;
    }
    return null;
  })();
  return pendingRefresh;
}

async function rawRequest(path, { method = "GET", body, auth = true } = {}) {
  if (auth && !inMemoryAccessToken && pendingRefresh) {
    await pendingRefresh;
  }
  const headers = { "Content-Type": "application/json" };
  if (auth && inMemoryAccessToken) {
    headers.Authorization = `Bearer ${inMemoryAccessToken}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    credentials: "include",
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  const payload = await response.json().catch(() => null);
  return { status: response.status, ok: response.ok, payload };
}

export async function apiRequest(path, options = {}) {
  let res = await rawRequest(path, options);

  // Attempt one silent refresh if access token expired
  if (
    res.status === 401 &&
    options.auth !== false &&
    res.payload?.error?.code === "TOKEN_EXPIRED"
  ) {
    const refreshed = await rawRequest("/auth/refresh", { method: "POST", auth: false });
    if (refreshed.ok && refreshed.payload?.data?.accessToken) {
      setAccessToken(refreshed.payload.data.accessToken);
      res = await rawRequest(path, options);
    } else {
      setAccessToken(null);
    }
  }

  if (!res.ok) {
    const err = new Error(res.payload?.error?.message || "Request failed.");
    err.status = res.status;
    err.code = res.payload?.error?.code || "INTERNAL_ERROR";
    err.details = res.payload?.error?.details || [];
    throw err;
  }

  return res.payload;
}
