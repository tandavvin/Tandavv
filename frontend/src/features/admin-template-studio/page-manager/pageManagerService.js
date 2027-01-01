// src/features/admin-template-studio/page-manager/pageManagerService.js

import { createPageNode } from "../utils/elementUtils";
import { clonePageWithFreshIds } from "../clipboard/duplicateNode";

export function normalizeSlugString(rawSlug, fallback = "page") {
    const cleaned =
        "/" +
        String(rawSlug || fallback)
            .trim()
            .toLowerCase()
            .replace(/^\/+|\/+$/g, "")
            .replace(/[^a-z0-9/_:-]+/g, "-")
            .replace(/-+/g, "-");
    return cleaned === "/" ? "/" : cleaned.replace(/\/+$/, "");
}

export function createPageInStudio(studioConfig, { name, slug }) {
    const existingPages = studioConfig?.pages || [];
    const created = createPageNode({ name, slug, existingPages });
    if (existingPages.some((p) => p.slug === created.slug)) {
        return { nextConfig: studioConfig, createdPage: null, error: "Page URL slug already exists." };
    }
    return {
        nextConfig: {
            ...studioConfig,
            pages: [...existingPages, { ...created, showInNav: true }],
        },
        createdPage: created,
        error: "",
    };
}

export function renamePageInStudio(studioConfig, pageId, newName) {
    const trimmed = String(newName || "").trim().slice(0, 60);
    if (!trimmed) return studioConfig;
    return {
        ...studioConfig,
        pages: (studioConfig.pages || []).map((p) =>
            p.id === pageId ? { ...p, name: trimmed } : p
        ),
    };
}

export function updatePageSlugInStudio(studioConfig, pageId, rawSlug) {
    const pages = studioConfig?.pages || [];
    const target = pages.find((p) => p.id === pageId);
    if (!target) return { nextConfig: studioConfig, error: "Page not found." };
    if (target.isHomePage) {
        return {
            nextConfig: studioConfig,
            error: "Homepage URL is fixed at '/'. Use 'Set as Homepage' on another page instead.",
        };
    }

    const nextSlug = normalizeSlugString(rawSlug, target.id);
    if (!nextSlug || nextSlug === "/") {
        return {
            nextConfig: studioConfig,
            error: "Non-homepage slug cannot be '/' or empty.",
        };
    }
    if (pages.some((p) => p.id !== pageId && String(p.slug).toLowerCase() === nextSlug)) {
        return {
            nextConfig: studioConfig,
            error: `Slug "${nextSlug}" is already used by another page.`,
        };
    }

    return {
        nextConfig: {
            ...studioConfig,
            pages: pages.map((p) => (p.id === pageId ? { ...p, slug: nextSlug } : p)),
        },
        error: "",
    };
}

export function duplicatePageInStudio(studioConfig, pageId) {
    const pages = [...(studioConfig?.pages || [])];
    const idx = pages.findIndex((p) => p.id === pageId);
    if (idx < 0) return { nextConfig: studioConfig, duplicatedPage: null };

    const copy = clonePageWithFreshIds(pages[idx], pages);
    pages.splice(idx + 1, 0, copy);
    return {
        nextConfig: {
            ...studioConfig,
            pages,
        },
        duplicatedPage: copy,
    };
}

export function deletePageInStudio(studioConfig, pageId) {
    const pages = studioConfig?.pages || [];
    const target = pages.find((p) => p.id === pageId);
    if (!target || target.isHomePage || pages.length <= 1) {
        return { nextConfig: studioConfig, fallbackPageId: pages[0]?.id || "home" };
    }
    const remaining = pages.filter((p) => p.id !== pageId);
    const home = remaining.find((p) => p.isHomePage) || remaining[0];
    return {
        nextConfig: {
            ...studioConfig,
            pages: remaining,
        },
        fallbackPageId: home?.id || "home",
    };
}

export function setHomepageInStudio(studioConfig, pageId) {
    const pages = structuredClone(studioConfig?.pages || []);
    const targetIdx = pages.findIndex((p) => p.id === pageId);
    if (targetIdx < 0) return studioConfig;
    if (pages[targetIdx].isHomePage) return studioConfig;

    const usedSlugs = new Set(
        pages.filter((p) => p.id !== pageId && p.slug !== "/").map((p) => p.slug)
    );

    const updated = pages.map((p) => {
        if (p.id === pageId) {
            return { ...p, isHomePage: true, slug: "/" };
        }
        if (p.isHomePage || p.slug === "/") {
            let fallback = `/${p.id === "home" ? "landing" : p.id}`;
            let n = 2;
            while (usedSlugs.has(fallback)) {
                fallback = `/page-${n}`;
                n += 1;
            }
            usedSlugs.add(fallback);
            return { ...p, isHomePage: false, slug: fallback };
        }
        return p;
    });

    // Keep Homepage first for predictable site root & navigation order
    const [promoted] = updated.splice(targetIdx, 1);
    updated.unshift(promoted);

    return {
        ...studioConfig,
        pages: updated,
    };
}

export function reorderPageInStudio(studioConfig, pageId, direction) {
    const pages = [...(studioConfig?.pages || [])];
    const idx = pages.findIndex((p) => p.id === pageId);
    if (idx < 0) return studioConfig;

    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= pages.length) return studioConfig;

    const [item] = pages.splice(idx, 1);
    pages.splice(targetIdx, 0, item);
    return {
        ...studioConfig,
        pages,
    };
}

export function reorderPageByDrop(studioConfig, fromPageId, toPageId, position = "after") {
    if (!studioConfig || !fromPageId || !toPageId || fromPageId === toPageId) {
        return studioConfig;
    }
    const pages = [...(studioConfig.pages || [])];
    const fromIdx = pages.findIndex((p) => p.id === fromPageId);
    if (fromIdx < 0) return studioConfig;
    const [moved] = pages.splice(fromIdx, 1);

    const toIdx = pages.findIndex((p) => p.id === toPageId);
    if (toIdx < 0) return studioConfig;

    const insertIdx = position === "before" ? toIdx : toIdx + 1;
    pages.splice(insertIdx, 0, moved);
    return {
        ...studioConfig,
        pages,
    };
}

export function togglePageNavVisibilityInStudio(studioConfig, pageId) {
    return {
        ...studioConfig,
        pages: (studioConfig?.pages || []).map((p) =>
            p.id === pageId ? { ...p, showInNav: p.showInNav === false } : p
        ),
    };
}

export function updatePageSeoInStudio(studioConfig, pageId, seoPatch = {}) {
    return {
        ...studioConfig,
        pages: (studioConfig?.pages || []).map((p) =>
            p.id === pageId
                ? {
                      ...p,
                      seo: {
                          ...(p.seo || {}),
                          ...seoPatch,
                      },
                  }
                : p
        ),
    };
}
