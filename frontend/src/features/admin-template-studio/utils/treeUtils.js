// src/features/admin-template-studio/utils/treeUtils.js
//
// Builds and mutates the Website -> Pages -> Sections -> Containers -> Elements
// hierarchy directly over a StoreConfig-compatible templateConfig object.

import {
    createContainerNode,
    createElementNode,
    createSectionNode,
} from "./elementUtils";

const CORE_SECTION_IDS = new Set([
    "navbar",
    "hero",
    "products",
    "about",
    "testimonials",
    "footer",
]);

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
                  sections: Array.isArray(cfg.sectionsOrder) && cfg.sectionsOrder.length > 0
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
                  custom: cfg.customSections && typeof cfg.customSections === "object" ? cfg.customSections : {},
                  seo: cfg.seo && typeof cfg.seo === "object" ? cfg.seo : {},
              },
          ];

    // Ensure every page has navbar/footer entries when missing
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
        theme: cfg.theme && typeof cfg.theme === "object"
            ? cfg.theme
            : { brand: "blue", font: "inter", pageBackground: "white" },
        navbar: cfg.navbar && typeof cfg.navbar === "object"
            ? cfg.navbar
            : { logoName: fallbackName, backgroundColor: "white" },
        footer: cfg.footer && typeof cfg.footer === "object"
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

/**
 * Build Navigator UI hierarchy tree from studioConfig.
 */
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

                // Show editable children inside hero or containers for intuitive hierarchy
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

export function getPageById(studioCfg, pageId) {
    const pages = studioCfg?.pages || [];
    return pages.find((p) => p.id === pageId) || pages[0] || null;
}

/**
 * Resolve section config object for any node on a page.
 */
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

/**
 * Insert a new Element, Container, or Section under the appropriate parent.
 * Returns { nextConfig, selectedNodeId }.
 */
export function insertStudioItem(studioCfg, { category, itemId, pageId, targetNodeId = null }) {
    const next = structuredClone(studioCfg);
    const page = getPageById(next, pageId);
    if (!page) return { nextConfig: studioCfg, selectedNodeId: null };

    const existingSectionIds = new Set((page.sections || []).map((s) => s.id));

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
                    const footerIdx = page.sections.findIndex((s) => s.id === "footer");
                    const idx = footerIdx >= 0 ? footerIdx : page.sections.length;
                    page.sections.splice(idx, 0, { id: created.id, label: created.label });
                }
            }
            return {
                nextConfig: next,
                selectedNodeId: `section:${page.id}:${created.id}`,
            };
        }

        const footerIdx = page.sections.findIndex((s) => s.id === "footer");
        const insertIdx = footerIdx >= 0 ? footerIdx : page.sections.length;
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
        const footerIdx = page.sections.findIndex((s) => s.id === "footer");
        const insertIdx = footerIdx >= 0 ? footerIdx : page.sections.length;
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
        // Resolve if targetNodeId points to an existing container (section or child element inside one)
        let targetContainerId = null;
        if (typeof targetNodeId === "string" && targetNodeId.startsWith("section:")) {
            const [, , secId] = targetNodeId.split(":");
            if (page.custom?.[secId]?.type === "container") {
                targetContainerId = secId;
            }
        } else if (typeof targetNodeId === "string" && targetNodeId.startsWith("element:")) {
            const [, , secId] = targetNodeId.split(":");
            if (page.custom?.[secId]?.type === "container") {
                targetContainerId = secId;
            }
        }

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

        // Otherwise create a dedicated Container wrapper or standalone element section so it fits cleanly on the canvas
        const newSecId = makeElementSectionId(itemId, existingSectionIds);
        const elNode = createElementNode(itemId, new Set());
        const footerIdx = page.sections.findIndex((s) => s.id === "footer");
        const insertIdx = footerIdx >= 0 ? footerIdx : page.sections.length;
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

/**
 * Update properties on a Website, Page, Section/Container, or Element node.
 */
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
        const [, pageId, sectionId, elementId] = parts;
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
    if (!nodeId || nodeId === "website") return { nextConfig: studioCfg, fallbackNodeId: "website" };
    const next = structuredClone(studioCfg);
    const parts = nodeId.split(":");
    const kind = parts[0];

    if (kind === "page") {
        const pageId = parts[1];
        const target = next.pages.find((p) => p.id === pageId);
        if (!target || target.isHomePage || next.pages.length <= 1) {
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
        const [, pageId, sectionId, elementId] = parts;
        const page = getPageById(next, pageId);
        const secCfg = page?.custom?.[sectionId];
        if (!secCfg) return { nextConfig: studioCfg, fallbackNodeId: nodeId };

        if (secCfg.type === "container") {
            secCfg.elements = (secCfg.elements || []).filter((e) => e.id !== elementId);
            return { nextConfig: next, fallbackNodeId: `section:${page.id}:${sectionId}` };
        }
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
