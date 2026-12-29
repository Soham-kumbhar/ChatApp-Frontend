import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiRequest, refreshAccessToken, setAccessToken } from "../api/client.js";

const AuthContext = createContext(null);
const USER_CACHE_KEY = "chatapp:user";

function readCachedUser() {
  try {
    const raw = localStorage.getItem(USER_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCachedUser(user) {
  try {
    if (user) {
      localStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_CACHE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readCachedUser());
  const [accessTokenReady, setAccessTokenReady] = useState(false);

  const loadMe = useCallback(async () => {
    try {
      const res = await apiRequest("/users/me");
      setUser(res.data.user);
      writeCachedUser(res.data.user);
    } catch {
      // Keep cached user unless refresh failed
    }
  }, []);

  // Refresh session silently in the background without blocking UI with "Loading session..."
  useEffect(() => {
    let active = true;
    (async () => {
      const token = await refreshAccessToken();
      if (!active) return;

      if (token) {
        setAccessTokenReady(true);
        await loadMe();
      } else {
        setAccessTokenReady(false);
        setUser(null);
        writeCachedUser(null);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadMe]);

  const login = async ({ identifier, password }) => {
    const res = await apiRequest("/auth/login", {
      method: "POST",
      body: { identifier, password },
      auth: false,
    });
    setAccessToken(res.data.accessToken);
    setAccessTokenReady(true);
    setUser(res.data.user);
    writeCachedUser(res.data.user);
    return res.data.user;
  };

  const register = async ({ username, email, password }) => {
    const res = await apiRequest("/auth/register", {
      method: "POST",
      body: { username, email, password },
      auth: false,
    });
    setAccessToken(res.data.accessToken);
    setAccessTokenReady(true);
    setUser(res.data.user);
    writeCachedUser(res.data.user);
    return res.data.user;
  };

  const logout = async () => {
    try {
      await apiRequest("/auth/logout", { method: "POST", auth: false });
    } catch {
      // Ignore logout errors
    }
    setAccessToken(null);
    setAccessTokenReady(false);
    setUser(null);
    writeCachedUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading: false, accessTokenReady, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
