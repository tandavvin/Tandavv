// src/features/admin-template-studio/utils/schemaValidator.js
//
// Validates Admin Template Studio structure, styles, layout, API bindings,
// declarative actions, and schema versions prior to saving or publishing.
// Distinguishes blocking `errors` from non-blocking `warnings`, with direct node IDs.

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
import {
    getApiSourceById,
    validateApiBindingConfig,
} from "../api-library/apiRegistryService";
import { validateActionConfig } from "../registry/actionRegistry";

function pushIssue(issues, severity, message, { pageId = null, nodeId = null, nodeLabel = "" } = {}) {
    issues.push({ severity, message, pageId, nodeId, nodeLabel });
}

function validateNodeBindingAndAction(node, contextLabel, meta, issues) {
    if (!node || typeof node !== "object") return;

    if (node.dataSource) {
        const res = validateApiBindingConfig(node.dataSource);
        if (!res.valid) {
            for (const err of res.errors) {
                pushIssue(issues, "error", `${contextLabel}: ${err}`, meta);
            }
        }
        if (node.dataSource.collection?.enabled) {
            const spec = node.dataSource.sourceId
                ? getApiSourceById(node.dataSource.sourceId)
                : null;
            if (!node.dataSource.dataPath && !spec?.defaultDataPath) {
                pushIssue(
                    issues,
                    "error",
                    `${contextLabel}: Dynamic collection requires a response dataPath.`,
                    meta
                );
            }
            if (isContainerNode(node) && getNodeChildrenList(node).length === 0) {
                pushIssue(
                    issues,
                    "warning",
                    `${contextLabel}: Repeater container has no child elements to repeat.`,
                    meta
                );
            }
        }
    }

    if (node.action) {
        const res = validateActionConfig(node.action);
        if (!res.valid) {
            for (const err of res.errors) {
                pushIssue(issues, "error", `${contextLabel}: ${err}`, meta);
            }
        }
        const aType = node.action.type;
        if (aType === "external" && !String(node.action.target || "").trim()) {
            pushIssue(
                issues,
                "warning",
                `${contextLabel}: External link action has an empty target URL.`,
                meta
            );
        }
        if (aType === "submit_api" && !String(node.action.target || "").trim()) {
            pushIssue(
                issues,
                "error",
                `${contextLabel}: Trigger API action requires an allowlisted API target.`,
                meta
            );
        }
    }
}

function validateStyleFields(styles, contextLabel, meta, issues) {
    if (!styles || typeof styles !== "object") return;
    if (styles.fontWeight !== undefined && !isValidFontWeight(styles.fontWeight)) {
        pushIssue(issues, "error", `Invalid font weight "${styles.fontWeight}" in ${contextLabel}.`, meta);
    }
    for (const cKey of ["color", "backgroundColor", "hoverColor", "hoverBg"]) {
        if (styles[cKey] && typeof styles[cKey] === "string" && !isSafeColorValue(styles[cKey])) {
            pushIssue(issues, "error", `Invalid color "${styles[cKey]}" in ${contextLabel}.`, meta);
        }
    }
    for (const bgKey of ["background", "backgroundImage"]) {
        if (styles[bgKey] && typeof styles[bgKey] === "string" && !isSafeBackgroundValue(styles[bgKey])) {
            pushIssue(issues, "error", `Unsafe background value in ${contextLabel}.`, meta);
        }
    }
    for (const cssKey of ["boxShadow", "textShadow", "transform", "border"]) {
        if (styles[cssKey] && typeof styles[cssKey] === "string" && !isSafeCssValue(styles[cssKey])) {
            pushIssue(issues, "error", `Unsafe CSS "${cssKey}" value in ${contextLabel}.`, meta);
        }
    }
    if (styles.states && typeof styles.states === "object") {
        for (const [stKey, stVal] of Object.entries(styles.states)) {
            validateStyleFields(stVal, `${contextLabel}:${stKey}`, meta, issues);
        }
    }
}

function validateGridLayoutFields(layout, contextLabel, meta, issues) {
    if (!layout || typeof layout !== "object") return;
    const trackFields = [
        ["gridTemplateColumns", "Grid Columns"],
        ["gridTemplateRows", "Grid Rows"],
        ["gridAutoColumns", "Auto Columns"],
        ["gridAutoRows", "Auto Rows"],
    ];
    for (const [key, label] of trackFields) {
        if (layout[key] && !isSafeGridTrackValue(layout[key])) {
            pushIssue(issues, "error", `Invalid CSS ${label} track value in ${contextLabel}.`, meta);
        }
    }
}

function validateElementRequiredProps(child, contextLabel, meta, issues) {
    if (!child || typeof child !== "object") return;
    const data = child.data || {};
    if (child.kind === "image" && !String(data.src || "").trim()) {
        pushIssue(issues, "warning", `${contextLabel}: Image element is missing an image URL.`, meta);
    }
    if (
        (child.kind === "button" || child.kind === "button_group") &&
        !String(data.text || "").trim()
    ) {
        pushIssue(issues, "warning", `${contextLabel}: Button label is empty.`, meta);
    }
    if (child.kind === "heading" && !String(data.text || "").trim()) {
        pushIssue(issues, "warning", `${contextLabel}: Heading text is empty.`, meta);
    }
}

function validateContainerSubtree(
    containerNode,
    label,
    pageName,
    issues,
    visitedRefs = new Set(),
    pathInfo = { pageId: null, nodeId: null }
) {
    if (!containerNode || typeof containerNode !== "object") return;
    if (visitedRefs.has(containerNode)) {
        pushIssue(
            issues,
            "error",
            `Circular container hierarchy detected inside "${label}" on page "${pageName}".`,
            { ...pathInfo, nodeLabel: label }
        );
        return;
    }
    visitedRefs.add(containerNode);

    const contMeta = { ...pathInfo, nodeLabel: label };
    validateGridLayoutFields(containerNode.layout, `"${label}" (${pageName})`, contMeta, issues);
    validateStyleFields(containerNode.styles, `"${label}" (${pageName})`, contMeta, issues);
    validateNodeBindingAndAction(containerNode, `"${label}" (${pageName})`, contMeta, issues);

    for (const bp of ["desktop", "tablet", "mobile"]) {
        validateGridLayoutFields(
            containerNode?.responsive?.[bp]?.layout,
            `"${label}" [${bp}] (${pageName})`,
            contMeta,
            issues
        );
        validateStyleFields(
            containerNode?.responsive?.[bp]?.styles,
            `"${label}" [${bp}] (${pageName})`,
            contMeta,
            issues
        );
    }

    const seenChildIds = new Set();
    for (const child of getNodeChildrenList(containerNode)) {
        if (!child || typeof child !== "object") continue;
        if (child.id) {
            if (seenChildIds.has(child.id)) {
                pushIssue(
                    issues,
                    "error",
                    `Duplicate child node ID "${child.id}" inside "${label}".`,
                    contMeta
                );
            }
            seenChildIds.add(child.id);
        }

        const childNodeId = pathInfo.nodeId && child.id
            ? pathInfo.nodeId.startsWith("section:")
                ? `element:${pathInfo.pageId || "home"}:${pathInfo.nodeId.split(":")[2]}:${child.id}`
                : `${pathInfo.nodeId}:${child.id}`
            : pathInfo.nodeId;
        const childMeta = { pageId: pathInfo.pageId, nodeId: childNodeId, nodeLabel: child.label || child.kind };

        if (isContainerNode(child)) {
            validateContainerSubtree(
                child,
                child.label || child.id || "Nested Container",
                pageName,
                issues,
                visitedRefs,
                { pageId: pathInfo.pageId, nodeId: childNodeId }
            );
        } else if (!isRenderableElementKind(child.kind)) {
            pushIssue(
                issues,
                "error",
                `Unsupported element kind "${child.kind}" inside container "${label}".`,
                childMeta
            );
        } else {
            validateGridLayoutFields(child.layout, `"${child.label || child.kind}"`, childMeta, issues);
            validateStyleFields(child.styles, `"${child.label || child.kind}"`, childMeta, issues);
            validateNodeBindingAndAction(child, `"${child.label || child.kind}" (${pageName})`, childMeta, issues);
            validateElementRequiredProps(child, `"${child.label || child.kind}" (${pageName})`, childMeta, issues);
            for (const bp of ["desktop", "tablet", "mobile"]) {
                validateStyleFields(
                    child?.responsive?.[bp]?.styles,
                    `"${child.label || child.kind}" [${bp}]`,
                    childMeta,
                    issues
                );
            }
        }
    }

    visitedRefs.delete(containerNode);
}

const SUPPORTED_SCHEMA_MAJORS = new Set(["1", "2"]);

export function validateStudioTemplate({
    name,
    category,
    description = "",
    thumbnail = "",
    studioConfig,
}) {
    const issues = [];

    if (!name || !String(name).trim()) {
        pushIssue(issues, "error", "Template name is required.", { nodeId: "website" });
    }
    if (!category || !String(category).trim()) {
        pushIssue(issues, "error", "Template category is required.", { nodeId: "website" });
    }
    if (!String(description || "").trim()) {
        pushIssue(issues, "warning", "Template description is recommended before publishing.", { nodeId: "website" });
    }
    if (!String(thumbnail || "").trim()) {
        pushIssue(issues, "warning", "Template thumbnail image is recommended for marketplace cards.", { nodeId: "website" });
    }

    const schemaVer = String(studioConfig?.templateVersion || "2.0.0").trim();
    const major = schemaVer.split(".")[0];
    if (!SUPPORTED_SCHEMA_MAJORS.has(major)) {
        pushIssue(
            issues,
            "error",
            `Unsupported template schema version "${schemaVer}".`,
            { nodeId: "website" }
        );
    } else if (major === "1") {
        pushIssue(
            issues,
            "warning",
            `Legacy schema v${schemaVer} detected; saving will upgrade to v2 multi-page format.`,
            { nodeId: "website" }
        );
    }

    const pages = Array.isArray(studioConfig?.pages) ? studioConfig.pages : [];
    if (pages.length === 0) {
        pushIssue(issues, "error", "At least one page (Home) is required.", { nodeId: "website" });
    } else {
        const homePages = pages.filter((p) => p.isHomePage || p.slug === "/");
        if (homePages.length === 0) {
            pushIssue(issues, "error", "One Home page with slug '/' is required.", {
                pageId: pages[0]?.id,
                nodeId: `page:${pages[0]?.id}`,
            });
        }
    }

    if (studioConfig?.navbar) {
        validateContainerSubtree(studioConfig.navbar, "Navbar", "Global", issues, new Set(), {
            pageId: pages[0]?.id || "home",
            nodeId: `section:${pages[0]?.id || "home"}:navbar`,
        });
    }

    const seenSlugs = new Set();
    const seenPageIds = new Set();
    for (const page of pages) {
        const pageMeta = { pageId: page.id, nodeId: `page:${page.id}`, nodeLabel: page.name || page.id };

        if (!page.id || !/^[a-z0-9][a-z0-9_-]{0,39}$/.test(page.id)) {
            pushIssue(issues, "error", `Page "${page.name || page.id}" has an invalid ID.`, pageMeta);
        } else if (seenPageIds.has(page.id)) {
            pushIssue(issues, "error", `Duplicate page ID detected: "${page.id}".`, pageMeta);
        }
        seenPageIds.add(page.id);

        const slug = String(page.slug || "").trim().toLowerCase();
        if (!slug) {
            pushIssue(issues, "error", `Page "${page.name}" is missing a URL slug.`, pageMeta);
        } else if (seenSlugs.has(slug)) {
            pushIssue(issues, "error", `Duplicate page slug detected: ${slug}`, pageMeta);
        }
        seenSlugs.add(slug);

        if (!String(page?.seo?.title || "").trim()) {
            pushIssue(issues, "warning", `Page "${page.name}" is missing an SEO Meta Title.`, pageMeta);
        }

        const seenSecIds = new Set();
        for (const sec of page.sections || []) {
            const secNodeId = `section:${page.id}:${sec.id}`;
            const secMeta = { pageId: page.id, nodeId: secNodeId, nodeLabel: sec.label || sec.id };

            if (seenSecIds.has(sec.id)) {
                pushIssue(issues, "error", `Duplicate section ID "${sec.id}" on page "${page.name}".`, secMeta);
            }
            seenSecIds.add(sec.id);

            if (isRenderableCoreSection(sec.id)) continue;
            const custom = page.custom?.[sec.id];
            if (!custom) continue;
            if (!isRenderableCustomSection(custom.type)) {
                pushIssue(issues, "error", `Unsupported section type "${custom.type}" on page "${page.name}".`, secMeta);
                continue;
            }
            validateNodeBindingAndAction(custom, `Section "${sec.label || sec.id}" (${page.name})`, secMeta, issues);
            if (custom.type === "element" && custom.element) {
                const elMeta = {
                    pageId: page.id,
                    nodeId: `element:${page.id}:${sec.id}:${custom.element.id}`,
                    nodeLabel: custom.element.label || custom.element.kind,
                };
                validateNodeBindingAndAction(custom.element, `Element "${custom.element.label || custom.element.kind}" (${page.name})`, elMeta, issues);
                validateElementRequiredProps(custom.element, `Element "${custom.element.label || custom.element.kind}" (${page.name})`, elMeta, issues);
            }
            if (custom.type === "container") {
                validateContainerSubtree(
                    custom,
                    sec.label || sec.id,
                    page.name || page.id,
                    issues,
                    new Set(),
                    { pageId: page.id, nodeId: secNodeId }
                );
            }
        }
    }

    const errors = issues.filter((i) => i.severity === "error").map((i) => i.message);
    const warnings = issues.filter((i) => i.severity === "warning").map((i) => i.message);

    return {
        valid: errors.length === 0,
        errors,
        warnings,
        issues,
    };
}
