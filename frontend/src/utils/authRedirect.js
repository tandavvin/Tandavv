// src/utils/authRedirect.js

import { apiFetch } from "./api";
import {
    buildPortalUrl,
    getHostType,
    isSubdomainPortalsEnabled,
} from "./portalHost";

const POST_LOGIN_REDIRECT_KEY = "post_login_redirect";

export function isSafeInternalPath(path) {
    return (
        typeof path === "string" &&
        path.startsWith("/") &&
        !path.startsWith("//")
    );
}

export function savePostLoginRedirect(path) {
    if (isSafeInternalPath(path)) {
        sessionStorage.setItem(POST_LOGIN_REDIRECT_KEY, path);
    }
}

export function peekPostLoginRedirect() {
    const value = sessionStorage.getItem(POST_LOGIN_REDIRECT_KEY);
    return isSafeInternalPath(value) ? value : null;
}

export function consumePostLoginRedirect() {
    const value = peekPostLoginRedirect();
    sessionStorage.removeItem(POST_LOGIN_REDIRECT_KEY);
    return value;
}

export function clearPostLoginRedirect() {
    sessionStorage.removeItem(POST_LOGIN_REDIRECT_KEY);
}

export function getPostLoginDestination(role, requestedPath) {
    const isAdmin = role === "superadmin" || role === "subadmin";
    const hostType = getHostType();
    const portalsEnabled = isSubdomainPortalsEnabled();

    if (portalsEnabled) {
        if (hostType === "inbox") {
            return "/";
        }

        if (isSafeInternalPath(requestedPath)) {
            if (
                requestedPath.startsWith("/dashboard/notifications") ||
                requestedPath.startsWith("/admin/notifications")
            ) {
                return buildPortalUrl("inbox", "/");
            }
        }

        if (isAdmin) {
            const adminPath =
                isSafeInternalPath(requestedPath) && requestedPath.startsWith("/admin")
                    ? requestedPath
                    : "/";
            if (hostType === "admin") {
                return adminPath;
            }
            return buildPortalUrl("admin", adminPath);
        }

        const userPath =
            isSafeInternalPath(requestedPath) && !requestedPath.startsWith("/admin")
                ? requestedPath
                : "/";
        if (hostType === "dashboard") {
            return userPath;
        }
        return buildPortalUrl("dashboard", userPath);
    }

    const defaultDashboard = isAdmin ? "/admin/dashboard" : "/dashboard";

    if (!isSafeInternalPath(requestedPath)) {
        return defaultDashboard;
    }

    if (isAdmin) {
        return requestedPath.startsWith("/admin")
            ? requestedPath
            : defaultDashboard;
    }

    return requestedPath.startsWith("/admin")
        ? defaultDashboard
        : requestedPath;
}

/**
 * Quietly check whether the visitor currently has a valid authenticated session cookie.
 * Uses auth: false so an unauthenticated 401 never triggers a global logout redirect.
 */
export async function checkAuthSession() {
    try {
        const data = await apiFetch("/auth/me", { auth: false });
        return data?.user || null;
    } catch {
        return null;
    }
}
