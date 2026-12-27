import { createContext, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { getAccessToken, REALTIME_URL } from "../api/client.js";
import { useAuth } from "./AuthContext.jsx";

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [presenceMap, setPresenceMap] = useState({});

  useEffect(() => {
    const token = getAccessToken();
    if (!user || !token) {
      setSocket((prev) => {
        if (prev) prev.disconnect();
        return null;
      });
      setConnected(false);
      setPresenceMap({});
      return;
    }

    const s = io(REALTIME_URL, {
      auth: { accessToken: token },
      transports: ["websocket", "polling"],
    });

    s.on("connect", () => setConnected(true));
    s.on("disconnect", () => setConnected(false));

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
      s.disconnect();
    };
  }, [user]);

  return (
    <SocketContext.Provider value={{ socket, connected, presenceMap }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
