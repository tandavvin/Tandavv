// src/features/admin-template-studio/utils/schemaValidator.js
//
// Validates Admin Template Studio structure prior to saving or publishing.

import {
    isRenderableCoreSection,
    isRenderableCustomSection,
} from "../../templates/runtime/registries/sectionRegistry";
import { isRenderableElementKind } from "../../templates/runtime/registries/componentRegistry";

export function validateStudioTemplate({ name, category, studioConfig }) {
    const errors = [];

    if (!name || !String(name).trim()) {
        errors.push("Template name is required.");
    }
    if (!category || !String(category).trim()) {
        errors.push("Template category is required.");
    }

    const pages = Array.isArray(studioConfig?.pages) ? studioConfig.pages : [];
    if (pages.length === 0) {
        errors.push("At least one page (Home) is required.");
        return { valid: false, errors };
    }

    const homePages = pages.filter((p) => p.isHomePage || p.slug === "/");
    if (homePages.length === 0) {
        errors.push("One Home page with slug '/' is required.");
    }

    const seenSlugs = new Set();
    for (const page of pages) {
        if (!page.id || !/^[a-z0-9][a-z0-9_-]{0,39}$/.test(page.id)) {
            errors.push(`Page "${page.name || page.id}" has an invalid ID.`);
        }
        const slug = String(page.slug || "").trim().toLowerCase();
        if (!slug) {
            errors.push(`Page "${page.name}" is missing a URL slug.`);
        } else if (seenSlugs.has(slug)) {
            errors.push(`Duplicate page slug detected: ${slug}`);
        }
        seenSlugs.add(slug);

        for (const sec of page.sections || []) {
            if (isRenderableCoreSection(sec.id)) continue;
            const custom = page.custom?.[sec.id];
            if (!custom) continue;
            if (!isRenderableCustomSection(custom.type)) {
                errors.push(`Unsupported section type "${custom.type}" on page "${page.name}".`);
                continue;
            }
            if (custom.type === "container") {
                for (const el of custom.elements || []) {
                    if (!isRenderableElementKind(el.kind)) {
                        errors.push(`Unsupported element kind "${el.kind}" inside container "${sec.label}".`);
                    }
                }
            }
        }
    }

    return {
        valid: errors.length === 0,
        errors,
    };
}
