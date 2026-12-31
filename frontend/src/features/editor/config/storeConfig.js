// src/Editor/storeConfig.js

import { mergeNavbar } from "./navbarConfig";
import { mergeHero } from "./heroConfig";

import {
    mergeProducts,
    mergeAbout,
    mergeTestimonials,
    mergeFooter
} from "./sectionsConfig";
import { mergeCustomSection } from "./customSectionsConfig";
import { mergeSeo } from "./siteConfig";
import { mergeTheme } from "../../../utils/theme";

export const CORE_SECTIONS = [
    { id: "navbar", label: "Navbar" },
    { id: "hero", label: "Hero" },
    { id: "products", label: "Products" },
    { id: "about", label: "About" },
    { id: "testimonials", label: "Reviews" },
    { id: "footer", label: "Footer" },
];

export const CORE_IDS = new Set(CORE_SECTIONS.map((s) => s.id));

// Normalize section order and preserve configured custom sections.
export function normalizeSections(saved, custom = {}) {
    const out = [];
    const seen = new Set();

    for (const item of Array.isArray(saved) ? saved : []) {
        if (!item || typeof item.id !== "string" || seen.has(item.id)) {
            continue;
        }

        if (CORE_IDS.has(item.id)) {
            const core = CORE_SECTIONS.find((s) => s.id === item.id);

            out.push({
                id: item.id,
                label: item.label || core.label,
            });

            seen.add(item.id);
        } else if (custom && custom[item.id]) {
            out.push({
                id: item.id,
                label: item.label || item.id,
                type: custom[item.id].type,
            });

            seen.add(item.id);
        }
    }

    if (out.length === 0) {
        return CORE_SECTIONS.map((s) => ({ ...s }));
    }

    // Keep all core sections available.
    for (const core of CORE_SECTIONS) {
        if (!seen.has(core.id)) {
            out.push({ ...core });
        }
    }

    return out;
}

// Creates the default page structure.
export function createDefaultPage() {
    return {
        id: "home",
        name: "Home",
        slug: "/",
        isHomePage: true,

        sections: CORE_SECTIONS.map((section) => ({
            ...section,
        })),

        content: {
            hero: mergeHero(),
            products: mergeProducts(),
            about: mergeAbout(),
            testimonials: mergeTestimonials(),
        },

        custom: {},
        seo: mergeSeo(),
    };
}


export function createPage({ id, name, slug }) {
    return {
        id,
        name,
        slug,
        isHomePage: false,

        sections: CORE_SECTIONS.map((section) => ({
            ...section,
        })),

        content: {
            hero: mergeHero(),
            products: mergeProducts(),
            about: mergeAbout(),
            testimonials: mergeTestimonials(),
        },

        custom: {},
        seo: mergeSeo(),
    };
}


// Converts an existing one-page store into a Home page.
export function buildLegacyHomePage(doc = {}) {
    const rawCustom =
        doc.customSections && typeof doc.customSections === "object"
            ? doc.customSections
            : {};

    const sections = normalizeSections(
        doc.sectionsOrder,
        rawCustom
    );

    const custom = {};

    for (const section of sections) {
        if (!CORE_IDS.has(section.id)) {
            custom[section.id] = mergeCustomSection(
                rawCustom[section.id]
            );
        }
    }

    return {
        id: "home",
        name: "Home",
        slug: "/",
        isHomePage: true,

        sections,

        content: {
            hero: mergeHero(doc.hero),
            products: mergeProducts(doc.products),
            about: mergeAbout(doc.about),
            testimonials: mergeTestimonials(doc.testimonials),
        },

        custom,
        seo: mergeSeo(doc.seo),
    };
}

// Normalizes an individual page received from the backend.
export function normalizePage(page = {}) {
    const rawCustom =
        page.custom && typeof page.custom === "object"
            ? page.custom
            : {};

    const sections = normalizeSections(
        page.sections,
        rawCustom
    );

    const rawContent =
        page.content && typeof page.content === "object"
            ? page.content
            : {};

    const custom = {};

    for (const section of sections) {
        if (!CORE_IDS.has(section.id)) {
            custom[section.id] = mergeCustomSection(
                rawCustom[section.id]
            );
        }
    }

    const slug =
        typeof page.slug === "string" && page.slug
            ? page.slug
            : "/";

    const isHomePage = slug === "/";

    return {

        id: page.id || (
            isHomePage
                ? "home"
                : slug.replace(/^\/+|\/+$/g, "").replace(/\//g, "-")
        ),


        name: page.name || (isHomePage ? "Home" : "Untitled Page"),
        slug,
        isHomePage,

        sections,

        content: {
            hero: mergeHero(rawContent.hero),
            products: mergeProducts(rawContent.products),
            about: mergeAbout(rawContent.about),
            testimonials: mergeTestimonials(rawContent.testimonials),
        },

        custom,
        seo: mergeSeo(page.seo),
    };
}

// Converts backend data into the editor's configuration.
export function configFromDoc(doc = {}) {
    const rawPages = Array.isArray(doc.pages)
        ? doc.pages
        : [];

    // Prefer saved multi-page configuration.
    // Otherwise migrate the old root-level configuration into Home.
    const pages =
        rawPages.length > 0
            ? rawPages.map(normalizePage)
            : [buildLegacyHomePage(doc)];

    const homePage =
        pages.find((page) => page.slug === "/") ||
        pages[0] ||
        createDefaultPage();

    return {
        storeName: doc.storeName || "My Store",
        templateId: doc.templateId || doc.templateSlug || "",
        ...(doc.templateVersion ? { templateVersion: doc.templateVersion } : {}),

        // Shared across all pages.
        navbar: mergeNavbar(doc.navbar),
        footer: mergeFooter(doc.footer),
        theme: mergeTheme(doc.theme),

        // Multi-page configuration.
        pages,

        // Temporary Home-page aliases for existing editor components.
        // These will be replaced with selected-page-aware updates.
        hero: homePage.content.hero,
        products: homePage.content.products,
        about: homePage.content.about,
        testimonials: homePage.content.testimonials,
        seo: homePage.seo,
        sections: homePage.sections,
        custom: homePage.custom,
    };
}


function syncActivePageWithLegacyFields(config, selectedPageId = "home") {
    const pages = Array.isArray(config.pages)
        ? config.pages
        : [];

    const activeIndex = pages.findIndex(
        (page) => page.id === selectedPageId
    );

    // If the selected page cannot be found, preserve all saved pages.
    if (activeIndex < 0) {
        return pages;
    }

    return pages.map((page, index) => {
        if (index !== activeIndex) return page;

        return {
            ...page,
            sections: config.sections || page.sections || [],
            content: {
                ...(page.content || {}),
                hero: config.hero,
                products: config.products,
                about: config.about,
                testimonials: config.testimonials,
            },
            custom: config.custom || {},
            seo: config.seo || {},
        };
    });
}

// Data sent to the backend during auto-save.
export function configToPayload(config, selectedPageId = "home") {
    const pages = syncActivePageWithLegacyFields(
        config,
        selectedPageId
    );

    // Legacy fields must always represent Home,
    // never whichever page happens to be selected.
    const homePage =
        pages.find((page) => page.slug === "/") ||
        pages[0] ||
        createDefaultPage();

    return {
        storeName: config.storeName,
        ...(config.templateVersion ? { templateVersion: config.templateVersion } : {}),

        // Shared configuration.
        navbar: config.navbar,
        footer: config.footer,
        theme: config.theme,

        // Multi-page configuration.
        pages,

        // Legacy compatibility: always use Home page data.
        hero: homePage.content.hero,
        products: homePage.content.products,
        about: homePage.content.about,
        testimonials: homePage.content.testimonials,
        seo: homePage.seo,
        sectionsOrder: homePage.sections,
        customSections: homePage.custom,
    };
}
