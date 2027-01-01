// src/utils/portalHost.js

const PLATFORM_MAIN_HOSTS = new Set(
    (
        import.meta.env.VITE_PLATFORM_HOSTS ||
        "tandavv.in,www.tandavv.in,localhost,127.0.0.1"
    )
        .split(",")
        .map((host) => host.trim().toLowerCase())
        .filter(Boolean)
);

const RESERVED_SUBDOMAINS = new Set([
    "www",
    "api",
    "admin",
    "dashboard",
    "inbox",
    "studio",
]);

export function getHostType(
    hostname = typeof window !== "undefined" ? window.location.hostname.toLowerCase() : ""
) {
    const cleanHost = String(hostname || "").trim().toLowerCase();

    if (cleanHost === "dashboard.tandavv.in" || cleanHost === "dashboard.localhost") {
        return "dashboard";
    }
    if (cleanHost === "admin.tandavv.in" || cleanHost === "admin.localhost") {
        return "admin";
    }
    if (cleanHost === "inbox.tandavv.in" || cleanHost === "inbox.localhost") {
        return "inbox";
    }
    if (cleanHost === "studio.tandavv.in" || cleanHost === "studio.localhost") {
        return "studio";
    }

    if (PLATFORM_MAIN_HOSTS.has(cleanHost)) {
        return "main";
    }

    if (cleanHost.endsWith(".tandavv.in")) {
        const sub = cleanHost.slice(0, -".tandavv.in".length);
        if (RESERVED_SUBDOMAINS.has(sub)) {
            return "main";
        }
    }

    return "tenant";
}

export function isSubdomainPortalsEnabled(
    hostname = typeof window !== "undefined" ? window.location.hostname.toLowerCase() : ""
) {
    const cleanHost = String(hostname || "").trim().toLowerCase();
    return (
        cleanHost === "tandavv.in" ||
        cleanHost.endsWith(".tandavv.in") ||
        cleanHost.endsWith(".localhost")
    );
}

export function buildPortalUrl(portal = "main", path = "/") {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;

    if (typeof window === "undefined") {
        return normalizedPath;
    }

    const hostname = window.location.hostname.toLowerCase();
    const protocol = window.location.protocol || "https:";
    const port = window.location.port ? `:${window.location.port}` : "";

    if (hostname === "tandavv.in" || hostname.endsWith(".tandavv.in")) {
        const hostMap = {
            main: "tandavv.in",
            dashboard: "dashboard.tandavv.in",
            admin: "admin.tandavv.in",
            inbox: "inbox.tandavv.in",
            studio: "studio.tandavv.in",
        };
        const targetHost = hostMap[portal] || "tandavv.in";
        return `https://${targetHost}${normalizedPath}`;
    }

    if (hostname.endsWith(".localhost")) {
        const hostMap = {
            main: "localhost",
            dashboard: "dashboard.localhost",
            admin: "admin.localhost",
            inbox: "inbox.localhost",
            studio: "studio.localhost",
        };
        const targetHost = hostMap[portal] || "localhost";
        return `${protocol}//${targetHost}${port}${normalizedPath}`;
    }

    // Fallback for plain localhost / 127.0.0.1
    if (portal === "dashboard" && !normalizedPath.startsWith("/dashboard")) {
        return normalizedPath === "/" ? "/dashboard" : `/dashboard${normalizedPath}`;
    }
    if (portal === "admin" && !normalizedPath.startsWith("/admin")) {
        return normalizedPath === "/" ? "/admin/dashboard" : `/admin${normalizedPath}`;
    }
    if (portal === "inbox") {
        return "/dashboard/notifications";
    }
    if (portal === "studio") {
        if (normalizedPath === "/") return "/admin/template-studio";
        return normalizedPath.startsWith("/admin/template-studio")
            ? normalizedPath
            : `/admin/template-studio${normalizedPath}`;
    }

    return normalizedPath;
}

export function getStudioRoute(subPath = "/") {
    const cleanSub = subPath.startsWith("/") ? subPath : `/${subPath}`;
    if (getHostType() === "studio") {
        return cleanSub;
    }
    return cleanSub === "/"
        ? "/admin/template-studio"
        : `/admin/template-studio${cleanSub}`;
}

export function navigateToDestination(navigate, destination, options = { replace: true }) {
    if (typeof destination === "string" && /^https?:\/\//i.test(destination)) {
        if (options?.replace === false) {
            window.location.assign(destination);
        } else {
            window.location.replace(destination);
        }
        return;
    }

    navigate(destination, options);
}

export function redirectAfterLogout(navigate, fallbackPath = "/login") {
    const hostType = getHostType();
    if (
        hostType === "dashboard" ||
        hostType === "admin" ||
        hostType === "inbox" ||
        hostType === "studio"
    ) {
        const mainUrl = buildPortalUrl("main", "/");
        if (typeof mainUrl === "string" && /^https?:\/\//i.test(mainUrl)) {
            window.location.replace(mainUrl);
            return;
        }
    }

    navigate?.(fallbackPath, { replace: true });
}
