// src/utils/socket.js
//
// Shared Socket.IO client for real-time notifications, TANDAVV Inbox mail sync,
// and storefront status updates using HTTP-only cookie authentication.

import { io } from "socket.io-client";
import { API_ORIGIN, getStoredUser, refreshPlatformUserSession } from "./api";

let socketInstance = null;
let refreshingAuth = false;
let logoutListenerBound = false;

export function disconnectSocket() {
    if (socketInstance) {
        socketInstance.removeAllListeners();
        socketInstance.disconnect();
        socketInstance = null;
    }
    refreshingAuth = false;
}

function bindLogoutCleanup() {
    if (logoutListenerBound || typeof window === "undefined") return;
    logoutListenerBound = true;
    window.addEventListener("auth:logout", disconnectSocket);
}

export function getSocket() {
    if (typeof window === "undefined") return null;
    if (!getStoredUser()) return null;

    bindLogoutCleanup();

    if (socketInstance) {
        if (!socketInstance.connected && !refreshingAuth) {
            socketInstance.connect();
        }
        return socketInstance;
    }

    socketInstance = io(API_ORIGIN, {
        withCredentials: true,
        transports: ["websocket", "polling"],
        autoConnect: true,
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 15000,
    });

    socketInstance.on("connect_error", async (err) => {
        const message = String(err?.message || "");
        if (message !== "AUTH_REQUIRED" || refreshingAuth) {
            if (message === "AUTH_FORBIDDEN") {
                disconnectSocket();
            }
            return;
        }

        refreshingAuth = true;
        try {
            const refreshed = await refreshPlatformUserSession();
            if (refreshed && socketInstance) {
                socketInstance.connect();
            } else {
                disconnectSocket();
            }
        } finally {
            refreshingAuth = false;
        }
    });

    return socketInstance;
}

export function subscribeToRealtimeEvents({
    onNotificationNew,
    onInboxSync,
    onStoreStatus,
    onConnect,
} = {}) {
    const socket = getSocket();
    if (!socket) {
        return () => {};
    }

    const handleNotificationNew = (payload) => {
        onNotificationNew?.(payload);
    };
    const handleInboxSync = (payload) => {
        onInboxSync?.(payload);
    };
    const handleStoreStatus = (payload) => {
        onStoreStatus?.(payload);
    };
    const handleConnect = () => {
        onConnect?.();
    };

    if (onNotificationNew) socket.on("notification:new", handleNotificationNew);
    if (onInboxSync) socket.on("inbox:sync", handleInboxSync);
    if (onStoreStatus) socket.on("store:status", handleStoreStatus);
    if (onConnect) socket.on("connect", handleConnect);

    return () => {
        if (onNotificationNew) socket.off("notification:new", handleNotificationNew);
        if (onInboxSync) socket.off("inbox:sync", handleInboxSync);
        if (onStoreStatus) socket.off("store:status", handleStoreStatus);
        if (onConnect) socket.off("connect", handleConnect);
    };
}
