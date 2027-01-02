// src/features/admin-template-studio/utils/treeUtils.js
//
// Canonical template document tree utilities:
// Website -> Pages -> Sections / Containers -> Child Elements.
// All Studio views (Navigator, Canvas, Properties, Undo/Redo, Save/Publish)
// operate directly on this single canonical structure.

import {
    createContainerNode,
    createElementNode,
    createNestedContainerNode,
    createSectionNode,
} from "./elementUtils";
import {
    collectSubtreeIds,
    ensureNavbarChildren,
    findNodeInTreeBySegments,
    getNodeChildrenList,
    hasCircularPathContainment,
    isContainerNode,
    resolveNodeLayoutForViewport,
    resolveNodeStylesForViewport,
    setNodeChildrenList,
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

                const mapNavChildren = (list = [], prefix = "") =>
                    list.map((el) => {
                        const nid = `${prefix}:${el.id}`;
                        const childIsContainer = isContainerNode(el);
                        return {
                            nodeId: nid,
                            nodeType: childIsContainer ? "container" : "element",
                            pageId: page.id,
                            sectionId: sec.id,
                            elementId: el.id,
                            kind: el.kind,
                            visible: el.visible !== false,
                            label: el.label || el.kind,
                            children: childIsContainer
                                ? mapNavChildren(getNodeChildrenList(el), nid)
                                : [],
                        };
                    });

                let children = [];
                if (isContainer) {
                    children = mapNavChildren(customCfg?.elements || [], `element:${page.id}:${sec.id}`);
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
        // Resolve whether target is Navbar or an existing Container (nested insertion) vs top-level page section
        const isSectionEdgeDrop = Boolean(
            anchorSectionId && (position === "before" || position === "after")
        );
        if (!isSectionEdgeDrop && typeof targetNodeId === "string") {
            const tParts = targetNodeId.split(":");
            if ((tParts[0] === "section" || tParts[0] === "element") && tParts[2] === "navbar") {
                next.navbar = next.navbar || {};
                next.navbar.children = ensureNavbarChildren(next.navbar);
                let hostContainer = next.navbar;
                let parentPrefix = `element:${page.id}:navbar`;

                if (tParts.length >= 4) {
                    const segs = tParts.slice(3);
                    const found = findNodeInTreeBySegments(next.navbar, segs);
                    if (found?.node && isContainerNode(found.node)) {
                        hostContainer = found.node;
                        parentPrefix = targetNodeId;
                    } else if (found?.parent && isContainerNode(found.parent)) {
                        hostContainer = found.parent;
                        parentPrefix = tParts.slice(0, -1).join(":");
                    }
                }

                const existingIds = collectSubtreeIds(next.navbar);
                const nestedCont = createNestedContainerNode(itemId, existingIds);
                const curList = [...getNodeChildrenList(hostContainer)];
                curList.push(nestedCont);
                if (hostContainer === next.navbar) {
                    next.navbar.children = curList;
                } else {
                    setNodeChildrenList(hostContainer, curList);
                }
                next.navbar = syncNavbarChildrenToLegacyFields(next.navbar);
                return {
                    nextConfig: next,
                    selectedNodeId: `${parentPrefix}:${nestedCont.id}`,
                };
            }

            if ((tParts[0] === "section" || tParts[0] === "element") && tParts[2] && page.custom?.[tParts[2]]?.type === "container") {
                const rootCont = page.custom[tParts[2]];
                let hostContainer = rootCont;
                let parentPrefix = `element:${page.id}:${tParts[2]}`;

                if (tParts[0] === "element" && tParts.length >= 4) {
                    const found = findNodeInTreeBySegments(rootCont, tParts.slice(3));
                    if (found?.node && isContainerNode(found.node)) {
                        hostContainer = found.node;
                        parentPrefix = targetNodeId;
                    } else if (found?.parent && isContainerNode(found.parent)) {
                        hostContainer = found.parent;
                        parentPrefix = tParts.slice(0, -1).join(":");
                    }
                }

                const existingIds = collectSubtreeIds(rootCont);
                const nestedCont = createNestedContainerNode(itemId, existingIds);
                const curList = [...getNodeChildrenList(hostContainer)];
                curList.push(nestedCont);
                setNodeChildrenList(hostContainer, curList);
                return {
                    nextConfig: next,
                    selectedNodeId: `${parentPrefix}:${nestedCont.id}`,
                };
            }
        }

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
        // Insert inside Navbar (top-level, sub-container, or nav-links) if selectedSecId === "navbar"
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

            let hostNavContainer = next.navbar;
            let navPrefix = `element:${page.id}:navbar`;
            if (typeof targetNodeId === "string" && targetNodeId.startsWith("element:")) {
                const tParts = targetNodeId.split(":");
                if (tParts[2] === "navbar" && tParts.length >= 4) {
                    const found = findNodeInTreeBySegments(next.navbar, tParts.slice(3));
                    if (found?.node && isContainerNode(found.node)) {
                        hostNavContainer = found.node;
                        navPrefix = targetNodeId;
                    } else if (found?.parent && found.parent !== next.navbar && isContainerNode(found.parent)) {
                        hostNavContainer = found.parent;
                        navPrefix = tParts.slice(0, -1).join(":");
                    }
                }
            }

            const existingNavIds = collectSubtreeIds(next.navbar);
            const newEl = createElementNode(itemId, existingNavIds);
            const curNavList = [...getNodeChildrenList(hostNavContainer)];
            curNavList.push(newEl);
            if (hostNavContainer === next.navbar) {
                next.navbar.children = curNavList;
            } else {
                setNodeChildrenList(hostNavContainer, curNavList);
            }
            next.navbar = syncNavbarChildrenToLegacyFields(next.navbar);
            return {
                nextConfig: next,
                selectedNodeId: `${navPrefix}:${newEl.id}`,
            };
        }

        // Insert into deepest targeted Container (top-level or nested container)
        const targetContainerId =
            selectedSecId && page.custom?.[selectedSecId]?.type === "container"
                ? selectedSecId
                : null;

        if (targetContainerId) {
            const rootCont = page.custom[targetContainerId];
            let hostContainer = rootCont;
            let prefix = `element:${page.id}:${targetContainerId}`;

            if (typeof targetNodeId === "string" && targetNodeId.startsWith("element:")) {
                const tParts = targetNodeId.split(":");
                if (tParts[2] === targetContainerId && tParts.length >= 4) {
                    const found = findNodeInTreeBySegments(rootCont, tParts.slice(3));
                    if (found?.node && isContainerNode(found.node)) {
                        hostContainer = found.node;
                        prefix = targetNodeId;
                    } else if (found?.parent && isContainerNode(found.parent)) {
                        hostContainer = found.parent;
                        prefix = tParts.slice(0, -1).join(":");
                    }
                }
            }

            const existingElIds = collectSubtreeIds(rootCont);
            const newEl = createElementNode(itemId, existingElIds);
            const curList = [...getNodeChildrenList(hostContainer)];
            curList.push(newEl);
            setNodeChildrenList(hostContainer, curList);
            return {
                nextConfig: next,
                selectedNodeId: `${prefix}:${newEl.id}`,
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

function resolveContainerPathNode(next, page, containerPathStr) {
    if (!containerPathStr) return null;
    const segs = String(containerPathStr).split(":").filter(Boolean);
    const rootId = segs[0];
    if (!rootId) return null;

    if (rootId === "navbar") {
        next.navbar = next.navbar || {};
        next.navbar.children = ensureNavbarChildren(next.navbar);
        if (segs.length === 1) {
            return { rootId: "navbar", containerNode: next.navbar, segs };
        }
        const found = findNodeInTreeBySegments(next.navbar, segs.slice(1));
        if (found?.node && isContainerNode(found.node)) {
            return { rootId: "navbar", containerNode: found.node, segs };
        }
        return null;
    }

    const secCfg = page.custom?.[rootId];
    if (!secCfg) return null;
    if (segs.length === 1) {
        return { rootId, containerNode: secCfg, segs };
    }
    const found = findNodeInTreeBySegments(secCfg, segs.slice(1));
    if (found?.node && isContainerNode(found.node)) {
        return { rootId, containerNode: found.node, segs };
    }
    return null;
}

/**
 * Move an element or nested container across or within containers (supports unlimited nesting depth)
 * while enforcing circular containment checks and preserving node identity.
 */
export function moveStudioElement(
    studioCfg,
    {
        pageId,
        fromSectionId,
        fromContainerPath = null,
        elementId = null,
        toSectionId,
        toContainerPath = null,
        beforeElementId = null,
    }
) {
    const next = structuredClone(studioCfg);
    const page = getPageById(next, pageId);
    const srcPathStr = fromContainerPath || fromSectionId;
    const dstPathStr = toContainerPath || toSectionId;
    if (!page || !srcPathStr || !dstPathStr) {
        return { nextConfig: studioCfg, selectedNodeId: null };
    }

    const fromRes = resolveContainerPathNode(next, page, srcPathStr);
    const toRes = resolveContainerPathNode(next, page, dstPathStr);
    if (!fromRes || !toRes) {
        return { nextConfig: studioCfg, selectedNodeId: null };
    }

    const toIsValidHost =
        toRes.rootId === "navbar" ||
        toRes.containerNode.type === "container" ||
        isContainerNode(toRes.containerNode);
    if (!toIsValidHost) {
        return { nextConfig: studioCfg, selectedNodeId: null };
    }

    // Circular hierarchy prevention (cannot drop a container inside itself or any descendant)
    if (elementId) {
        const movingFullSegs = [...fromRes.segs, elementId];
        if (hasCircularPathContainment(movingFullSegs, toRes.segs)) {
            return { nextConfig: studioCfg, selectedNodeId: null };
        }
    }

    let movedEl = null;
    if (
        (fromRes.rootId === "navbar" || fromRes.containerNode.type === "container" || isContainerNode(fromRes.containerNode)) &&
        elementId
    ) {
        const srcList = [...getNodeChildrenList(fromRes.containerNode)];
        const idx = srcList.findIndex((el) => el.id === elementId);
        if (idx < 0) return { nextConfig: studioCfg, selectedNodeId: null };
        [movedEl] = srcList.splice(idx, 1);
        if (fromRes.containerNode === next.navbar) {
            next.navbar.children = srcList;
        } else {
            setNodeChildrenList(fromRes.containerNode, srcList);
        }
    } else if (fromRes.containerNode.type === "element") {
        const fromSec = fromRes.containerNode;
        movedEl = structuredClone(
            fromSec.element || {
                id: elementId || fromRes.rootId,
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
        page.sections = (page.sections || []).filter((s) => s.id !== fromRes.rootId);
        delete page.custom[fromRes.rootId];
    }

    if (!movedEl) {
        return { nextConfig: studioCfg, selectedNodeId: null };
    }

    const destList = [...getNodeChildrenList(toRes.containerNode)];
    // Preserve node ID across moves unless an actual sibling conflict exists in another root
    if (srcPathStr !== dstPathStr && destList.some((e) => e.id === movedEl.id)) {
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
    if (toRes.containerNode === next.navbar) {
        next.navbar.children = destList;
    } else {
        setNodeChildrenList(toRes.containerNode, destList);
    }

    if (fromRes.rootId === "navbar" || toRes.rootId === "navbar") {
        next.navbar = syncNavbarChildrenToLegacyFields(next.navbar);
    }

    return {
        nextConfig: next,
        selectedNodeId: `element:${page.id}:${dstPathStr}:${movedEl.id}`,
    };
}

/**
 * Reorder, duplicate, or delete a child element inside a top-level or nested container.
 */
export function mutateContainerChild(
    studioCfg,
    { pageId, sectionId, containerPath = null, elementId, action }
) {
    const next = structuredClone(studioCfg);
    const page = getPageById(next, pageId);
    const pathStr = containerPath || sectionId;
    if (!page || !pathStr) return { nextConfig: studioCfg, selectedNodeId: null };

    const resolved = resolveContainerPathNode(next, page, pathStr);
    const container = resolved?.containerNode;
    if (!container || (!isContainerNode(container) && resolved.rootId !== "navbar")) {
        return { nextConfig: studioCfg, selectedNodeId: null };
    }

    const list = [...getNodeChildrenList(container)];
    const idx = list.findIndex((el) => el.id === elementId);
    if (idx < 0) return { nextConfig: studioCfg, selectedNodeId: null };

    const writeBack = (nextList) => {
        if (container === next.navbar) {
            next.navbar.children = nextList;
        } else {
            setNodeChildrenList(container, nextList);
        }
        if (resolved.rootId === "navbar") {
            next.navbar = syncNavbarChildrenToLegacyFields(next.navbar);
        }
    };

    if (action === "up" && idx > 0) {
        const [item] = list.splice(idx, 1);
        list.splice(idx - 1, 0, item);
        writeBack(list);
        return { nextConfig: next, selectedNodeId: `element:${page.id}:${pathStr}:${item.id}` };
    }
    if (action === "down" && idx < list.length - 1) {
        const [item] = list.splice(idx, 1);
        list.splice(idx + 1, 0, item);
        writeBack(list);
        return { nextConfig: next, selectedNodeId: `element:${page.id}:${pathStr}:${item.id}` };
    }
    if (action === "duplicate") {
        const orig = list[idx];
        const copy = structuredClone(orig);
        copy.id = `${orig.id}-copy-${Date.now().toString(36).slice(-3)}`.slice(0, 40);
        copy.label = `${orig.label || orig.kind} Copy`;
        list.splice(idx + 1, 0, copy);
        writeBack(list);
        return { nextConfig: next, selectedNodeId: `element:${page.id}:${pathStr}:${copy.id}` };
    }
    if (action === "delete") {
        list.splice(idx, 1);
        writeBack(list);
        const parentNodeId =
            resolved.segs.length > 1
                ? `element:${page.id}:${pathStr}`
                : `section:${page.id}:${pathStr}`;
        return { nextConfig: next, selectedNodeId: parentNodeId };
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
        const [, pageId, sectionId] = parts;
        const pathSegs = parts.slice(3);
        if (sectionId === "navbar") {
            next.navbar = next.navbar || {};
            next.navbar.children = ensureNavbarChildren(next.navbar);
            const found = findNodeInTreeBySegments(next.navbar, pathSegs);
            if (found?.node) {
                patchFn(found.node);
            }
            next.navbar = syncNavbarChildrenToLegacyFields(next.navbar);
            return next;
        }
        const page = getPageById(next, pageId);
        const secCfg = page?.custom?.[sectionId];
        if (!secCfg) return next;

        if (secCfg.type === "container") {
            const found = findNodeInTreeBySegments(secCfg, pathSegs);
            if (found?.node) patchFn(found.node);
        } else if (secCfg.type === "element") {
            const elementId = pathSegs[0];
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
        const [, pageId, sectionId] = parts;
        const pathSegs = parts.slice(3);
        const fallbackParent =
            pathSegs.length > 1
                ? parts.slice(0, -1).join(":")
                : `section:${pageId}:${sectionId}`;

        if (sectionId === "navbar") {
            next.navbar = next.navbar || {};
            next.navbar.children = ensureNavbarChildren(next.navbar);
            const found = findNodeInTreeBySegments(next.navbar, pathSegs);
            if (!found?.node || found.node.locked) {
                return { nextConfig: studioCfg, fallbackNodeId: nodeId };
            }
            const nextList = found.list.filter((c) => c.id !== found.node.id);
            if (found.parent === next.navbar) {
                next.navbar.children = nextList;
            } else {
                setNodeChildrenList(found.parent, nextList);
            }
            next.navbar = syncNavbarChildrenToLegacyFields(next.navbar);
            return { nextConfig: next, fallbackNodeId: fallbackParent };
        }
        const page = getPageById(next, pageId);
        const secCfg = page?.custom?.[sectionId];
        if (!secCfg || secCfg.locked) return { nextConfig: studioCfg, fallbackNodeId: nodeId };

        if (secCfg.type === "container") {
            const found = findNodeInTreeBySegments(secCfg, pathSegs);
            if (!found?.node || found.node.locked) {
                return { nextConfig: studioCfg, fallbackNodeId: nodeId };
            }
            setNodeChildrenList(
                found.parent,
                found.list.filter((e) => e.id !== found.node.id)
            );
            return { nextConfig: next, fallbackNodeId: fallbackParent };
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
        const [, pageId, sectionId] = parts;
        const pathSegs = parts.slice(3);
        if (sectionId === "navbar") {
            next.navbar = next.navbar || {};
            next.navbar.children = ensureNavbarChildren(next.navbar);
            const found = findNodeInTreeBySegments(next.navbar, pathSegs);
            if (found?.node) {
                found.node.label = trimmed;
                if ((found.node.role === "nav-link" || found.node.role === "nav-brand") && found.node.data) {
                    found.node.data.text = trimmed;
                }
            }
            next.navbar = syncNavbarChildrenToLegacyFields(next.navbar);
            return next;
        }
        const page = getPageById(next, pageId);
        const secCfg = page?.custom?.[sectionId];
        if (!secCfg) return studioCfg;
        if (secCfg.type === "container") {
            const found = findNodeInTreeBySegments(secCfg, pathSegs);
            if (found?.node) found.node.label = trimmed;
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
        const resolvedStyles = resolveNodeStylesForViewport(el, viewport);
        return {
            ...el,
            visible: elHidden ? false : el.visible,
            styles: resolvedStyles,
            layout: {
                ...resolvedLayout,
                ...(bpPatch.textAlign ? { textAlign: bpPatch.textAlign } : {}),
                ...(bpPatch.paddingTop ? { paddingTop: bpPatch.paddingTop } : {}),
                ...(bpPatch.paddingBottom ? { paddingBottom: bpPatch.paddingBottom } : {}),
            },
            ...(Array.isArray(el.children)
                ? { children: el.children.map(projectElementNode) }
                : {}),
            ...(Array.isArray(el.elements)
                ? { elements: el.elements.map(projectElementNode) }
                : {}),
            ...(resolvedLayout?.mode ? { layoutMode: resolvedLayout.mode } : {}),
        };
    };

    const nextNavbar = projectedConfig.navbar
        ? {
              ...projectedConfig.navbar,
              styles: resolveNodeStylesForViewport(projectedConfig.navbar, viewport),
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
        const resolvedSecStyles = resolveNodeStylesForViewport(secCfg, viewport);
        const nextSec = {
            ...secCfg,
            styles: resolvedSecStyles,
            layout: resolvedSecLayout,
            ...(resolvedSecLayout?.mode ? { layoutMode: resolvedSecLayout.mode } : {}),
            ...(secHidden ? { visible: false } : {}),
        };

        if (secCfg.type === "container" && Array.isArray(secCfg.elements)) {
            nextSec.elements = secCfg.elements.map(projectElementNode);
        } else if (secCfg.type === "element") {
            const bpPatch = secCfg?.responsive?.[viewport] || {};
            nextSec.styles = resolvedSecStyles;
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
        const [, pageId, sectionId] = parts;
        const pathSegs = parts.slice(3);
        if (sectionId === "navbar") {
            const navRoot = { ...(studioCfg?.navbar || {}), children: ensureNavbarChildren(studioCfg?.navbar || {}) };
            return findNodeInTreeBySegments(navRoot, pathSegs)?.node || null;
        }
        const pg = getPageById(studioCfg, pageId);
        const secCfg = pg?.custom?.[sectionId];
        if (!secCfg) return null;
        if (secCfg.type === "container") {
            return findNodeInTreeBySegments(secCfg, pathSegs)?.node || null;
        }
        return secCfg.element || secCfg;
    }
    return null;
}

export function getStudioParentNodeData(studioCfg, nodeId) {
    if (!studioCfg || !nodeId || nodeId === "website") return null;
    const parts = String(nodeId).split(":");
    if (parts[0] !== "element" || !parts[1] || !parts[2]) return null;
    const [, pageId, sectionId] = parts;
    const pathSegs = parts.slice(3);
    if (pathSegs.length <= 1) {
        return getSectionData(studioCfg, pageId, sectionId);
    }
    const parentSegs = pathSegs.slice(0, -1);
    if (sectionId === "navbar") {
        const navRoot = { ...(studioCfg?.navbar || {}), children: ensureNavbarChildren(studioCfg?.navbar || {}) };
        return findNodeInTreeBySegments(navRoot, parentSegs)?.node || studioCfg?.navbar || null;
    }
    const pg = getPageById(studioCfg, pageId);
    const secCfg = pg?.custom?.[sectionId];
    if (!secCfg) return null;
    return findNodeInTreeBySegments(secCfg, parentSegs)?.node || secCfg;
}
