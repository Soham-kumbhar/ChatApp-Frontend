import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiRequest, setAccessToken } from "../api/client.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadMe = useCallback(async () => {
    try {
      const res = await apiRequest("/users/me");
      setUser(res.data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // Try silent cookie refresh on page reload
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const refreshed = await apiRequest("/auth/refresh", {
          method: "POST",
          auth: false,
        });
        if (active && refreshed.data?.accessToken) {
          setAccessToken(refreshed.data.accessToken);
          await loadMe();
          return;
        }
      } catch {
        // Not logged in
      }
      if (active) setLoading(false);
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
    setUser(res.data.user);
    return res.data.user;
  };

  const register = async ({ username, email, password }) => {
    const res = await apiRequest("/auth/register", {
      method: "POST",
      body: { username, email, password },
      auth: false,
    });
    setAccessToken(res.data.accessToken);
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = async () => {
    try {
      await apiRequest("/auth/logout", { method: "POST", auth: false });
    } catch {
      // Ignore logout errors
    }
    setAccessToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
