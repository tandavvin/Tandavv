// src/features/admin-template-studio/utils/schemaValidator.js
//
// Validates Admin Template Studio structure prior to saving or publishing.

import {
    isRenderableCoreSection,
    isRenderableCustomSection,
} from "../../templates/runtime/registries/sectionRegistry";
import { isRenderableElementKind } from "../../templates/runtime/registries/componentRegistry";
import {
    getNodeChildrenList,
    isContainerNode,
    isSafeGridTrackValue,
} from "./layoutEngine";
import {
    isSafeBackgroundValue,
    isSafeColorValue,
    isSafeCssValue,
    isValidFontWeight,
} from "../../templates/shared/utils/sectionStyles";
import { validateApiBindingConfig } from "../api-library/apiRegistryService";
import { validateActionConfig } from "../registry/actionRegistry";

function validateNodeBindingAndAction(node, contextLabel, errors) {
    if (!node || typeof node !== "object") return;
    if (node.dataSource) {
        const res = validateApiBindingConfig(node.dataSource);
        if (!res.valid) {
            for (const err of res.errors) {
                errors.push(`${contextLabel}: ${err}`);
            }
        }
    }
    if (node.action) {
        const res = validateActionConfig(node.action);
        if (!res.valid) {
            for (const err of res.errors) {
                errors.push(`${contextLabel}: ${err}`);
            }
        }
    }
}

function validateStyleFields(styles, contextLabel, errors) {
    if (!styles || typeof styles !== "object") return;
    if (styles.fontWeight !== undefined && !isValidFontWeight(styles.fontWeight)) {
        errors.push(`Invalid font weight "${styles.fontWeight}" in ${contextLabel}.`);
    }
    for (const cKey of ["color", "backgroundColor", "hoverColor", "hoverBg"]) {
        if (styles[cKey] && typeof styles[cKey] === "string" && !isSafeColorValue(styles[cKey])) {
            errors.push(`Invalid color "${styles[cKey]}" in ${contextLabel}.`);
        }
    }
    for (const bgKey of ["background", "backgroundImage"]) {
        if (styles[bgKey] && typeof styles[bgKey] === "string" && !isSafeBackgroundValue(styles[bgKey])) {
            errors.push(`Unsafe background value in ${contextLabel}.`);
        }
    }
    for (const cssKey of ["boxShadow", "textShadow", "transform", "border"]) {
        if (styles[cssKey] && typeof styles[cssKey] === "string" && !isSafeCssValue(styles[cssKey])) {
            errors.push(`Unsafe CSS "${cssKey}" value in ${contextLabel}.`);
        }
    }
    if (styles.states && typeof styles.states === "object") {
        for (const [stKey, stVal] of Object.entries(styles.states)) {
            validateStyleFields(stVal, `${contextLabel}:${stKey}`, errors);
        }
    }
}

function validateGridLayoutFields(layout, contextLabel, errors) {
    if (!layout || typeof layout !== "object") return;
    const trackFields = [
        ["gridTemplateColumns", "Grid Columns"],
        ["gridTemplateRows", "Grid Rows"],
        ["gridAutoColumns", "Auto Columns"],
        ["gridAutoRows", "Auto Rows"],
    ];
    for (const [key, label] of trackFields) {
        if (layout[key] && !isSafeGridTrackValue(layout[key])) {
            errors.push(`Invalid CSS ${label} track value in ${contextLabel}.`);
        }
    }
}

function validateContainerSubtree(containerNode, label, pageName, errors, visitedRefs = new Set()) {
    if (!containerNode || typeof containerNode !== "object") return;
    if (visitedRefs.has(containerNode)) {
        errors.push(`Circular container hierarchy detected inside "${label}" on page "${pageName}".`);
        return;
    }
    visitedRefs.add(containerNode);

    validateGridLayoutFields(containerNode.layout, `"${label}" (${pageName})`, errors);
    validateStyleFields(containerNode.styles, `"${label}" (${pageName})`, errors);
    validateNodeBindingAndAction(containerNode, `"${label}" (${pageName})`, errors);
    for (const bp of ["desktop", "tablet", "mobile"]) {
        validateGridLayoutFields(
            containerNode?.responsive?.[bp]?.layout,
            `"${label}" [${bp}] (${pageName})`,
            errors
        );
        validateStyleFields(
            containerNode?.responsive?.[bp]?.styles,
            `"${label}" [${bp}] (${pageName})`,
            errors
        );
    }

    const seenChildIds = new Set();
    for (const child of getNodeChildrenList(containerNode)) {
        if (!child || typeof child !== "object") continue;
        if (child.id) {
            if (seenChildIds.has(child.id)) {
                errors.push(`Duplicate child node ID "${child.id}" inside "${label}".`);
            }
            seenChildIds.add(child.id);
        }

        if (isContainerNode(child)) {
            validateContainerSubtree(
                child,
                child.label || child.id || "Nested Container",
                pageName,
                errors,
                visitedRefs
            );
        } else if (!isRenderableElementKind(child.kind)) {
            errors.push(`Unsupported element kind "${child.kind}" inside container "${label}".`);
        } else {
            validateGridLayoutFields(child.layout, `"${child.label || child.kind}"`, errors);
            validateStyleFields(child.styles, `"${child.label || child.kind}"`, errors);
            validateNodeBindingAndAction(child, `"${child.label || child.kind}" (${pageName})`, errors);
            for (const bp of ["desktop", "tablet", "mobile"]) {
                validateStyleFields(child?.responsive?.[bp]?.styles, `"${child.label || child.kind}" [${bp}]`, errors);
            }
        }
    }

    visitedRefs.delete(containerNode);
}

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

    if (studioConfig?.navbar) {
        validateContainerSubtree(studioConfig.navbar, "Navbar", "Global", errors);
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
            validateNodeBindingAndAction(
                custom,
                `Section "${sec.label || sec.id}" (${page.name})`,
                errors
            );
            if (custom.type === "element" && custom.element) {
                validateNodeBindingAndAction(
                    custom.element,
                    `Element "${custom.element.label || custom.element.kind}" (${page.name})`,
                    errors
                );
            }
            if (custom.type === "container") {
                validateContainerSubtree(
                    custom,
                    sec.label || sec.id,
                    page.name || page.id,
                    errors
                );
            }
        }
    }

    return {
        valid: errors.length === 0,
        errors,
    };
}
