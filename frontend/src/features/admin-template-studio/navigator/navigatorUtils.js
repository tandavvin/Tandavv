// src/features/admin-template-studio/navigator/navigatorUtils.js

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
        case "page":
            return node.slug || "/";
        case "container":
            return "Container";
        case "section":
            return "Section";
        case "element":
            return node.kind || "Element";
        default:
            return "";
    }
}
