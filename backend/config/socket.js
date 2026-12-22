// config/socket.js
//
// Socket.IO server configuration, cookie-based JWT handshake verification,
// user-scoped rooms, and safe notification/inbox event emitters.

const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

let io = null;

const parseCookieHeader = (cookieHeader = "") => {
    const out = {};
    if (!cookieHeader || typeof cookieHeader !== "string") {
        return out;
    }

    for (const part of cookieHeader.split(";")) {
        const idx = part.indexOf("=");
        if (idx === -1) continue;
        const key = part.slice(0, idx).trim();
        const rawValue = part.slice(idx + 1).trim();
        if (!key) continue;
        try {
            out[key] = decodeURIComponent(rawValue);
        } catch {
            out[key] = rawValue;
        }
    }

    return out;
};

const getUserRoom = (userId) => `user:${String(userId)}`;

const initSocketServer = (httpServer, { corsOrigin } = {}) => {
    if (io) {
        return io;
    }

    io = new Server(httpServer, {
        cors: {
            origin: corsOrigin || true,
            credentials: true,
        },
        transports: ["websocket", "polling"],
        pingInterval: 25000,
        pingTimeout: 20000,
    });

    io.use(async (socket, next) => {
        try {
            const cookies = parseCookieHeader(socket.handshake?.headers?.cookie || "");
            const token = cookies.token || null;

            if (!token) {
                return next(new Error("AUTH_REQUIRED"));
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            if (decoded?.scope === "platform_refresh") {
                return next(new Error("AUTH_REQUIRED"));
            }

            const userId = decoded.id || decoded.userId;
            if (!userId) {
                return next(new Error("AUTH_REQUIRED"));
            }

            const user = await User.findById(userId)
                .select("_id status role permissions canUseInbox")
                .lean();

            if (!user || user.status === "suspended" || user.status === "inactive") {
                return next(new Error("AUTH_FORBIDDEN"));
            }

            socket.user = {
                id: String(user._id),
                role: user.role || "user",
                permissions: Array.isArray(user.permissions) ? user.permissions : [],
                canUseInbox: user.canUseInbox !== false,
            };

            return next();
        } catch (err) {
            if (err?.name === "TokenExpiredError") {
                return next(new Error("AUTH_REQUIRED"));
            }
            return next(new Error("AUTH_REQUIRED"));
        }
    });

    io.on("connection", (socket) => {
        const userId = socket.user?.id;
        if (!userId) {
            socket.disconnect(true);
            return;
        }

        socket.join(getUserRoom(userId));

        if (
            socket.user.role === "superadmin" ||
            (socket.user.role === "subadmin" &&
                (socket.user.permissions.includes("View Notifications") ||
                    socket.user.permissions.includes("Manage Notifications")))
        ) {
            socket.join("admin:notifications");
        }
    });

    return io;
};

const getIO = () => io;

const emitNotificationNew = (userId, payload = {}) => {
    if (!io || !userId) return;
    io.to(getUserRoom(userId)).emit("notification:new", payload);
};

const emitInboxSync = (userId, payload = {}) => {
    if (!io || !userId) return;
    io.to(getUserRoom(userId)).emit("inbox:sync", payload);
};

const emitStoreStatusChanged = (userId, payload = {}) => {
    if (!io || !userId) return;
    io.to(getUserRoom(userId)).emit("store:status", payload);
};

module.exports = {
    initSocketServer,
    getIO,
    getUserRoom,
    emitNotificationNew,
    emitInboxSync,
    emitStoreStatusChanged,
};
