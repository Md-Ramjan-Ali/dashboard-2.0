"use client";

import { useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";
import Cookies from "js-cookie";
import { toast } from "sonner";
import { useAppDispatch } from "@/redux/hooks";
import { baseApi } from "@/redux/api/baseApi";
import { TAG_TYPES } from "@/redux/api/tagTypes";
import { notificationApi } from "@/redux/features/notification/notificationApi";
import { playNotificationChime } from "@/lib/audioNotification";

export interface AdminSocketNotification {
  id: string; // userNotificationId or notificationId
  notificationId?: string;
  type: string;
  title: string;
  message: string;
  read?: boolean;
  unreadCount?: number;
  createdAt?: string;
  meta?: Record<string, unknown>;
}

export function useNotificationSocket() {
  const dispatch = useAppDispatch();
  const socketRef = useRef<Socket | null>(null);

  // Sync browser tab title dynamically with unread notifications count
  const { data: unreadData } = notificationApi.useGetUnreadCountQuery(undefined);
  const unreadCount = unreadData?.data?.unreadCount ?? 0;

  useEffect(() => {
    if (typeof document === "undefined") return;
    const baseTitle = "Shukran Admin";
    if (unreadCount > 0) {
      document.title = `(${unreadCount > 99 ? "99+" : unreadCount}) ${baseTitle}`;
    } else {
      document.title = baseTitle;
    }
  }, [unreadCount]);

  useEffect(() => {
    const accessToken = Cookies.get("accessToken");
    if (!accessToken) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    const rawApiUrl =
      process.env.NEXT_PUBLIC_API_URL || "https://api.shukranexpress.com";
    // Ensure no trailing slash
    const cleanApiUrl = rawApiUrl.replace(/\/+$/, "");
    const socketUrl = `${cleanApiUrl}/notifications`;

    const socket: Socket = io(socketUrl, {
      transports: ["websocket", "polling"],
      auth: { token: `Bearer ${accessToken}` },
      extraHeaders: {
        authorization: `Bearer ${accessToken}`,
      },
      reconnection: true,
      reconnectionDelay: 2000,
      reconnectionAttempts: 10,
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      // Connected successfully to socket gateway
    });

    socket.on("connected", () => {
      // Authenticated handshake confirmed
    });

    // 1. Universal notification listener
    socket.on("notification", (payload: AdminSocketNotification) => {
      if (!payload) return;

      // Update unread count in RTK cache
      if (typeof payload.unreadCount === "number") {
        dispatch(
          notificationApi.util.updateQueryData(
            "getUnreadCount",
            undefined,
            (draft) => {
              if (draft?.data) {
                draft.data.unreadCount = payload.unreadCount!;
              }
            }
          )
        );
      } else {
        // Fallback: increment unread count by 1
        dispatch(
          notificationApi.util.updateQueryData(
            "getUnreadCount",
            undefined,
            (draft) => {
              if (draft?.data) {
                draft.data.unreadCount = (draft.data.unreadCount || 0) + 1;
              }
            }
          )
        );
      }

      // Prepend notification to getNotifications cache
      dispatch(
        notificationApi.util.updateQueryData(
          "getNotifications",
          undefined,
          (draft) => {
            if (draft?.data) {
              const alreadyExists = draft.data.some(
                (item) => item.id === payload.id
              );
              if (!alreadyExists) {
                draft.data.unshift({
                  id: payload.id,
                  userId: "",
                  notificationId: payload.notificationId || payload.id,
                  read: payload.read ?? false,
                  createdAt: payload.createdAt || new Date().toISOString(),
                  updatedAt: payload.createdAt || new Date().toISOString(),
                  notification: {
                    id: payload.notificationId || payload.id,
                    type: payload.type,
                    title: payload.title,
                    message: payload.message,
                    meta: payload.meta,
                    createdAt: payload.createdAt || new Date().toISOString(),
                  },
                });
                if (draft.meta) {
                  draft.meta.total += 1;
                }
              }
            }
          }
        )
      );

      // Play soft chime sound
      playNotificationChime();

      // Trigger user-friendly interactive toast
      toast(payload.title, {
        description: payload.message,
        duration: 5000,
      });

      // Auto-invalidate dashboard & orders if relevant event
      const normType = (payload.type || "").toUpperCase();
      if (normType.includes("ORDER") || normType.includes("DELIVER")) {
        dispatch(
          baseApi.util.invalidateTags([TAG_TYPES.ORDER, TAG_TYPES.DASHBOARD])
        );
      }
    });

    // Error handling
    socket.on("connect_error", (error) => {
      // Soft logging for socket connection error
      if (process.env.NODE_ENV === "development") {
        console.warn("Notification socket connect_error:", error.message);
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [dispatch]);
}
