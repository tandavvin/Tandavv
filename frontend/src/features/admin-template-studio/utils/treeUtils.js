// src/features/admin-template-studio/utils/treeUtils.js
//
// Canonical template document tree utilities:
// Website -> Pages -> Sections / Containers -> Child Elements.
// All Studio views (Navigator, Canvas, Properties, Undo/Redo, Save/Publish)
// operate directly on this single canonical structure.

import {
    createContainerNode,
    createElementNode,
    createSectionNode,
} from "./elementUtils";
import {
    ensureNavbarChildren,
    resolveNodeLayoutForViewport,
    syncNavbarChildrenToLegacyFields,
} from "./layoutEngine";

const CORE_SECTION_IDS = new Set([
    "navbar",
    "hero",
    "products",
    "about",
    "testimonials",
    "footer",
]);

function makeElementSectionId(itemId, existingIds) {
    const clean = String(itemId || "el").toLowerCase().replace(/[^a-z0-9_-]/g, "");
    let idx = 1;
    let candidate = `el-${clean}-${idx}`;
    while (existingIds.has(candidate)) {
        idx += 1;
        candidate = `el-${clean}-${idx}`;
    }
    return candidate.slice(0, 40);
}

export function getPageById(studioCfg, pageId) {
    const pages = studioCfg?.pages || [];
    return pages.find((p) => p.id === pageId) || pages[0] || null;
}

/**
 * Normalize raw templateConfig (multi-page or legacy single-page) into a canonical multi-page object.
 */
export function normalizeStudioConfig(rawConfig = {}, fallbackName = "Untitled Template") {
    const cfg = rawConfig && typeof rawConfig === "object" ? structuredClone(rawConfig) : {};
    const hasPages = Array.isArray(cfg.pages) && cfg.pages.length > 0;

    let pages = hasPages
        ? cfg.pages.map((p, idx) => {
              const isHome = p.isHomePage === true || p.slug === "/" || idx === 0;
              return {
                  id: p.id || (isHome ? "home" : `page-${idx + 1}`),
                  name: p.name || (isHome ? "Home" : `Page ${idx + 1}`),
                  slug: isHome ? "/" : p.slug || `/page-${idx + 1}`,
                  isHomePage: isHome,
                  showInNav: p.showInNav !== false,
                  sections: Array.isArray(p.sections) ? p.sections : [],
                  content: p.content && typeof p.content === "object" ? p.content : {},
                  custom: p.custom && typeof p.custom === "object" ? p.custom : {},
                  seo: p.seo && typeof p.seo === "object" ? p.seo : {},
              };
          })
        : [
              {
                  id: "home",
                  name: "Home",
                  slug: "/",
                  isHomePage: true,
                  sections:
                      Array.isArray(cfg.sectionsOrder) && cfg.sectionsOrder.length > 0
                          ? cfg.sectionsOrder
                          : [
                                { id: "navbar", label: "Navbar" },
                                { id: "hero", label: "Hero Section" },
                                { id: "products", label: "Products Section" },
                                { id: "footer", label: "Footer Section" },
                            ],
                  content: {
                      hero: cfg.hero || { variant: "split", visible: true, title: fallbackName },
                      products: cfg.products || { visible: true },
                      about: cfg.about || { visible: false },
                      testimonials: cfg.testimonials || { visible: false },
                  },
                  custom:
                      cfg.customSections && typeof cfg.customSections === "object"
                          ? cfg.customSections
                          : {},
                  seo: cfg.seo && typeof cfg.seo === "object" ? cfg.seo : {},
              },
          ];

    pages = pages.map((page) => {
        const list = [...page.sections];
        if (!list.some((s) => s.id === "navbar")) {
            list.unshift({ id: "navbar", label: "Navbar" });
        }
        if (!list.some((s) => s.id === "footer")) {
            list.push({ id: "footer", label: "Footer" });
        }
        return { ...page, sections: list };
    });

    return {
        theme:
            cfg.theme && typeof cfg.theme === "object"
                ? cfg.theme
                : { brand: "blue", font: "inter", pageBackground: "white" },
        navbar: (() => {
            const rawNav =
                cfg.navbar && typeof cfg.navbar === "object"
                    ? cfg.navbar
                    : { logoName: fallbackName, backgroundColor: "white" };
            return {
                ...rawNav,
                layout:
                    rawNav.layout && typeof rawNav.layout === "object"
                        ? rawNav.layout
                        : {
                              mode: "flex",
                              width: "100%",
                              minHeight: "72px",
                              padding: "14px 24px",
                              justifyContent: "space-between",
                              alignItems: "center",
                          },
                children: ensureNavbarChildren(rawNav),
            };
        })(),
        footer:
            cfg.footer && typeof cfg.footer === "object"
                ? cfg.footer
                : { logoName: fallbackName, backgroundColor: "slate" },
        pages,
    };
}

/**
 * Sync Home page aliases to root so legacy storefront renderers remain compatible.
 */
export function serializeStudioConfig(studioCfg) {
    const pages = Array.isArray(studioCfg?.pages) ? studioCfg.pages : [];
    const home = pages.find((p) => p.isHomePage || p.slug === "/") || pages[0];

    return {
        theme: studioCfg.theme || {},
        navbar: studioCfg.navbar || {},
        footer: studioCfg.footer || {},
        hero: home?.content?.hero || {},
        products: home?.content?.products || {},
        about: home?.content?.about || {},
        testimonials: home?.content?.testimonials || {},
        sectionsOrder: home?.sections || [],
        customSections: home?.custom || {},
        seo: home?.seo || {},
        pages,
    };
}

export function buildNavigatorTree(studioCfg, templateName = "My Website") {
    const pages = Array.isArray(studioCfg?.pages) ? studioCfg.pages : [];

    return {
        nodeId: "website",
        nodeType: "website",
        label: templateName || "My Website",
        children: pages.map((page) => ({
            nodeId: `page:${page.id}`,
            nodeType: "page",
            pageId: page.id,
            slug: page.slug,
            isHomePage: Boolean(page.isHomePage),
            label: page.name || "Page",
            children: (page.sections || []).map((sec) => {
                const isCore = CORE_SECTION_IDS.has(sec.id);
                const customCfg = !isCore ? page.custom?.[sec.id] : null;
                const isContainer = customCfg?.type === "container";
                const sectionData = isCore
                    ? sec.id === "navbar"
                        ? studioCfg.navbar
                        : sec.id === "footer"
                        ? studioCfg.footer
                        : page.content?.[sec.id]
                    : customCfg;

                let children = [];
                if (isContainer) {
                    children = (customCfg?.elements || []).map((el) => ({
                        nodeId: `element:${page.id}:${sec.id}:${el.id}`,
                        nodeType: "element",
                        pageId: page.id,
                        sectionId: sec.id,
                        elementId: el.id,
                        kind: el.kind,
                        visible: el.visible !== false,
                        label: el.label || el.kind,
                        children: [],
                    }));
                } else if (customCfg?.type === "element" && customCfg?.element) {
                    const el = customCfg.element;
                    children = [
                        {
                            nodeId: `element:${page.id}:${sec.id}:${el.id || "main"}`,
                            nodeType: "element",
                            pageId: page.id,
                            sectionId: sec.id,
                            elementId: el.id || "main",
                            kind: el.kind,
                            visible: el.visible !== false,
                            label: el.label || sec.label || el.kind,
                            children: [],
                        },
                    ];
                }

                return {
                    nodeId: `section:${page.id}:${sec.id}`,
                    nodeType: isContainer ? "container" : "section",
                    pageId: page.id,
                    sectionId: sec.id,
                    sectionType: isCore ? sec.id : customCfg?.type || sec.type || "custom",
                    isCore,
                    visible: sectionData?.visible !== false,
                    label: sec.label || sec.id,
                    children,
                };
            }),
        })),
    };
}

export function getSectionData(studioCfg, pageId, sectionId) {
    if (sectionId === "navbar") return studioCfg?.navbar || {};
    if (sectionId === "footer") return studioCfg?.footer || {};
    const page = getPageById(studioCfg, pageId);
    if (!page) return {};
    if (CORE_SECTION_IDS.has(sectionId)) {
        return page.content?.[sectionId] || {};
    }
    return page.custom?.[sectionId] || {};
}

function resolveInsertionIndex(page, anchorSectionId, position = "after") {
    const sections = page.sections || [];
    if (anchorSectionId) {
        const anchorIdx = sections.findIndex((s) => s.id === anchorSectionId);
        if (anchorIdx >= 0) {
            if (position === "before" && sections[anchorIdx].id !== "navbar") {
                return anchorIdx;
            }
            if (sections[anchorIdx].id !== "footer") {
                return anchorIdx + 1;
            }
        }
    }
    const footerIdx = sections.findIndex((s) => s.id === "footer");
    return footerIdx >= 0 ? footerIdx : sections.length;
}

/**
 * Insert a new Element, Container, or Section under the appropriate parent.
 */
export function insertStudioItem(
    studioCfg,
    { category, itemId, pageId, targetNodeId = null, anchorSectionId = null, position = "after" }
) {
    const next = structuredClone(studioCfg);
    const page = getPageById(next, pageId);
    if (!page) return { nextConfig: studioCfg, selectedNodeId: null };

    const existingSectionIds = new Set((page.sections || []).map((s) => s.id));
    let selectedSecId = anchorSectionId;
    if (!selectedSecId && typeof targetNodeId === "string") {
        const parts = targetNodeId.split(":");
        if ((parts[0] === "section" || parts[0] === "element") && parts[2]) {
            selectedSecId = parts[2];
        }
    }

    if (category === "sections") {
        const created = createSectionNode(itemId, existingSectionIds);
        if (created.kind === "core") {
            if (created.id === "navbar") {
                next.navbar = { ...next.navbar, ...created.config };
            } else if (created.id === "footer") {
                next.footer = { ...next.footer, ...created.config };
            } else {
                page.content = {
                    ...(page.content || {}),
                    [created.id]: {
                        ...(page.content?.[created.id] || {}),
                        ...created.config,
                        visible: true,
                    },
                };
                if (!page.sections.some((s) => s.id === created.id)) {
                    const insertIdx = resolveInsertionIndex(page, selectedSecId, position);
                    page.sections.splice(insertIdx, 0, { id: created.id, label: created.label });
                }
            }
            return {
                nextConfig: next,
                selectedNodeId: `section:${page.id}:${created.id}`,
            };
        }

        const insertIdx = resolveInsertionIndex(page, selectedSecId, position);
        page.sections.splice(insertIdx, 0, {
            id: created.id,
            label: created.label,
            type: created.type,
        });
        page.custom = { ...(page.custom || {}), [created.id]: created.config };
        return {
            nextConfig: next,
            selectedNodeId: `section:${page.id}:${created.id}`,
        };
    }

    if (category === "containers") {
        const containerNode = createContainerNode(itemId, existingSectionIds);
        const insertIdx = resolveInsertionIndex(page, selectedSecId, position);
        page.sections.splice(insertIdx, 0, {
            id: containerNode.id,
            label: containerNode.label,
            type: "container",
        });
        page.custom = { ...(page.custom || {}), [containerNode.id]: containerNode.config };
        return {
            nextConfig: next,
            selectedNodeId: `section:${page.id}:${containerNode.id}`,
        };
    }

    if (category === "elements") {
        // Insert inside Navbar if selectedSecId === "navbar"
        if (selectedSecId === "navbar") {
            next.navbar = next.navbar || {};
            next.navbar.children = ensureNavbarChildren(next.navbar);
            const isTargetingLinksGroup =
                typeof targetNodeId === "string" &&
                targetNodeId.includes(":navbar:nav-links");
            if (isTargetingLinksGroup) {
                const linksGroup = next.navbar.children.find(
                    (c) => c.id === "nav-links" || c.role === "nav-links"
                );
                if (linksGroup) {
                    const existingLinkIds = new Set(
                        (linksGroup.children || []).map((l) => l.id)
                    );
                    const newEl = createElementNode(itemId, existingLinkIds);
                    const linkNode = {
                        ...newEl,
                        kind: "text_link",
                        role: "nav-link",
                        label: newEl.data?.text || "New Link",
                        data: {
                            text: newEl.data?.text || "New Link",
                            link: newEl.data?.link || "#",
                            underline: false,
                            badge: "",
                        },
                    };
                    linksGroup.children = [...(linksGroup.children || []), linkNode];
                    next.navbar = syncNavbarChildrenToLegacyFields(next.navbar);
                    return {
                        nextConfig: next,
                        selectedNodeId: `element:${page.id}:navbar:${linksGroup.id}:${linkNode.id}`,
                    };
                }
            }

            const existingNavIds = new Set(next.navbar.children.map((c) => c.id));
            const newEl = createElementNode(itemId, existingNavIds);
            next.navbar.children = [...next.navbar.children, newEl];
            next.navbar = syncNavbarChildrenToLegacyFields(next.navbar);
            return {
                nextConfig: next,
                selectedNodeId: `element:${page.id}:navbar:${newEl.id}`,
            };
        }

        // Insert into Container if selectedNodeId or anchor points to a Container
        const targetContainerId =
            selectedSecId && page.custom?.[selectedSecId]?.type === "container"
                ? selectedSecId
                : null;

        if (targetContainerId) {
            const containerCfg = page.custom[targetContainerId];
            const existingElIds = new Set((containerCfg.elements || []).map((e) => e.id));
            const newEl = createElementNode(itemId, existingElIds);
            containerCfg.elements = [...(containerCfg.elements || []), newEl];
            return {
                nextConfig: next,
                selectedNodeId: `element:${page.id}:${targetContainerId}:${newEl.id}`,
            };
        }

        // Otherwise insert directly after the currently focused section (e.g. Hero)
        const newSecId = makeElementSectionId(itemId, existingSectionIds);
        const elNode = createElementNode(itemId, new Set());
        const insertIdx = resolveInsertionIndex(page, selectedSecId, position);
        page.sections.splice(insertIdx, 0, {
            id: newSecId,
            label: elNode.label,
            type: "element",
        });
        page.custom = {
            ...(page.custom || {}),
            [newSecId]: {
                type: "element",
                kind: elNode.kind,
                element: elNode,
                data: elNode.data,
                styles: elNode.styles,
                layout: elNode.layout,
                responsive: elNode.responsive,
                dataSource: elNode.dataSource,
                action: elNode.action,
                customCss: elNode.customCss,
                background: "white",
                spacing: "compact",
                visible: true,
            },
        };
        return {
            nextConfig: next,
            selectedNodeId: `element:${page.id}:${newSecId}:${elNode.id}`,
        };
    }

    return { nextConfig: studioCfg, selectedNodeId: null };
}

/**
 * Move an element between containers (or from a standalone element section into a container)
 * and reorder within the same container cleanly.
 */
export function moveStudioElement(
    studioCfg,
    { pageId, fromSectionId, elementId = null, toSectionId, beforeElementId = null }
) {
    const next = structuredClone(studioCfg);
    const page = getPageById(next, pageId);
    if (!page || !fromSectionId || !toSectionId) {
        return { nextConfig: studioCfg, selectedNodeId: null };
    }

    const fromSec = page.custom?.[fromSectionId];
    const toSec = page.custom?.[toSectionId];
    if (!fromSec || !toSec || toSec.type !== "container") {
        return { nextConfig: studioCfg, selectedNodeId: null };
    }

    let movedEl = null;
    if (fromSec.type === "container" && elementId) {
        const list = [...(fromSec.elements || [])];
        const idx = list.findIndex((el) => el.id === elementId);
        if (idx < 0) return { nextConfig: studioCfg, selectedNodeId: null };
        [movedEl] = list.splice(idx, 1);
        fromSec.elements = list;
    } else if (fromSec.type === "element") {
        movedEl = structuredClone(
            fromSec.element || {
                id: elementId || fromSectionId,
                kind: fromSec.kind,
                label: fromSec.kind,
                visible: fromSec.visible !== false,
                data: fromSec.data || {},
                styles: fromSec.styles || {},
                layout: fromSec.layout || {},
                responsive: fromSec.responsive || {},
                dataSource: fromSec.dataSource || null,
                action: fromSec.action || { type: "none", target: "" },
                customCss: fromSec.customCss || "",
            }
        );
        // Remove standalone wrapper section
        page.sections = (page.sections || []).filter((s) => s.id !== fromSectionId);
        delete page.custom[fromSectionId];
    }

    if (!movedEl) {
        return { nextConfig: studioCfg, selectedNodeId: null };
    }

    const destList = [...(toSec.elements || [])];
    // Prevent ID collision when transferring across sections
    if (fromSectionId !== toSectionId && destList.some((e) => e.id === movedEl.id)) {
        movedEl.id = `${movedEl.id}-${Date.now().toString(36).slice(-4)}`.slice(0, 40);
    }

    const insertIdx = beforeElementId
        ? destList.findIndex((e) => e.id === beforeElementId)
        : -1;
    if (insertIdx >= 0) {
        destList.splice(insertIdx, 0, movedEl);
    } else {
        destList.push(movedEl);
    }
    toSec.elements = destList;

    return {
        nextConfig: next,
        selectedNodeId: `element:${page.id}:${toSectionId}:${movedEl.id}`,
    };
}

/**
 * Reorder or duplicate a child element inside a container section.
 */
export function mutateContainerChild(studioCfg, { pageId, sectionId, elementId, action }) {
    const next = structuredClone(studioCfg);
    const page = getPageById(next, pageId);
    const container = page?.custom?.[sectionId];
    if (!container || container.type !== "container") {
        return { nextConfig: studioCfg, selectedNodeId: null };
    }

    const list = [...(container.elements || [])];
    const idx = list.findIndex((el) => el.id === elementId);
    if (idx < 0) return { nextConfig: studioCfg, selectedNodeId: null };

    if (action === "up" && idx > 0) {
        const [item] = list.splice(idx, 1);
        list.splice(idx - 1, 0, item);
        container.elements = list;
        return { nextConfig: next, selectedNodeId: `element:${page.id}:${sectionId}:${item.id}` };
    }
    if (action === "down" && idx < list.length - 1) {
        const [item] = list.splice(idx, 1);
        list.splice(idx + 1, 0, item);
        container.elements = list;
        return { nextConfig: next, selectedNodeId: `element:${page.id}:${sectionId}:${item.id}` };
    }
    if (action === "duplicate") {
        const orig = list[idx];
        const copy = structuredClone(orig);
        copy.id = `${orig.id}-copy-${Date.now().toString(36).slice(-3)}`.slice(0, 40);
        copy.label = `${orig.label || orig.kind} Copy`;
        list.splice(idx + 1, 0, copy);
        container.elements = list;
        return { nextConfig: next, selectedNodeId: `element:${page.id}:${sectionId}:${copy.id}` };
    }
    if (action === "delete") {
        list.splice(idx, 1);
        container.elements = list;
        return { nextConfig: next, selectedNodeId: `section:${page.id}:${sectionId}` };
    }

    return { nextConfig: studioCfg, selectedNodeId: null };
}

export function updateStudioNode(studioCfg, nodeId, patchFn) {
    const next = structuredClone(studioCfg);

    if (!nodeId || nodeId === "website") {
        patchFn(next);
        return next;
    }

    const parts = nodeId.split(":");
    const kind = parts[0];

    if (kind === "page") {
        const page = getPageById(next, parts[1]);
        if (page) patchFn(page);
        return next;
    }

    if (kind === "section") {
        const [, pageId, sectionId] = parts;
        if (sectionId === "navbar") {
            next.navbar = next.navbar || {};
            patchFn(next.navbar);
            return next;
        }
        if (sectionId === "footer") {
            next.footer = next.footer || {};
            patchFn(next.footer);
            return next;
        }
        const page = getPageById(next, pageId);
        if (!page) return next;
        if (CORE_SECTION_IDS.has(sectionId)) {
            page.content = page.content || {};
            page.content[sectionId] = page.content[sectionId] || {};
            patchFn(page.content[sectionId]);
        } else {
            page.custom = page.custom || {};
            page.custom[sectionId] = page.custom[sectionId] || {};
            patchFn(page.custom[sectionId]);
        }
        return next;
    }

    if (kind === "element") {
        const [, pageId, sectionId, elementId, nestedId] = parts;
        if (sectionId === "navbar") {
            next.navbar = next.navbar || {};
            next.navbar.children = ensureNavbarChildren(next.navbar);
            if (nestedId) {
                const linksGroup = next.navbar.children.find((c) => c.id === elementId);
                const linkNode = (linksGroup?.children || []).find((l) => l.id === nestedId);
                if (linkNode) patchFn(linkNode);
            } else {
                const targetChild = next.navbar.children.find((c) => c.id === elementId);
                if (targetChild) patchFn(targetChild);
            }
            next.navbar = syncNavbarChildrenToLegacyFields(next.navbar);
            return next;
        }
        const page = getPageById(next, pageId);
        const secCfg = page?.custom?.[sectionId];
        if (!secCfg) return next;

        if (secCfg.type === "container") {
            const targetEl = (secCfg.elements || []).find((e) => e.id === elementId);
            if (targetEl) patchFn(targetEl);
        } else if (secCfg.type === "element") {
            secCfg.element = secCfg.element || {
                id: elementId,
                kind: secCfg.kind,
                data: secCfg.data || {},
                styles: secCfg.styles || {},
                layout: secCfg.layout || {},
            };
            patchFn(secCfg.element);
            secCfg.data = secCfg.element.data;
            secCfg.styles = secCfg.element.styles;
            secCfg.layout = secCfg.element.layout;
            secCfg.responsive = secCfg.element.responsive;
            secCfg.dataSource = secCfg.element.dataSource;
            secCfg.action = secCfg.element.action;
            secCfg.customCss = secCfg.element.customCss;
            secCfg.visible = secCfg.element.visible;
        }
        return next;
    }

    return next;
}

export function deleteStudioNode(studioCfg, nodeId) {
    if (!nodeId || nodeId === "website") {
        return { nextConfig: studioCfg, fallbackNodeId: "website" };
    }
    const next = structuredClone(studioCfg);
    const parts = nodeId.split(":");
    const kind = parts[0];

    if (kind === "page") {
        const pageId = parts[1];
        const target = next.pages.find((p) => p.id === pageId);
        if (!target || target.isHomePage || target.locked || next.pages.length <= 1) {
            return { nextConfig: studioCfg, fallbackNodeId: nodeId };
        }
        next.pages = next.pages.filter((p) => p.id !== pageId);
        const home = next.pages[0];
        return { nextConfig: next, fallbackNodeId: `page:${home.id}` };
    }

    if (kind === "section") {
        const [, pageId, sectionId] = parts;
        const page = getPageById(next, pageId);
        if (!page || sectionId === "navbar") {
            return { nextConfig: studioCfg, fallbackNodeId: nodeId };
        }
        const currentSecData = getSectionData(next, pageId, sectionId);
        if (currentSecData?.locked) {
            return { nextConfig: studioCfg, fallbackNodeId: nodeId };
        }
        if (CORE_SECTION_IDS.has(sectionId)) {
            if (sectionId === "footer") {
                next.footer = { ...(next.footer || {}), visible: false };
            } else {
                page.content = page.content || {};
                page.content[sectionId] = { ...(page.content[sectionId] || {}), visible: false };
            }
            return { nextConfig: next, fallbackNodeId: `page:${page.id}` };
        }
        page.sections = (page.sections || []).filter((s) => s.id !== sectionId);
        if (page.custom) delete page.custom[sectionId];
        return { nextConfig: next, fallbackNodeId: `page:${page.id}` };
    }

    if (kind === "element") {
        const [, pageId, sectionId, elementId, nestedId] = parts;
        if (sectionId === "navbar") {
            next.navbar = next.navbar || {};
            next.navbar.children = ensureNavbarChildren(next.navbar);
            if (nestedId) {
                const linksGroup = next.navbar.children.find((c) => c.id === elementId);
                if (linksGroup && Array.isArray(linksGroup.children)) {
                    const targetLink = linksGroup.children.find((l) => l.id === nestedId);
                    if (targetLink?.locked) return { nextConfig: studioCfg, fallbackNodeId: nodeId };
                    linksGroup.children = linksGroup.children.filter((l) => l.id !== nestedId);
                    next.navbar = syncNavbarChildrenToLegacyFields(next.navbar);
                    return {
                        nextConfig: next,
                        fallbackNodeId: `element:${pageId}:navbar:${elementId}`,
                    };
                }
            } else {
                const targetChild = next.navbar.children.find((c) => c.id === elementId);
                if (targetChild?.locked) return { nextConfig: studioCfg, fallbackNodeId: nodeId };
                next.navbar.children = next.navbar.children.filter((c) => c.id !== elementId);
                next.navbar = syncNavbarChildrenToLegacyFields(next.navbar);
                return {
                    nextConfig: next,
                    fallbackNodeId: `section:${pageId}:navbar`,
                };
            }
            return { nextConfig: studioCfg, fallbackNodeId: nodeId };
        }
        const page = getPageById(next, pageId);
        const secCfg = page?.custom?.[sectionId];
        if (!secCfg || secCfg.locked) return { nextConfig: studioCfg, fallbackNodeId: nodeId };

        if (secCfg.type === "container") {
            const targetEl = (secCfg.elements || []).find((e) => e.id === elementId);
            if (targetEl?.locked) return { nextConfig: studioCfg, fallbackNodeId: nodeId };
            secCfg.elements = (secCfg.elements || []).filter((e) => e.id !== elementId);
            return { nextConfig: next, fallbackNodeId: `section:${page.id}:${sectionId}` };
        }
        if (secCfg.element?.locked) return { nextConfig: studioCfg, fallbackNodeId: nodeId };
        page.sections = (page.sections || []).filter((s) => s.id !== sectionId);
        delete page.custom[sectionId];
        return { nextConfig: next, fallbackNodeId: `page:${page.id}` };
    }

    return { nextConfig: studioCfg, fallbackNodeId: "website" };
}

export function moveStudioSection(studioCfg, pageId, sectionId, direction) {
    const next = structuredClone(studioCfg);
    const page = getPageById(next, pageId);
    if (!page || sectionId === "navbar" || sectionId === "footer") return studioCfg;

    const list = [...(page.sections || [])];
    const idx = list.findIndex((s) => s.id === sectionId);
    if (idx < 0) return studioCfg;

    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= list.length) return studioCfg;
    if (list[targetIdx].id === "navbar" || list[targetIdx].id === "footer") return studioCfg;

    const [item] = list.splice(idx, 1);
    list.splice(targetIdx, 0, item);
    page.sections = list;
    return next;
}

/**
 * Drag-and-drop section reordering between non-pinned positions (never moving navbar/footer).
 */
export function reorderStudioSectionDrop(
    studioCfg,
    pageId,
    fromSectionId,
    toSectionId,
    position = "after"
) {
    if (
        !studioCfg ||
        !pageId ||
        !fromSectionId ||
        !toSectionId ||
        fromSectionId === toSectionId ||
        fromSectionId === "navbar" ||
        fromSectionId === "footer" ||
        toSectionId === "navbar" ||
        toSectionId === "footer"
    ) {
        return studioCfg;
    }

    const next = structuredClone(studioCfg);
    const page = getPageById(next, pageId);
    if (!page) return studioCfg;

    const fromData = getSectionData(next, pageId, fromSectionId);
    if (fromData?.locked) return studioCfg;

    const list = [...(page.sections || [])];
    const fromIdx = list.findIndex((s) => s.id === fromSectionId);
    if (fromIdx < 0) return studioCfg;
    const [moved] = list.splice(fromIdx, 1);

    const toIdx = list.findIndex((s) => s.id === toSectionId);
    if (toIdx < 0) return studioCfg;

    const insertIdx = position === "before" ? toIdx : toIdx + 1;
    list.splice(insertIdx, 0, moved);
    page.sections = list;
    return next;
}

/**
 * Rename a Page, Section, Container, or Element node safely in the canonical document.
 */
export function renameStudioNode(studioCfg, nodeId, newLabel) {
    const trimmed = String(newLabel || "").trim().slice(0, 60);
    if (!studioCfg || !nodeId || !trimmed) return studioCfg;

    const next = structuredClone(studioCfg);
    const parts = nodeId.split(":");
    const kind = parts[0];

    if (kind === "page" && parts[1]) {
        const page = getPageById(next, parts[1]);
        if (page) page.name = trimmed;
        return next;
    }

    if (kind === "section" && parts[1] && parts[2]) {
        const [, pageId, sectionId] = parts;
        const page = getPageById(next, pageId);
        if (!page) return studioCfg;
        page.sections = (page.sections || []).map((s) =>
            s.id === sectionId ? { ...s, label: trimmed } : s
        );
        if (page.custom?.[sectionId]) {
            page.custom[sectionId].label = trimmed;
        }
        return next;
    }

    if (kind === "element" && parts[1] && parts[2]) {
        const [, pageId, sectionId, elementId, nestedId] = parts;
        if (sectionId === "navbar") {
            next.navbar = next.navbar || {};
            next.navbar.children = ensureNavbarChildren(next.navbar);
            if (nestedId) {
                const linksGroup = next.navbar.children.find((c) => c.id === elementId);
                const target = (linksGroup?.children || []).find((l) => l.id === nestedId);
                if (target) {
                    target.label = trimmed;
                    if (target.data) target.data.text = trimmed;
                }
            } else {
                const target = next.navbar.children.find((c) => c.id === elementId);
                if (target) {
                    target.label = trimmed;
                    if (target.role === "nav-brand" && target.data) target.data.text = trimmed;
                }
            }
            next.navbar = syncNavbarChildrenToLegacyFields(next.navbar);
            return next;
        }
        const page = getPageById(next, pageId);
        const secCfg = page?.custom?.[sectionId];
        if (!secCfg) return studioCfg;
        if (secCfg.type === "container") {
            const target = (secCfg.elements || []).find((e) => e.id === elementId);
            if (target) target.label = trimmed;
        } else if (secCfg.type === "element") {
            if (secCfg.element) secCfg.element.label = trimmed;
            page.sections = (page.sections || []).map((s) =>
                s.id === sectionId ? { ...s, label: trimmed } : s
            );
        }
        return next;
    }

    return next;
}

/**
 * Toggle lock state for a Page, Section, Container, or Element node.
 */
export function toggleLockStudioNode(studioCfg, nodeId) {
    if (!studioCfg || !nodeId || nodeId === "website") return studioCfg;
    return updateStudioNode(studioCfg, nodeId, (target) => {
        target.locked = !target.locked;
    });
}

/**
 * Apply active breakpoint (`desktop` | `tablet` | `mobile`) visibility and responsive
 * typography/layout overrides onto the rendered page projection.
 */
export function applyViewportProjection(projectedConfig, viewport = "desktop") {
    if (!projectedConfig) return projectedConfig;
    const hideKey =
        viewport === "mobile"
            ? "hideOnMobile"
            : viewport === "tablet"
            ? "hideOnTablet"
            : "hideOnDesktop";

    const projectElementNode = (el) => {
        if (!el || typeof el !== "object") return el;
        const bpPatch = el?.responsive?.[viewport] || {};
        const elHidden = Boolean(el?.responsive?.[hideKey]);
        const resolvedLayout = resolveNodeLayoutForViewport(el, viewport);
        return {
            ...el,
            visible: elHidden ? false : el.visible,
            styles: {
                ...(el.styles || {}),
                ...(bpPatch.fontSize ? { fontSize: bpPatch.fontSize } : {}),
            },
            layout: {
                ...resolvedLayout,
                ...(bpPatch.textAlign ? { textAlign: bpPatch.textAlign } : {}),
                ...(bpPatch.paddingTop ? { paddingTop: bpPatch.paddingTop } : {}),
                ...(bpPatch.paddingBottom ? { paddingBottom: bpPatch.paddingBottom } : {}),
            },
            ...(Array.isArray(el.children)
                ? { children: el.children.map(projectElementNode) }
                : {}),
        };
    };

    const nextNavbar = projectedConfig.navbar
        ? {
              ...projectedConfig.navbar,
              layout: resolveNodeLayoutForViewport(projectedConfig.navbar, viewport),
              ...(Array.isArray(projectedConfig.navbar.children)
                  ? { children: projectedConfig.navbar.children.map(projectElementNode) }
                  : {}),
          }
        : projectedConfig.navbar;

    if (!projectedConfig.custom) {
        return {
            ...projectedConfig,
            navbar: nextNavbar,
        };
    }

    const nextCustom = {};
    for (const [secId, secCfg] of Object.entries(projectedConfig.custom)) {
        if (!secCfg || typeof secCfg !== "object") {
            nextCustom[secId] = secCfg;
            continue;
        }
        const secHidden = Boolean(secCfg?.responsive?.[hideKey]);
        const resolvedSecLayout = resolveNodeLayoutForViewport(secCfg, viewport);
        const nextSec = {
            ...secCfg,
            layout: resolvedSecLayout,
            ...(secHidden ? { visible: false } : {}),
        };

        if (secCfg.type === "container" && Array.isArray(secCfg.elements)) {
            nextSec.elements = secCfg.elements.map(projectElementNode);
        } else if (secCfg.type === "element") {
            const bpPatch = secCfg?.responsive?.[viewport] || {};
            nextSec.styles = {
                ...(secCfg.styles || {}),
                ...(bpPatch.fontSize ? { fontSize: bpPatch.fontSize } : {}),
            };
            nextSec.layout = {
                ...resolvedSecLayout,
                ...(bpPatch.textAlign ? { textAlign: bpPatch.textAlign } : {}),
                ...(bpPatch.paddingTop ? { paddingTop: bpPatch.paddingTop } : {}),
                ...(bpPatch.paddingBottom ? { paddingBottom: bpPatch.paddingBottom } : {}),
            };
            if (secCfg.element && typeof secCfg.element === "object") {
                nextSec.element = projectElementNode(secCfg.element);
            }
        }

        nextCustom[secId] = nextSec;
    }

    return {
        ...projectedConfig,
        navbar: nextNavbar,
        custom: nextCustom,
    };
}

/**
 * Resolve any canonical Studio node's raw object (`navbar`, `page`, `section`, `container`, or `element`).
 */
export function getStudioNodeData(studioCfg, nodeId) {
    if (!studioCfg || !nodeId || nodeId === "website") return null;
    const parts = String(nodeId).split(":");
    const kind = parts[0];
    if (kind === "page") return getPageById(studioCfg, parts[1]);
    if (kind === "section") return getSectionData(studioCfg, parts[1], parts[2]);
    if (kind === "element") {
        const [, pageId, sectionId, elementId, nestedId] = parts;
        if (sectionId === "navbar") {
            const navChildren = ensureNavbarChildren(studioCfg?.navbar || {});
            if (nestedId) {
                const group = navChildren.find((c) => c.id === elementId);
                return (group?.children || []).find((l) => l.id === nestedId) || null;
            }
            return navChildren.find((c) => c.id === elementId) || null;
        }
        const pg = getPageById(studioCfg, pageId);
        const secCfg = pg?.custom?.[sectionId];
        if (!secCfg) return null;
        if (secCfg.type === "container") {
            return (secCfg.elements || []).find((e) => e.id === elementId) || null;
        }
        return secCfg.element || secCfg;
    }
    return null;
}
