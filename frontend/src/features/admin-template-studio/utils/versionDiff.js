// src/features/admin-template-studio/utils/versionDiff.js
//
// Structural & configuration comparison helper for Studio Version History.

function countElementsInContainer(container) {
    if (!container || typeof container !== "object") return 0;
    const list = Array.isArray(container.elements)
        ? container.elements
        : Array.isArray(container.children)
          ? container.children
          : [];
    let count = 0;
    for (const item of list) {
        if (!item) continue;
        count += 1;
        if (Array.isArray(item.elements) || Array.isArray(item.children)) {
            count += countElementsInContainer(item);
        }
    }
    return count;
}

function summarizePages(config = {}) {
    const pages = Array.isArray(config?.pages) ? config.pages : [];
    const map = new Map();
    for (const page of pages) {
        if (!page?.id) continue;
        const customMap = page.custom || {};
        let elementCount = 0;
        for (const sec of Object.values(customMap)) {
            elementCount += countElementsInContainer(sec);
        }
        map.set(page.id, {
            id: page.id,
            name: page.name || page.id,
            slug: page.slug || "/",
            sectionCount: Array.isArray(page.sections) ? page.sections.length : 0,
            elementCount,
            raw: JSON.stringify(page),
        });
    }
    return map;
}

export function compareTemplateConfigs(olderConfig = {}, newerConfig = {}) {
    const oldPages = summarizePages(olderConfig);
    const newPages = summarizePages(newerConfig);

    const pagesAdded = [];
    const pagesRemoved = [];
    const pagesModified = [];

    for (const [id, info] of newPages.entries()) {
        if (!oldPages.has(id)) {
            pagesAdded.push(info);
        } else {
            const prev = oldPages.get(id);
            if (prev.raw !== info.raw) {
                pagesModified.push({
                    id,
                    name: info.name,
                    slug: info.slug,
                    sectionDelta: info.sectionCount - prev.sectionCount,
                    elementDelta: info.elementCount - prev.elementCount,
                });
            }
        }
    }

    for (const [id, info] of oldPages.entries()) {
        if (!newPages.has(id)) {
            pagesRemoved.push(info);
        }
    }

    const themeChanged =
        JSON.stringify(olderConfig?.theme || {}) !== JSON.stringify(newerConfig?.theme || {});
    const navbarChanged =
        JSON.stringify(olderConfig?.navbar || {}) !== JSON.stringify(newerConfig?.navbar || {});
    const footerChanged =
        JSON.stringify(olderConfig?.footer || {}) !== JSON.stringify(newerConfig?.footer || {});

    const hasChanges =
        pagesAdded.length > 0 ||
        pagesRemoved.length > 0 ||
        pagesModified.length > 0 ||
        themeChanged ||
        navbarChanged ||
        footerChanged;

    return {
        hasChanges,
        pagesAdded,
        pagesRemoved,
        pagesModified,
        globalChanges: [
            ...(themeChanged ? ["Theme palette / typography"] : []),
            ...(navbarChanged ? ["Global Navbar layout & links"] : []),
            ...(footerChanged ? ["Global Footer links & brand"] : []),
        ],
    };
}
