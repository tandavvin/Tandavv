// src/features/admin-template-studio/utils/layoutEngine.js
//
// Canonical Visual Layout Engine:
// - Hydrates & syncs Navbar child elements (Logo, Company Name, Nav Links Container, Login, Signup)
// - Resolves Flex / Grid / Absolute layouts per breakpoint with desktop -> tablet -> mobile inheritance
// - Keeps desktop resizes isolated from explicit tablet/mobile overrides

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
    if (Array.isArray(navbar?.children) && navbar.children.length > 0) {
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
export function syncNavbarChildrenToLegacyFields(navbar = {}) {
    const children = Array.isArray(navbar?.children) ? navbar.children : null;
    if (!children) return navbar;

    const next = { ...navbar };
    const logoNode = children.find((c) => c.id === "nav-logo" || c.role === "nav-logo");
    const brandNode = children.find((c) => c.id === "nav-brand" || c.role === "nav-brand");
    const linksGroup = children.find((c) => c.id === "nav-links" || c.role === "nav-links");
    const loginNode = children.find((c) => c.id === "nav-login" || c.role === "nav-login");
    const signupNode = children.find((c) => c.id === "nav-signup" || c.role === "nav-signup");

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
