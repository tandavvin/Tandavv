// src/features/admin-template-studio/navigator/navigatorUtils.js

import {
    ensureNavbarChildren,
    getNodeChildrenList,
    hasCircularPathContainment,
    isContainerNode,
} from "../utils/layoutEngine";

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
            const buildChildNodeTree = (child, prefixId, isNavRoot = false) => {
                const fullNodeId = `${prefixId}:${child.id}`;
                const childIsContainer = isContainerNode(child);
                let nestedList = [...getNodeChildrenList(child)];
                if (sortMode === "alpha") {
                    nestedList.sort((a, b) =>
                        String(a.label || a.data?.text || a.kind).localeCompare(
                            String(b.label || b.data?.text || b.kind)
                        )
                    );
                }
                return {
                    nodeId: fullNodeId,
                    nodeType: childIsContainer ? "container" : "element",
                    pageId: page.id,
                    sectionId: sec.id,
                    elementId: child.id,
                    containerPath: prefixId.split(":").slice(2).concat(child.id).join(":"),
                    kind: child.kind || (childIsContainer ? "container" : "heading"),
                    role: child.role,
                    sectionType: childIsContainer ? child.layoutMode || child.layout?.mode || "container" : undefined,
                    visible: child.visible !== false,
                    locked: Boolean(child.locked),
                    label:
                        (isNavRoot && child.role === "nav-link" ? child.data?.text : null) ||
                        child.label ||
                        child.data?.text ||
                        child.kind,
                    children: nestedList.map((sub) =>
                        buildChildNodeTree(sub, fullNodeId, isNavRoot)
                    ),
                };
            };

            if (sec.id === "navbar") {
                const navChildren = ensureNavbarChildren(studioCfg.navbar || {});
                children = navChildren.map((child) =>
                    buildChildNodeTree(child, `element:${page.id}:navbar`, true)
                );
            } else if (isContainer) {
                const els = [...getNodeChildrenList(customCfg)];
                if (sortMode === "alpha") {
                    els.sort((a, b) =>
                        String(a.label || a.kind).localeCompare(String(b.label || b.kind))
                    );
                }
                children = els.map((el) =>
                    buildChildNodeTree(el, `element:${page.id}:${sec.id}`, false)
                );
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
        const validTarget =
            targetNode.nodeType === "container" ||
            targetNode.nodeType === "element" ||
            (targetNode.nodeType === "section" && targetNode.sectionId === "navbar");
        if (!validTarget) return false;

        // Prevent dropping a node or nested container onto itself or its descendants
        const srcPathStr = dragPayload.fromContainerPath
            ? `${dragPayload.fromContainerPath}:${dragPayload.elementId}`
            : dragPayload.elementId
            ? `${dragPayload.fromSectionId}:${dragPayload.elementId}`
            : dragPayload.fromSectionId;
        const targetPathStr =
            targetNode.nodeId?.startsWith("element:") || targetNode.nodeId?.startsWith("section:")
                ? targetNode.nodeId.split(":").slice(2).join(":")
                : "";

        if (
            srcPathStr &&
            targetPathStr &&
            hasCircularPathContainment(srcPathStr.split(":"), targetPathStr.split(":"))
        ) {
            return false;
        }
        return true;
    }

    if (dragPayload.category && dragPayload.itemId) {
        if (dragPayload.category === "elements" || dragPayload.category === "containers") {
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
        return (
            targetNode.nodeType === "section" ||
            targetNode.nodeType === "container" ||
            targetNode.nodeType === "page"
        );
    }

    return false;
}
