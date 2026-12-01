"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { io, Socket } from "socket.io-client";
import Cookies from "js-cookie";
import {
  SocketLiveSeller,
  SocketSellersSnapshot,
  SocketLivePoint,
  SocketLocationLive,
} from "@/types/tracking.types";

interface UseTrackingSocketOptions {
  autoConnect?: boolean;
  initialFocusedSessionId?: string | null;
  initialBbox?: [number, number, number, number] | null;
}

export function useTrackingSocket({
  autoConnect = true,
  initialFocusedSessionId = null,
  initialBbox = null,
}: UseTrackingSocketOptions = {}) {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  // Map of userId/sellerId -> latest live snapshot
  const [liveSellersMap, setLiveSellersMap] = useState<Map<string, SocketLiveSeller>>(
    new Map()
  );

  // Focused session & real-time path points
  const [focusedSessionId, setFocusedSessionId] = useState<string | null>(
    initialFocusedSessionId
  );
  const [focusedLivePoints, setFocusedLivePoints] = useState<SocketLivePoint[]>([]);

  // Keep ref of current focusedSessionId to avoid stale closures in event listeners
  const focusedSessionIdRef = useRef<string | null>(initialFocusedSessionId);

  useEffect(() => {
    focusedSessionIdRef.current = focusedSessionId;
  }, [focusedSessionId]);

  // 1. Subscribe Bounding Box
  const subscribeBbox = useCallback(
    (bbox: [number, number, number, number], teamId?: string) => {
      if (socketRef.current?.connected) {
        socketRef.current.emit("admin:subscribe", { bbox, teamId });
      }
    },
    []
  );

  // 2. Focus a worker session
  const focusSession = useCallback((sessionId: string) => {
    if (!sessionId) return;
    if (focusedSessionIdRef.current !== sessionId) {
      setFocusedLivePoints([]);
    }
    setFocusedSessionId(sessionId);
    focusedSessionIdRef.current = sessionId;

    if (socketRef.current?.connected) {
      socketRef.current.emit("admin:focus", { sessionId });
    }
  }, []);

  // 3. Unfocus current worker session
  const unfocusSession = useCallback(() => {
    const currentId = focusedSessionIdRef.current;
    if (currentId && socketRef.current?.connected) {
      socketRef.current.emit("admin:unfocus", { sessionId: currentId });
    }
    setFocusedSessionId(null);
    focusedSessionIdRef.current = null;
    setFocusedLivePoints([]);
  }, []);

  // Initialize Socket connection
  useEffect(() => {
    if (!autoConnect) return;

    const token = Cookies.get("accessToken");
    if (!token) return;

    const rawApiUrl =
      process.env.NEXT_PUBLIC_API_URL || "https://api.shukranexpress.com";
    const cleanApiUrl = rawApiUrl.replace(/\/+$/, "");
    const trackingSocketUrl = `${cleanApiUrl}/tracking`;

    const socket: Socket = io(trackingSocketUrl, {
      transports: ["websocket"], // Mandatory per specification
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
      auth: { token: `Bearer ${token}` },
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      setIsConnected(true);

      // Subscribe admin to global live tracking viewport updates
      socket.emit("admin:subscribe", initialBbox ? { bbox: initialBbox } : {});

      // Re-focus current session if any
      if (focusedSessionIdRef.current) {
        socket.emit("admin:focus", { sessionId: focusedSessionIdRef.current });
      }
    });

    socket.on("disconnect", () => {
      setIsConnected(false);
      setLiveSellersMap(new Map());
    });

    // Listener 1: Live workers ticker every ~3 seconds
    socket.on("sellers:snapshot", (data: SocketSellersSnapshot) => {
      if (data?.sellers && Array.isArray(data.sellers)) {
        setLiveSellersMap(() => {
          const updated = new Map<string, SocketLiveSeller>();
          for (const s of data.sellers) {
            const key = s.userId || s.sellerId;
            if (key) {
              updated.set(key, s);
            }
          }
          return updated;
        });
      }
    });

    // Listener 2: Real-time points for focused worker
    socket.on("location:live", (data: SocketLocationLive) => {
      if (!data) return;

      if (data.sessionId === focusedSessionIdRef.current) {
        if (data.backfill) {
          // Replace initial historical path
          setFocusedLivePoints(data.points || []);
        } else if (data.points && data.points.length > 0) {
          // Append new real-time GPS points
          setFocusedLivePoints((prev) => [...prev, ...data.points]);
        }
      }
    });

    return () => {
      const activeId = focusedSessionIdRef.current;
      if (activeId && socket.connected) {
        socket.emit("admin:unfocus", { sessionId: activeId });
      }
      socket.disconnect();
      socketRef.current = null;
      setIsConnected(false);
    };
  }, [autoConnect, initialBbox]);

  return {
    isConnected,
    liveSellersMap,
    focusedLivePoints,
    focusedSessionId,
    focusSession,
    unfocusSession,
    subscribeBbox,
  };
}
