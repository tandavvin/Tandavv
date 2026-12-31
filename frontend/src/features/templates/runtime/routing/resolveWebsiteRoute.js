// src/features/templates/runtime/routing/resolveWebsiteRoute.js

import { normalizeWebsitePageSlug } from "./resolveWebsitePage";

export function resolveWebsiteRoute(href, { pages = [], domainMode = false, slug = "" } = {}) {
    if (!href || typeof href !== "string") return null;

    if (href.startsWith("#")) {
        return { type: "anchor", targetId: href.slice(1) };
    }

    if (href.startsWith("/")) {
        const [pathPart, hashPart] = href.split("#");
        const cleanSlug = normalizeWebsitePageSlug(pathPart);
        const matchedPage = (pages || []).find(
            (p) => normalizeWebsitePageSlug(p.slug) === cleanSlug
        );

        if (!matchedPage) return null;

        const destPath = domainMode
            ? cleanSlug
            : cleanSlug === "/"
              ? `/s/${slug}`
              : `/s/${slug}${cleanSlug}`;

        return {
            type: "page",
            page: matchedPage,
            destPath: hashPart ? `${destPath}#${hashPart}` : destPath,
            hasHash: Boolean(hashPart),
        };
    }

    return null;
}
