import { createContext, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { getAccessToken, REALTIME_URL, refreshAccessToken } from "../api/client.js";
import { useAuth } from "./AuthContext.jsx";

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user, accessTokenReady } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [presenceMap, setPresenceMap] = useState({});

  useEffect(() => {
    const token = getAccessToken();
    if (!user || !accessTokenReady || !token) {
      setSocket((prev) => {
        if (prev) prev.disconnect();
        return null;
      });
      setConnected(false);
      setPresenceMap({});
      return;
    }

    const s = io(REALTIME_URL, {
      auth: (cb) => cb({ accessToken: getAccessToken() }),
      transports: ["websocket", "polling"],
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    s.on("connect", () => setConnected(true));
    s.on("disconnect", () => setConnected(false));

    // If the 15-min accessToken expired while idle/offline, refresh it and reconnect
    s.on("connect_error", async () => {
      setConnected(false);
      const nextToken = await refreshAccessToken();
      if (nextToken && !s.connected) {
        s.connect();
      }
    });

    const reconnectImmediately = async () => {
      if (s.connected) return;
      await refreshAccessToken();
      if (!s.connected) {
        s.connect();
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        reconnectImmediately();
      }
    };

    window.addEventListener("online", reconnectImmediately);
    document.addEventListener("visibilitychange", onVisibilityChange);

    s.on("presence:snapshot", ({ peers }) => {
      const next = {};
      for (const p of peers || []) {
        next[p.userId] = p.status === "ONLINE";
      }
      setPresenceMap(next);
    });

    s.on("presence:update", ({ userId, status }) => {
      setPresenceMap((prev) => ({
        ...prev,
        [userId]: status === "ONLINE",
      }));
    });

    setSocket(s);

    return () => {
      window.removeEventListener("online", reconnectImmediately);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      s.disconnect();
    };
  }, [user, accessTokenReady]);

  return (
    <SocketContext.Provider value={{ socket, connected, presenceMap }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
