// src/features/admin-template-studio/utils/layoutEngine.js
//
// Canonical Visual Layout Engine:
// - Hydrates & syncs Navbar child elements (Logo, Company Name, Nav Links Container, Login, Signup)
// - Resolves Flex / Grid / Absolute layouts per breakpoint with desktop -> tablet -> mobile inheritance
// - Keeps desktop resizes isolated from explicit tablet/mobile overrides

import {
    buildInlineStyle,
    buildNodeInteractionCss,
} from "../../templates/shared/utils/sectionStyles";

export const BREAKPOINT_CHAIN = {
    desktop: ["desktop"],
    tablet: ["desktop", "tablet"],
    mobile: ["desktop", "tablet", "mobile"],
};

const DEFAULT_NAV_LINKS = [
    { name: "Home", href: "/" },
    { name: "Products", href: "/products" },
    { name: "About", href: "/about" },
    { name: "Contact", href: "/contact" },
];

function slugToId(text, idx) {
    const clean = String(text || "link")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 20);
    return `nav-link-${clean || idx + 1}-${idx + 1}`;
}

/**
 * Ensure `navbar.children` exists as independent editable nodes synced with legacy navbar fields.
 */
export function ensureNavbarChildren(navbar = {}) {
    if (Array.isArray(navbar?.children)) {
        return navbar.children;
    }

    const linksSource =
        Array.isArray(navbar?.navLinks) && navbar.navLinks.length > 0
            ? navbar.navLinks
            : DEFAULT_NAV_LINKS;

    const navLinkNodes = linksSource.map((link, idx) => ({
        id: link.id || slugToId(link.name || link.label, idx),
        kind: "text_link",
        role: "nav-link",
        label: link.name || link.label || `Link ${idx + 1}`,
        visible: link.visible !== false,
        locked: Boolean(link.locked),
        data: {
            text: link.name || link.label || `Link ${idx + 1}`,
            link: link.href || "#",
            underline: Boolean(navbar?.enableUnderlineAnimation),
            badge: link.badge || "",
        },
        layout: {
            mode: "flex",
            x: idx * 96,
            y: 0,
            width: "auto",
            height: "auto",
        },
        styles: {
            fontSize: "14px",
            fontWeight: "500",
            color: "",
            hoverColor: "",
        },
        responsive: {},
        action: { type: "page", target: link.href || "#" },
    }));

    return [
        {
            id: "nav-logo",
            kind: "image",
            role: "nav-logo",
            label: "Logo Image",
            visible: true,
            locked: false,
            data: {
                src: navbar?.logoImg || "",
                link: navbar?.logoLink || "#top",
                alt: "Brand Logo",
                ratio: "auto",
                objectFit: "contain",
            },
            layout: {
                mode: "flex",
                x: 24,
                y: 18,
                width: "40px",
                height: "40px",
            },
            styles: {
                borderRadius: "8px",
                opacity: "1",
            },
            responsive: {},
            action: { type: "link", target: navbar?.logoLink || "#top" },
        },
        {
            id: "nav-brand",
            kind: "heading",
            role: "nav-brand",
            label: "Company Name",
            visible: true,
            locked: false,
            data: {
                tag: "h3",
                text: navbar?.logoName || "TANDAVV",
                align: "left",
            },
            layout: {
                mode: "flex",
                x: 76,
                y: 22,
                width: "auto",
                height: "auto",
            },
            styles: {
                fontSize: "20px",
                fontWeight: "700",
                color: "",
                fontFamily: "",
            },
            responsive: {},
            action: { type: "link", target: navbar?.logoLink || "#top" },
        },
        {
            id: "nav-links",
            kind: "nav_links_group",
            role: "nav-links",
            label: "Navigation Links",
            visible: navbar?.showNavLinks !== false,
            locked: false,
            data: {
                label: "Navigation Links",
            },
            layout: {
                mode: "flex",
                direction: "row",
                justifyContent: "center",
                alignItems: "center",
                gap: "24px",
                x: 340,
                y: 22,
                width: "auto",
                height: "auto",
            },
            styles: {},
            responsive: {},
            children: navLinkNodes,
        },
        {
            id: "nav-login",
            kind: "button",
            role: "nav-login",
            label: "Login Button",
            visible: navbar?.showLoginButton !== false,
            locked: false,
            data: {
                text: navbar?.loginText || "Login",
                link: navbar?.loginLink || "/login",
                variant: "outline",
                size: "sm",
                icon: "",
            },
            layout: {
                mode: "flex",
                x: 1160,
                y: 18,
                width: "auto",
                height: "auto",
                padding: "8px 16px",
            },
            styles: {
                borderRadius: "9999px",
                backgroundColor: "",
                color: "",
                border: "",
            },
            responsive: {},
            action: { type: "link", target: navbar?.loginLink || "/login" },
        },
        {
            id: "nav-signup",
            kind: "button",
            role: "nav-signup",
            label: "Signup Button",
            visible: navbar?.showSignUpButton !== false,
            locked: false,
            data: {
                text: navbar?.signUpText || "Sign Up",
                link: navbar?.signUpLink || "/signup",
                variant: "solid",
                size: "sm",
                icon: "",
            },
            layout: {
                mode: "flex",
                x: 1268,
                y: 18,
                width: "auto",
                height: "auto",
                padding: "8px 18px",
            },
            styles: {
                borderRadius: "9999px",
                backgroundColor: "",
                color: "",
                border: "",
            },
            responsive: {},
            action: { type: "link", target: navbar?.signUpLink || "/signup" },
        },
    ];
}

/**
 * Sync edits made to `navbar.children` back onto flat legacy navbar fields
 * so published storefronts and mobile menus always match.
 */
function findNavNodeRecursive(list = [], predicate) {
    for (const item of list) {
        if (!item) continue;
        if (predicate(item)) return item;
        const sub = getNodeChildrenList(item);
        if (sub.length > 0) {
            const hit = findNavNodeRecursive(sub, predicate);
            if (hit) return hit;
        }
    }
    return null;
}

function collectNavLinksRecursive(list = [], out = []) {
    for (const item of list) {
        if (!item) continue;
        if (item.kind === "text_link" || item.role === "nav-link") {
            if (item.visible !== false) {
                out.push({
                    id: item.id,
                    name: item.data?.text || item.label || "Link",
                    href: item.data?.link || "#",
                    badge: item.data?.badge || "",
                });
            }
        }
        const sub = getNodeChildrenList(item);
        if (sub.length > 0) {
            collectNavLinksRecursive(sub, out);
        }
    }
    return out;
}

export function syncNavbarChildrenToLegacyFields(navbar = {}) {
    const children = Array.isArray(navbar?.children) ? navbar.children : null;
    if (!children) return navbar;

    const next = { ...navbar };
    const logoNode = findNavNodeRecursive(children, (c) => c.id === "nav-logo" || c.role === "nav-logo");
    const brandNode = findNavNodeRecursive(children, (c) => c.id === "nav-brand" || c.role === "nav-brand");
    const linksGroup = findNavNodeRecursive(children, (c) => c.id === "nav-links" || c.role === "nav-links");
    const loginNode = findNavNodeRecursive(children, (c) => c.id === "nav-login" || c.role === "nav-login");
    const signupNode = findNavNodeRecursive(children, (c) => c.id === "nav-signup" || c.role === "nav-signup");

    if (logoNode) {
        next.logoImg = logoNode.visible === false ? "" : logoNode.data?.src ?? next.logoImg;
        if (logoNode.data?.link) next.logoLink = logoNode.data.link;
    }
    if (brandNode) {
        next.logoName = brandNode.visible === false ? "" : brandNode.data?.text ?? next.logoName;
    }
    if (linksGroup) {
        next.showNavLinks = linksGroup.visible !== false;
        if (Array.isArray(linksGroup.children)) {
            next.navLinks = linksGroup.children
                .filter((l) => l.visible !== false)
                .map((l) => ({
                    id: l.id,
                    name: l.data?.text || l.label || "Link",
                    href: l.data?.link || "#",
                    badge: l.data?.badge || "",
                }));
        }
    } else {
        const collected = collectNavLinksRecursive(children);
        if (collected.length > 0) {
            next.navLinks = collected;
        }
    }
    if (loginNode) {
        next.showLoginButton = loginNode.visible !== false;
        if (loginNode.data?.text !== undefined) next.loginText = loginNode.data.text;
        if (loginNode.data?.link !== undefined) next.loginLink = loginNode.data.link;
    }
    if (signupNode) {
        next.showSignUpButton = signupNode.visible !== false;
        if (signupNode.data?.text !== undefined) next.signUpText = signupNode.data.text;
        if (signupNode.data?.link !== undefined) next.signUpLink = signupNode.data.link;
    }

    return next;
}

/**
 * Resolve effective layout for a node at `viewport` using desktop -> tablet -> mobile inheritance.
 */
export function resolveNodeLayoutForViewport(node, viewport = "desktop") {
    const base = node?.layout && typeof node.layout === "object" ? node.layout : {};
    const chain = BREAKPOINT_CHAIN[viewport] || ["desktop"];
    let merged = { ...base };
    for (const bp of chain) {
        const bpLayout = node?.responsive?.[bp]?.layout;
        if (bpLayout && typeof bpLayout === "object") {
            merged = { ...merged, ...bpLayout };
        }
    }
    return merged;
}

/**
 * Update layout fields for a specific breakpoint (`desktop` | `tablet` | `mobile`)
 * without overwriting overrides on other breakpoints.
 */
export function patchNodeLayoutForViewport(node, viewport = "desktop", layoutPatch = {}) {
    if (!node || typeof node !== "object") return node;
    const bp = BREAKPOINT_CHAIN[viewport] ? viewport : "desktop";

    node.responsive = node.responsive && typeof node.responsive === "object"
        ? node.responsive
        : {};
    node.responsive[bp] = {
        ...(node.responsive[bp] || {}),
        layout: {
            ...(node.responsive[bp]?.layout || {}),
            ...layoutPatch,
        },
    };

    // Desktop acts as fallback base when tablet/mobile don't define explicit overrides
    if (bp === "desktop") {
        node.layout = {
            ...(node.layout && typeof node.layout === "object" ? node.layout : {}),
            ...layoutPatch,
        };
    }
    return node;
}

export function clearNodeViewportLayoutOverride(node, viewport = "desktop") {
    if (!node?.responsive?.[viewport]?.layout) return node;
    const nextBp = { ...node.responsive[viewport] };
    delete nextBp.layout;
    node.responsive[viewport] = nextBp;
    return node;
}

export function formatPxOrCss(val) {
    if (val === undefined || val === null || val === "") return undefined;
    if (typeof val === "number") return `${val}px`;
    const str = String(val).trim();
    if (!str) return undefined;
    return /^-?\d+(\.\d+)?$/.test(str) ? `${str}px` : str;
}

const VALID_CSS_POSITIONS = new Set(["static", "relative", "absolute", "sticky", "fixed"]);

export function resolveEffectivePosition(layout = {}) {
    const explicit = String(layout?.position || "").toLowerCase();
    if (VALID_CSS_POSITIONS.has(explicit)) return explicit;
    if (layout?.mode === "absolute") return "absolute";
    return "static";
}

/**
 * Resolve immediate parent nodeId for any Studio node without hardcoding component rules.
 */
export function getParentNodeId(nodeId) {
    if (!nodeId || nodeId === "website") return null;
    const parts = String(nodeId).split(":");
    const kind = parts[0];
    if (kind === "page") return "website";
    if (kind === "section" && parts[1]) return `page:${parts[1]}`;
    if (kind === "element" && parts[1] && parts[2]) {
        if (parts.length >= 5) {
            return parts.slice(0, -1).join(":");
        }
        return `section:${parts[1]}:${parts[2]}`;
    }
    return null;
}

export function isContainerNode(node) {
    if (!node || typeof node !== "object") return false;
    return (
        node.type === "container" ||
        node.kind === "container" ||
        node.kind === "nav_links_group" ||
        node.role === "nav-links"
    );
}

export function getNodeChildrenList(node) {
    if (!node || typeof node !== "object") return [];
    if (Array.isArray(node.elements)) return node.elements;
    if (Array.isArray(node.children)) return node.children;
    return [];
}

export function setNodeChildrenList(node, nextList) {
    if (!node || typeof node !== "object") return node;
    if (Array.isArray(node.children) && !Array.isArray(node.elements) && (node.role === "nav-links" || node.kind === "nav_links_group" || "logoName" in node)) {
        node.children = nextList;
    } else {
        node.elements = nextList;
    }
    return node;
}

export function findNodeInTreeBySegments(rootContainer, pathSegments = []) {
    if (!rootContainer || !Array.isArray(pathSegments) || pathSegments.length === 0) {
        return null;
    }
    let currentParent = rootContainer;
    for (let i = 0; i < pathSegments.length; i += 1) {
        const segId = pathSegments[i];
        const list = getNodeChildrenList(currentParent);
        const idx = list.findIndex((item) => item?.id === segId);
        if (idx < 0) return null;
        const found = list[idx];
        if (i === pathSegments.length - 1) {
            return { node: found, parent: currentParent, index: idx, list };
        }
        currentParent = found;
    }
    return null;
}

export function collectSubtreeIds(node, out = new Set()) {
    if (!node || typeof node !== "object") return out;
    if (node.id) out.add(node.id);
    for (const child of getNodeChildrenList(node)) {
        collectSubtreeIds(child, out);
    }
    return out;
}

/**
 * Prevent circular containment: true if `candidateContainerPathSegments` is equal to
 * or inside `movingNodePathSegments` (so dropping a container into itself or a descendant is blocked).
 */
export function hasCircularPathContainment(movingSegments = [], targetSegments = []) {
    if (!Array.isArray(movingSegments) || !Array.isArray(targetSegments)) return false;
    if (movingSegments.length === 0 || targetSegments.length < movingSegments.length) return false;
    return movingSegments.every((seg, i) => targetSegments[i] === seg);
}

const SAFE_TRACK_DANGER = /(expression\s*\(|javascript:|vbscript:|[{};]|url\s*\(|@import)/i;
const SAFE_TRACK_CHARS = /^[a-z0-9\s.,()%_-]+$/i;

/**
 * Validate CSS Grid track definitions such as `1fr`, `200px`, `minmax(200px, 1fr)`,
 * `repeat(auto-fit, minmax(200px, 1fr))`, or `repeat(3, 1fr)`.
 */
export function isSafeGridTrackValue(rawValue) {
    if (rawValue === undefined || rawValue === null) return true;
    const str = String(rawValue).trim();
    if (!str) return true;
    if (SAFE_TRACK_DANGER.test(str)) return false;
    if (!SAFE_TRACK_CHARS.test(str)) return false;

    // Balanced parentheses check for repeat(...) / minmax(...) / fit-content(...)
    let depth = 0;
    for (const ch of str) {
        if (ch === "(") depth += 1;
        else if (ch === ")") {
            depth -= 1;
            if (depth < 0) return false;
        }
    }
    return depth === 0;
}

export function resolveContainerEffectiveMode(containerNode, resolvedLayout = {}) {
    const raw =
        resolvedLayout?.mode ||
        containerNode?.layout?.mode ||
        containerNode?.layoutMode ||
        "stack";
    if (raw === "grid" || raw.startsWith("grid-")) return "grid";
    if (raw === "absolute") return "absolute";
    if (raw === "flex" || raw === "flex-wrap" || raw === "stack") return raw;
    return "flex";
}

export function resolveGridColumnsFromLayout(layout = {}, legacyMode = "") {
    if (layout?.gridTemplateColumns && isSafeGridTrackValue(layout.gridTemplateColumns)) {
        return layout.gridTemplateColumns;
    }
    const colCount = Number(layout?.gridColumns);
    if (Number.isFinite(colCount) && colCount >= 1 && colCount <= 24) {
        return `repeat(${Math.round(colCount)}, minmax(0, 1fr))`;
    }
    if (legacyMode === "grid-2") return "repeat(2, minmax(0, 1fr))";
    if (legacyMode === "grid-3") return "repeat(3, minmax(0, 1fr))";
    if (legacyMode === "grid-4") return "repeat(4, minmax(0, 1fr))";
    return "repeat(3, minmax(0, 1fr))";
}

/**
 * Safely convert a container's layout mode (`flex` <-> `grid` <-> `absolute`) for active breakpoint
 * without ever deleting child elements, styles, content, or responsive configs.
 */
export function convertContainerLayoutMode(
    containerNode,
    targetMode,
    { viewport = "desktop", measuredChildRects = null } = {}
) {
    if (!containerNode || typeof containerNode !== "object") return containerNode;

    const currentResolved = resolveNodeLayoutForViewport(containerNode, viewport);
    const prevEffective = resolveContainerEffectiveMode(containerNode, currentResolved);
    const normTarget =
        targetMode === "absolute"
            ? "absolute"
            : targetMode === "grid" || String(targetMode).startsWith("grid-")
            ? "grid"
            : targetMode === "stack"
            ? "stack"
            : "flex";

    const children = getNodeChildrenList(containerNode);

    if (normTarget === "absolute") {
        // Compute current relative coordinates from measured DOM rects or predictable staggered grid fallback
        const cols =
            prevEffective === "grid"
                ? Math.max(1, Number(currentResolved.gridColumns) || 3)
                : Math.max(1, Math.min(4, children.length || 1));
        const colW = 240;
        const rowH = 96;
        let maxBottom = 260;

        children.forEach((child, idx) => {
            const cResolved = resolveNodeLayoutForViewport(child, viewport);
            const measured = measuredChildRects?.[child.id];
            const prevAbs = cResolved._prevAbsolute || {};

            const x =
                measured && Number.isFinite(measured.x)
                    ? Math.round(measured.x)
                    : Number.isFinite(Number(cResolved.x))
                    ? Number(cResolved.x)
                    : Number.isFinite(Number(prevAbs.x))
                    ? Number(prevAbs.x)
                    : (idx % cols) * (colW + 16) + 24;
            const y =
                measured && Number.isFinite(measured.y)
                    ? Math.round(measured.y)
                    : Number.isFinite(Number(cResolved.y))
                    ? Number(cResolved.y)
                    : Number.isFinite(Number(prevAbs.y))
                    ? Number(prevAbs.y)
                    : Math.floor(idx / cols) * (rowH + 16) + 24;
            const w =
                cResolved.width && cResolved.width !== "auto"
                    ? cResolved.width
                    : measured?.width
                    ? `${Math.round(measured.width)}px`
                    : prevAbs.width || undefined;
            const h =
                cResolved.height && cResolved.height !== "auto"
                    ? cResolved.height
                    : measured?.height
                    ? `${Math.round(measured.height)}px`
                    : prevAbs.height || undefined;

            maxBottom = Math.max(maxBottom, y + (measured?.height || 88) + 28);

            patchNodeLayoutForViewport(child, viewport, {
                mode: "absolute",
                position: "absolute",
                x,
                y,
                left: `${x}px`,
                top: `${y}px`,
                ...(w ? { width: w } : {}),
                ...(h ? { height: h } : {}),
            });
        });

        patchNodeLayoutForViewport(containerNode, viewport, {
            mode: "absolute",
            position: currentResolved.position && currentResolved.position !== "static"
                ? currentResolved.position
                : "relative",
            minHeight: currentResolved.minHeight || `${Math.max(240, maxBottom)}px`,
        });
        if ("layoutMode" in containerNode || containerNode.type === "container" || containerNode.kind === "container") {
            containerNode.layoutMode = "absolute";
        }
        return containerNode;
    }

    // Converting FROM Absolute -> Flex or Grid: sort children into natural visual reading order (top -> left)
    if (prevEffective === "absolute" && children.length > 0) {
        const ordered = [...children].sort((a, b) => {
            const la = resolveNodeLayoutForViewport(a, viewport);
            const lb = resolveNodeLayoutForViewport(b, viewport);
            const ya = Number(la.y ?? parseCssLengthSafe(la.top, 0));
            const yb = Number(lb.y ?? parseCssLengthSafe(lb.top, 0));
            const rowA = Math.round(ya / 24);
            const rowB = Math.round(yb / 24);
            if (rowA !== rowB) return rowA - rowB;
            const xa = Number(la.x ?? parseCssLengthSafe(la.left, 0));
            const xb = Number(lb.x ?? parseCssLengthSafe(lb.left, 0));
            return xa - xb;
        });
        setNodeChildrenList(containerNode, ordered);
    }

    // Normalize child layouts back to flow while stashing previous coordinates safely
    for (const child of getNodeChildrenList(containerNode)) {
        const cResolved = resolveNodeLayoutForViewport(child, viewport);
        const stash =
            prevEffective === "absolute"
                ? {
                      x: cResolved.x,
                      y: cResolved.y,
                      width: cResolved.width,
                      height: cResolved.height,
                  }
                : cResolved._prevAbsolute;
        patchNodeLayoutForViewport(child, viewport, {
            mode: normTarget === "grid" ? "grid" : "flex",
            position: "static",
            ...(stash ? { _prevAbsolute: stash } : {}),
        });
    }

    if (normTarget === "grid") {
        const colPreset =
            targetMode === "grid-2"
                ? 2
                : targetMode === "grid-3"
                ? 3
                : targetMode === "grid-4"
                ? 4
                : Number(currentResolved.gridColumns) || Math.min(3, Math.max(2, children.length || 2));
        const nextColsTrack =
            targetMode.startsWith("grid-") || !currentResolved.gridTemplateColumns
                ? `repeat(${colPreset}, minmax(0, 1fr))`
                : currentResolved.gridTemplateColumns;
        patchNodeLayoutForViewport(containerNode, viewport, {
            mode: "grid",
            gridColumns: colPreset,
            gridTemplateColumns: nextColsTrack,
            gap: currentResolved.gap || "16px",
        });
        if ("layoutMode" in containerNode || containerNode.type === "container" || containerNode.kind === "container") {
            containerNode.layoutMode = targetMode.startsWith("grid-") ? targetMode : "grid";
        }
        return containerNode;
    }

    // Flex or Stack conversion
    const isStack = normTarget === "stack";
    patchNodeLayoutForViewport(containerNode, viewport, {
        mode: isStack ? "stack" : targetMode === "flex-wrap" ? "flex-wrap" : "flex",
        flexDirection: isStack
            ? "column"
            : currentResolved.flexDirection || currentResolved.direction || "row",
        direction: isStack
            ? "column"
            : currentResolved.flexDirection || currentResolved.direction || "row",
        flexWrap: isStack ? "nowrap" : currentResolved.flexWrap || "wrap",
        gap: currentResolved.gap || "16px",
    });
    if ("layoutMode" in containerNode || containerNode.type === "container" || containerNode.kind === "container") {
        containerNode.layoutMode = isStack ? "stack" : targetMode === "flex-wrap" ? "flex-wrap" : "flex";
    }
    return containerNode;
}

function parseCssLengthSafe(val, fallback = 0) {
    if (typeof val === "number" && Number.isFinite(val)) return val;
    if (typeof val === "string") {
        const m = val.trim().match(/^(-?\d+(?:\.\d+)?)(px)?$/i);
        if (m) return Number(m[1]);
    }
    return fallback;
}

/**
 * Build inline CSS style object for Flex / CSS Grid / Absolute container nodes.
 */
export function buildContainerLayoutStyle(layout = {}, fallbackMode = "stack", fallbackGap = "16px") {
    const mode = layout?.mode || fallbackMode || "stack";
    const style = {
        minHeight: formatPxOrCss(layout?.minHeight) || undefined,
        maxHeight: formatPxOrCss(layout?.maxHeight) || undefined,
        width: formatPxOrCss(layout?.width) || undefined,
        minWidth: formatPxOrCss(layout?.minWidth) || undefined,
        maxWidth: formatPxOrCss(layout?.maxWidth) || undefined,
        height: formatPxOrCss(layout?.height) || undefined,
        padding: layout?.padding || undefined,
        overflow: layout?.overflow || undefined,
    };

    if (mode === "absolute") {
        style.position =
            layout?.position && layout.position !== "static" ? layout.position : "relative";
        style.minHeight = style.minHeight || "280px";
        return style;
    }

    if (mode === "grid" || String(mode).startsWith("grid-")) {
        style.display = "grid";
        style.gridTemplateColumns = resolveGridColumnsFromLayout(layout, mode);
        if (layout?.gridTemplateRows && isSafeGridTrackValue(layout.gridTemplateRows)) {
            style.gridTemplateRows = layout.gridTemplateRows;
        }
        if (layout?.gridAutoColumns && isSafeGridTrackValue(layout.gridAutoColumns)) {
            style.gridAutoColumns = layout.gridAutoColumns;
        }
        if (layout?.gridAutoRows && isSafeGridTrackValue(layout.gridAutoRows)) {
            style.gridAutoRows = layout.gridAutoRows;
        }
        if (layout?.gridAutoFlow) style.gridAutoFlow = layout.gridAutoFlow;
        if (layout?.justifyItems) style.justifyItems = layout.justifyItems;
        if (layout?.alignItems) style.alignItems = layout.alignItems;
        if (layout?.justifyContent) style.justifyContent = layout.justifyContent;
        if (layout?.alignContent) style.alignContent = layout.alignContent;
        if (layout?.rowGap) style.rowGap = formatPxOrCss(layout.rowGap);
        if (layout?.columnGap) style.columnGap = formatPxOrCss(layout.columnGap);
        if (!layout?.rowGap && !layout?.columnGap) {
            style.gap = formatPxOrCss(layout?.gap || fallbackGap);
        }
        return style;
    }

    // Flex or Stack
    style.display = "flex";
    style.flexDirection =
        mode === "stack"
            ? "column"
            : layout?.flexDirection || layout?.direction || "row";
    style.flexWrap =
        mode === "flex-wrap"
            ? layout?.flexWrap || "wrap"
            : layout?.flexWrap || (mode === "flex" ? "wrap" : "nowrap");
    if (layout?.justifyContent) style.justifyContent = layout.justifyContent;
    if (layout?.alignItems) style.alignItems = layout.alignItems;
    if (layout?.alignContent) style.alignContent = layout.alignContent;
    if (layout?.rowGap) style.rowGap = formatPxOrCss(layout.rowGap);
    if (layout?.columnGap) style.columnGap = formatPxOrCss(layout.columnGap);
    if (!layout?.rowGap && !layout?.columnGap) {
        style.gap = formatPxOrCss(layout?.gap || fallbackGap);
    }
    return style;
}

/**
 * Build inline CSS style object for a child node (flex item props, grid spans/placement,
 * absolute/relative/sticky/fixed coordinates, and rotation/transformOrigin).
 */
export function buildChildLayoutStyle(layout = {}, parentMode = "stack", idx = 0) {
    const pos = resolveEffectivePosition({
        ...layout,
        mode: parentMode === "absolute" ? "absolute" : layout?.mode,
    });
    const isAbs = pos === "absolute";
    const style = {
        width: formatPxOrCss(layout?.width) || undefined,
        height: formatPxOrCss(layout?.height) || undefined,
        minWidth: formatPxOrCss(layout?.minWidth) || undefined,
        maxWidth: formatPxOrCss(layout?.maxWidth) || undefined,
        minHeight: formatPxOrCss(layout?.minHeight) || undefined,
        maxHeight: formatPxOrCss(layout?.maxHeight) || undefined,
        zIndex: layout?.zIndex !== undefined && layout?.zIndex !== "" ? layout.zIndex : undefined,
    };

    // Rotation & transform origin
    if (layout?.rotate !== undefined && layout?.rotate !== "" && Number(layout.rotate) !== 0) {
        style.transform = `rotate(${Number(layout.rotate)}deg)`;
    } else if (layout?.transform) {
        style.transform = layout.transform;
    }
    if (layout?.transformOrigin) {
        style.transformOrigin = layout.transformOrigin;
    }

    // Flex child item controls
    if (layout?.alignSelf) style.alignSelf = layout.alignSelf;
    if (layout?.flexGrow !== undefined && layout?.flexGrow !== "") style.flexGrow = Number(layout.flexGrow);
    if (layout?.flexShrink !== undefined && layout?.flexShrink !== "") style.flexShrink = Number(layout.flexShrink);
    if (layout?.flexBasis !== undefined && layout?.flexBasis !== "") style.flexBasis = formatPxOrCss(layout.flexBasis);
    if (layout?.order !== undefined && layout?.order !== "") style.order = Number(layout.order);

    // Grid child item placement & spans
    if (layout?.justifySelf) style.justifySelf = layout.justifySelf;
    const colSpan = Number(layout?.gridColumnSpan);
    if (layout?.gridColumnStart || layout?.gridColumnEnd) {
        const start = layout.gridColumnStart || "auto";
        const end =
            layout.gridColumnEnd ||
            (Number.isFinite(colSpan) && colSpan > 1 ? `span ${colSpan}` : "auto");
        style.gridColumn = `${start} / ${end}`;
    } else if (Number.isFinite(colSpan) && colSpan > 1) {
        style.gridColumn = `span ${colSpan} / span ${colSpan}`;
    }

    const rowSpan = Number(layout?.gridRowSpan);
    if (layout?.gridRowStart || layout?.gridRowEnd) {
        const start = layout.gridRowStart || "auto";
        const end =
            layout.gridRowEnd ||
            (Number.isFinite(rowSpan) && rowSpan > 1 ? `span ${rowSpan}` : "auto");
        style.gridRow = `${start} / ${end}`;
    } else if (Number.isFinite(rowSpan) && rowSpan > 1) {
        style.gridRow = `span ${rowSpan} / span ${rowSpan}`;
    }

    if (pos !== "static") {
        style.position = pos;
        if (isAbs) {
            style.left =
                layout?.left !== undefined && layout?.left !== ""
                    ? formatPxOrCss(layout.left)
                    : formatPxOrCss(layout?.x ?? 24);
            style.top =
                layout?.top !== undefined && layout?.top !== ""
                    ? formatPxOrCss(layout.top)
                    : formatPxOrCss(layout?.y ?? 24 + idx * 56);
            if (style.zIndex === undefined) style.zIndex = idx + 1;
        } else {
            if (layout?.left !== undefined && layout?.left !== "") style.left = formatPxOrCss(layout.left);
            else if (layout?.x !== undefined && layout?.x !== "" && Number(layout.x) !== 0) {
                style.left = formatPxOrCss(layout.x);
            }
            if (layout?.top !== undefined && layout?.top !== "") style.top = formatPxOrCss(layout.top);
            else if (layout?.y !== undefined && layout?.y !== "" && Number(layout.y) !== 0) {
                style.top = formatPxOrCss(layout.y);
            }
        }
        if (layout?.right !== undefined && layout?.right !== "") style.right = formatPxOrCss(layout.right);
        if (layout?.bottom !== undefined && layout?.bottom !== "") style.bottom = formatPxOrCss(layout.bottom);
    }

    return style;
}

/**
 * Resolve effective visual styles for a node at `viewport` using desktop -> tablet -> mobile inheritance.
 */
export function resolveNodeStylesForViewport(node, viewport = "desktop") {
    const base = node?.styles && typeof node.styles === "object" ? node.styles : {};
    const chain = BREAKPOINT_CHAIN[viewport] || ["desktop"];
    let merged = { ...base };
    for (const bp of chain) {
        const bpNode = node?.responsive?.[bp];
        const bpStyles = bpNode?.styles;
        if (bpStyles && typeof bpStyles === "object") {
            merged = { ...merged, ...bpStyles };
        }
        // Backwards compatibility with flat responsive typography overrides
        if (bpNode?.fontSize && !bpStyles?.fontSize) {
            merged.fontSize = bpNode.fontSize;
        }
    }
    return merged;
}

/**
 * Update visual style fields for a specific breakpoint (`desktop` | `tablet` | `mobile`)
 * without overwriting overrides on other breakpoints.
 */
export function patchNodeStylesForViewport(node, viewport = "desktop", stylePatch = {}) {
    if (!node || typeof node !== "object") return node;
    const bp = BREAKPOINT_CHAIN[viewport] ? viewport : "desktop";

    node.responsive = node.responsive && typeof node.responsive === "object"
        ? node.responsive
        : {};
    node.responsive[bp] = {
        ...(node.responsive[bp] || {}),
        styles: {
            ...(node.responsive[bp]?.styles || {}),
            ...stylePatch,
        },
    };

    if (bp === "desktop") {
        node.styles = {
            ...(node.styles && typeof node.styles === "object" ? node.styles : {}),
            ...stylePatch,
        };
    }
    return node;
}

export function clearNodeViewportStyleOverride(node, viewport = "desktop") {
    if (!node?.responsive?.[viewport]?.styles) return node;
    const nextBp = { ...node.responsive[viewport] };
    delete nextBp.styles;
    node.responsive[viewport] = nextBp;
    return node;
}

const camelToKebabCss = (prop) => prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);

/**
 * Emit sanitized interaction-state CSS (`:hover`, `:focus-visible`, `:active`, `:disabled`)
 * shared cleanly across Studio Canvas previews and published sites.
 */
export function buildPublishedInteractionCss(config = {}) {
    const interactionRules = [];

    const visit = (node, attrVal) => {
        if (!node || typeof node !== "object") return;
        const safeAttr = String(attrVal || "").replace(/[^a-z0-9:_-]/gi, "");
        if (safeAttr && node.styles) {
            const sel = `[data-layout-node="${safeAttr}"]`;
            const stateCss = buildNodeInteractionCss(sel, node.styles);
            if (stateCss) interactionRules.push(stateCss);
        }
        for (const ch of getNodeChildrenList(node)) {
            visit(ch, ch?.id ? `${safeAttr ? `${safeAttr}:` : ""}${ch.id}` : safeAttr);
        }
    };

    if (config?.navbar) visit(config.navbar, "navbar");
    const customMap = config?.custom || config?.customSections;
    if (customMap && typeof customMap === "object") {
        for (const [secId, secCfg] of Object.entries(customMap)) {
            if (secCfg?.type === "container") visit(secCfg, secId);
            else if (secCfg?.type === "element") {
                visit(secCfg.element || secCfg, secId);
            }
        }
    }

    return interactionRules.join("\n");
}

/**
 * Emit sanitized responsive & interaction-state CSS rules for published runtime pages so
 * tablet/mobile styling, layouts, and hover/focus/active/disabled states match Studio breakpoints.
 */
export function buildPublishedResponsiveCss(config = {}) {
    const tabletRules = [];
    const mobileRules = [];
    const interactionCss = buildPublishedInteractionCss(config);

    const collectFromNodeBp = (selector, bpObj, targetArr) => {
        if (!bpObj || typeof bpObj !== "object") return;
        const layout = bpObj.layout || {};
        const styles = {
            ...(bpObj.styles || {}),
            ...(bpObj.fontSize && !bpObj.styles?.fontSize ? { fontSize: bpObj.fontSize } : {}),
        };
        const decls = [];
        if (layout.mode === "grid" || String(layout.mode || "").startsWith("grid-")) {
            decls.push("display: grid !important");
            const cols = resolveGridColumnsFromLayout(layout, layout.mode);
            if (isSafeGridTrackValue(cols)) decls.push(`grid-template-columns: ${cols} !important`);
        } else if (layout.mode === "flex" || layout.mode === "flex-wrap") {
            decls.push("display: flex !important");
        } else if (layout.mode === "stack") {
            decls.push("display: flex !important");
            decls.push("flex-direction: column !important");
        }
        if (layout.flexDirection && /^[a-z-]+$/.test(layout.flexDirection)) {
            decls.push(`flex-direction: ${layout.flexDirection} !important`);
        }
        if (layout.flexWrap && /^[a-z-]+$/.test(layout.flexWrap)) {
            decls.push(`flex-wrap: ${layout.flexWrap} !important`);
        }
        if (layout.gridTemplateColumns && isSafeGridTrackValue(layout.gridTemplateColumns)) {
            decls.push(`grid-template-columns: ${layout.gridTemplateColumns} !important`);
        } else if (layout.gridColumns && Number.isFinite(Number(layout.gridColumns))) {
            decls.push(`grid-template-columns: repeat(${Number(layout.gridColumns)}, minmax(0, 1fr)) !important`);
        }
        if (layout.gap && isSafeGridTrackValue(layout.gap)) decls.push(`gap: ${formatPxOrCss(layout.gap)} !important`);

        const inlineCss = buildInlineStyle({
            styles,
            layout: {
                ...layout,
                mode: undefined,
                flexDirection: undefined,
                flexWrap: undefined,
                gridTemplateColumns: undefined,
                gridColumns: undefined,
                gap: undefined,
            },
        });
        for (const [k, v] of Object.entries(inlineCss)) {
            if (v === undefined || v === null || v === "") continue;
            decls.push(`${camelToKebabCss(k)}: ${v} !important`);
        }

        if (decls.length > 0) {
            targetArr.push(`${selector} { ${decls.join("; ")}; }`);
        }
    };

    const visit = (node, attrVal) => {
        if (!node || typeof node !== "object") return;
        const safeAttr = String(attrVal || "").replace(/[^a-z0-9:_-]/gi, "");
        if (safeAttr) {
            const sel = `[data-layout-node="${safeAttr}"]`;
            if (node.responsive?.tablet) {
                collectFromNodeBp(sel, node.responsive.tablet, tabletRules);
            }
            if (node.responsive?.mobile) {
                collectFromNodeBp(sel, node.responsive.mobile, mobileRules);
            }
        }
        for (const ch of getNodeChildrenList(node)) {
            visit(ch, ch?.id ? `${safeAttr ? `${safeAttr}:` : ""}${ch.id}` : safeAttr);
        }
    };

    if (config?.navbar) visit(config.navbar, "navbar");
    const customMap = config?.custom || config?.customSections;
    if (customMap && typeof customMap === "object") {
        for (const [secId, secCfg] of Object.entries(customMap)) {
            if (secCfg?.type === "container") visit(secCfg, secId);
            else if (secCfg?.type === "element") {
                visit(secCfg.element || secCfg, secId);
            }
        }
    }

    const parts = [];
    if (interactionCss) {
        parts.push(interactionCss);
    }
    if (tabletRules.length > 0) {
        parts.push(`@media (max-width: 1023px) {\n${tabletRules.join("\n")}\n}`);
    }
    if (mobileRules.length > 0) {
        parts.push(`@media (max-width: 639px) {\n${mobileRules.join("\n")}\n}`);
    }
    return parts.join("\n");
}

/**
 * Build clickable ancestor breadcrumb trail from Website down to the selected node.
 */
export function getNodeBreadcrumbTrail(studioConfig, nodeId, websiteName = "Website") {
    const trail = [];
    let cursor = nodeId;
    const guard = new Set();

    while (cursor && !guard.has(cursor)) {
        guard.add(cursor);
        let label = cursor;
        if (cursor === "website") {
            label = websiteName || "Website";
        } else {
            const parts = cursor.split(":");
            if (parts[0] === "page") {
                const pg = (studioConfig?.pages || []).find((p) => p.id === parts[1]);
                label = pg?.name || parts[1] || "Page";
            } else if (parts[0] === "section") {
                const pg = (studioConfig?.pages || []).find((p) => p.id === parts[1]);
                const sec = (pg?.sections || []).find((s) => s.id === parts[2]);
                label = sec?.label || (parts[2] === "navbar" ? "Navbar" : parts[2]);
            } else if (parts[0] === "element") {
                const pathSegs = parts.slice(3);
                if (parts[2] === "navbar") {
                    const navRoot = { ...(studioConfig?.navbar || {}), children: ensureNavbarChildren(studioConfig?.navbar || {}) };
                    const found = findNodeInTreeBySegments(navRoot, pathSegs);
                    label = found?.node?.label || found?.node?.data?.text || pathSegs[pathSegs.length - 1];
                } else {
                    const pg = (studioConfig?.pages || []).find((p) => p.id === parts[1]);
                    const secCfg = pg?.custom?.[parts[2]];
                    if (secCfg?.type === "container") {
                        const found = findNodeInTreeBySegments(secCfg, pathSegs);
                        label = found?.node?.label || found?.node?.kind || pathSegs[pathSegs.length - 1];
                    } else {
                        const el = secCfg?.element;
                        label = el?.label || el?.kind || pathSegs[0];
                    }
                }
            }
        }
        trail.unshift({ nodeId: cursor, label });
        cursor = getParentNodeId(cursor);
    }

    return trail;
}
