// src/features/editor/state/pageState.js

export const CORE_CONTENT_KEYS = [
    "hero",
    "products",
    "about",
    "testimonials",
];

export const PREVIEW_MODES = [
    { id: "responsive", label: "Responsive", width: "w-full min-h-full" },
    { id: "mobile", label: "Mobile (380px)", width: "w-[380px]" },
    { id: "tablet", label: "Tablet (768px)", width: "w-[768px]" },
    { id: "laptop", label: "Laptop (1024px)", width: "w-[1024px]" },
];

/**
 * Copy the currently edited page's root aliases into its pages[] entry.
 */
export function syncPageData(config, pageId) {
    const pages = Array.isArray(config.pages) ? config.pages : [];

    return pages.map((page) => {
        if (page.id !== pageId) return page;

        return {
            ...page,
            sections: config.sections || page.sections || [],
            content: {
                ...(page.content || {}),
                ...Object.fromEntries(
                    CORE_CONTENT_KEYS.map((key) => [
                        key,
                        config[key] ?? page.content?.[key],
                    ])
                ),
            },
            custom: config.custom ?? page.custom ?? {},
            seo: config.seo ?? page.seo ?? {},
        };
    });
}

/**
 * Project a selected page into the root-level fields used by editor panels and renderers.
 */
export function projectPage(config, page) {
    if (!page) return config;

    return {
        ...config,
        hero: page.content?.hero,
        products: page.content?.products,
        about: page.content?.about,
        testimonials: page.content?.testimonials,
        sections: page.sections || [],
        custom: page.custom || {},
        seo: page.seo || {},
    };
}
