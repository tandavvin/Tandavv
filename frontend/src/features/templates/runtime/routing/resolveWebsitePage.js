// src/features/templates/runtime/routing/resolveWebsitePage.js

export function normalizeWebsitePageSlug(raw) {
    if (!raw || typeof raw !== "string") return "/";
    const [withoutQuery] = raw.split("?");
    const [pathname] = withoutQuery.split("#");
    const trimmed = String(pathname || "").trim().replace(/^\/+|\/+$/g, "").toLowerCase();
    return trimmed ? `/${trimmed}` : "/";
}

export function resolveWebsitePage(pages = [], requestedPath = "/") {
    if (!Array.isArray(pages) || pages.length === 0) return null;
    const normalizedTarget = normalizeWebsitePageSlug(requestedPath);

    return (
        pages.find((p) => normalizeWebsitePageSlug(p.slug) === normalizedTarget) ||
        pages.find((p) => p.isHomePage || normalizeWebsitePageSlug(p.slug) === "/") ||
        pages[0]
    );
}
