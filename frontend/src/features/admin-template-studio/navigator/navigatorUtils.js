// src/features/admin-template-studio/navigator/navigatorUtils.js

import { ensureNavbarChildren } from "../utils/layoutEngine";

const CORE_IDS = new Set([
    "navbar",
    "hero",
    "products",
    "about",
    "testimonials",
    "footer",
]);

export function collectExpandableIds(node, out = new Set()) {
    if (!node) return out;
    if (Array.isArray(node.children) && node.children.length > 0) {
        out.add(node.nodeId);
        for (const child of node.children) {
            collectExpandableIds(child, out);
        }
    }
    return out;
}

export function getNodeBadge(node) {
    switch (node?.nodeType) {
        case "website":
            return "Site";
        case "folder":
            return `${node.children?.length || 0}`;
        case "page":
            return node.slug || "/";
        case "container":
            return "Container";
        case "section":
            return node.sectionType || "Section";
        case "element":
            return node.kind || "Element";
        case "global":
            return "Global";
        default:
            return "";
    }
}

/**
 * Build Android Studio-inspired hierarchical Project Explorer tree directly
 * from the canonical `studioConfig` document:
 *   Website -> Pages -> (Home -> Navbar/Sections/Containers/Elements, ...) + Global Components
 */
export function buildExplorerTree(studioCfg, templateName = "My Website", sortMode = "order") {
    const allPages = Array.isArray(studioCfg?.pages) ? studioCfg.pages : [];
    const homePage = allPages.find((p) => p.isHomePage || p.slug === "/") || allPages[0];
    const homeId = homePage?.id || "home";

    const buildPageNode = (page) => {
        let sections = Array.isArray(page.sections) ? [...page.sections] : [];
        if (sortMode === "alpha") {
            sections.sort((a, b) => String(a.label || a.id).localeCompare(String(b.label || b.id)));
        }

        const sectionNodes = sections.map((sec) => {
            const isCore = CORE_IDS.has(sec.id);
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
            if (sec.id === "navbar") {
                const navChildren = ensureNavbarChildren(studioCfg.navbar || {});
                children = navChildren.map((child) => ({
                    nodeId: `element:${page.id}:navbar:${child.id}`,
                    nodeType: child.role === "nav-links" ? "container" : "element",
                    pageId: page.id,
                    sectionId: "navbar",
                    elementId: child.id,
                    kind: child.kind,
                    role: child.role,
                    visible: child.visible !== false,
                    locked: Boolean(child.locked),
                    label: child.label || child.kind,
                    children: Array.isArray(child.children)
                        ? child.children.map((sub) => ({
                              nodeId: `element:${page.id}:navbar:${child.id}:${sub.id}`,
                              nodeType: "element",
                              pageId: page.id,
                              sectionId: "navbar",
                              elementId: sub.id,
                              kind: sub.kind || "text_link",
                              role: sub.role || "nav-link",
                              visible: sub.visible !== false,
                              locked: Boolean(sub.locked),
                              label: sub.data?.text || sub.label || "Link",
                              children: [],
                          }))
                        : [],
                }));
            } else if (isContainer) {
                const els = Array.isArray(customCfg?.elements) ? [...customCfg.elements] : [];
                if (sortMode === "alpha") {
                    els.sort((a, b) => String(a.label || a.kind).localeCompare(String(b.label || b.kind)));
                }
                children = els.map((el) => ({
                    nodeId: `element:${page.id}:${sec.id}:${el.id}`,
                    nodeType: "element",
                    pageId: page.id,
                    sectionId: sec.id,
                    elementId: el.id,
                    kind: el.kind,
                    visible: el.visible !== false,
                    locked: Boolean(el.locked),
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
                        locked: Boolean(el.locked),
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
                locked: Boolean(sectionData?.locked),
                label: sec.label || sec.id,
                children,
            };
        });

        return {
            nodeId: `page:${page.id}`,
            nodeType: "page",
            pageId: page.id,
            slug: page.slug,
            isHomePage: Boolean(page.isHomePage),
            showInNav: page.showInNav !== false,
            locked: Boolean(page.locked),
            label: page.name || "Page",
            children: sectionNodes,
        };
    };

    const pageNodes = allPages.map(buildPageNode);
    if (sortMode === "alpha") {
        pageNodes.sort((a, b) => a.label.localeCompare(b.label));
    }

    return {
        nodeId: "website",
        nodeType: "website",
        label: templateName || "My Website",
        children: [
            {
                nodeId: "folder:pages",
                nodeType: "folder",
                folderKind: "pages",
                label: "Pages",
                children: pageNodes,
            },
            {
                nodeId: "folder:globals",
                nodeType: "folder",
                folderKind: "globals",
                label: "Global Components",
                children: [
                    {
                        nodeId: `section:${homeId}:navbar`,
                        targetNodeId: `section:${homeId}:navbar`,
                        nodeType: "global",
                        globalKind: "navbar",
                        pageId: homeId,
                        sectionId: "navbar",
                        label: studioCfg?.navbar?.logoName
                            ? `Header (${studioCfg.navbar.logoName})`
                            : "Header Navbar",
                        children: [],
                    },
                    {
                        nodeId: `section:${homeId}:footer`,
                        targetNodeId: `section:${homeId}:footer`,
                        nodeType: "global",
                        globalKind: "footer",
                        pageId: homeId,
                        sectionId: "footer",
                        label: "Global Footer",
                        children: [],
                    },
                    {
                        nodeId: "website:theme",
                        targetNodeId: "website",
                        nodeType: "global",
                        globalKind: "theme",
                        label: "Theme & Brand",
                        children: [],
                    },
                ],
            },
        ],
    };
}

/**
 * Flatten expanded visible nodes for ArrowUp / ArrowDown keyboard navigation.
 */
export function flattenVisibleExplorerNodes(rootNode, expandedIds = new Set(), out = []) {
    if (!rootNode) return out;
    out.push(rootNode);
    if (Array.isArray(rootNode.children) && rootNode.children.length > 0 && expandedIds.has(rootNode.nodeId)) {
        for (const child of rootNode.children) {
            flattenVisibleExplorerNodes(child, expandedIds, out);
        }
    }
    return out;
}

/**
 * Validate whether dropping a dragged tree node onto targetNode is valid (no circular nesting or locked targets).
 */
export function isValidTreeDrop({ dragPayload, targetNode }) {
    if (!dragPayload || !targetNode) return false;
    if (targetNode.locked) return false;

    if (dragPayload.moveTreePage) {
        return targetNode.nodeType === "page" && dragPayload.pageId !== targetNode.pageId;
    }

    if (dragPayload.moveTreeSection) {
        if (targetNode.nodeType !== "section" && targetNode.nodeType !== "container") return false;
        if (targetNode.sectionId === "navbar" || targetNode.sectionId === "footer") return false;
        if (dragPayload.pageId !== targetNode.pageId) return false;
        if (dragPayload.sectionId === targetNode.sectionId) return false;
        return true;
    }

    if (dragPayload.moveExistingChild || dragPayload.moveExistingSectionElement) {
        if (targetNode.nodeType === "container" || targetNode.nodeType === "element") {
            // Prevent dropping an element onto itself
            if (
                dragPayload.moveExistingChild &&
                targetNode.nodeType === "element" &&
                dragPayload.fromSectionId === targetNode.sectionId &&
                dragPayload.elementId === targetNode.elementId
            ) {
                return false;
            }
            return true;
        }
        return false;
    }

    if (dragPayload.category && dragPayload.itemId) {
        if (dragPayload.category === "elements") {
            return (
                targetNode.nodeType === "container" ||
                targetNode.nodeType === "element" ||
                targetNode.nodeType === "section"
            );
        }
        return (
            targetNode.nodeType === "section" ||
            targetNode.nodeType === "container" ||
            targetNode.nodeType === "page"
        );
    }

    return false;
}
