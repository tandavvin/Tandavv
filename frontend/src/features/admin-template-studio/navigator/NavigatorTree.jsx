// src/features/admin-template-studio/navigator/NavigatorTree.jsx

import { useMemo, useRef } from "react";
import NavigatorNode from "./NavigatorNode";
import {
    collectExpandableIds,
    flattenVisibleExplorerNodes,
} from "./navigatorUtils";

function filterExplorerTree(node, query) {
    if (!node) return null;
    const q = query.trim().toLowerCase();
    if (!q) return node;

    const matchSelf =
        node.label?.toLowerCase().includes(q) ||
        node.kind?.toLowerCase().includes(q) ||
        node.sectionType?.toLowerCase().includes(q) ||
        node.slug?.toLowerCase().includes(q);

    const children = Array.isArray(node.children) ? node.children : [];
    const filteredChildren = children
        .map((ch) => filterExplorerTree(ch, q))
        .filter(Boolean);

    if (matchSelf || filteredChildren.length > 0) {
        return {
            ...node,
            children: matchSelf && filteredChildren.length === 0 ? children : filteredChildren,
        };
    }
    return null;
}

export default function NavigatorTree({
    tree,
    selectedNodeId,
    activePageId,
    searchQuery = "",
    collapsedIds: propCollapsedIds,
    onToggleExpand,
    renamingNodeId = null,
    sidebarTheme = "light",
    onSelectNode,
    onStartRename,
    onCommitRename,
    onCancelRename,
    onContextMenu,
    onToggleVisible,
    onRequestDelete,
    onDropOnNode,
}) {
    const treeContainerRef = useRef(null);
    const isDark = sidebarTheme === "dark";

    const filteredTree = useMemo(
        () => (searchQuery.trim() ? filterExplorerTree(tree, searchQuery) : tree),
        [searchQuery, tree]
    );

    const expandedIds = useMemo(() => {
        const all = collectExpandableIds(filteredTree);
        // When searching, auto-expand matching parents
        if (!searchQuery.trim() && propCollapsedIds) {
            for (const id of propCollapsedIds) {
                all.delete(id);
            }
        }
        if (activePageId) {
            all.add(`page:${activePageId}`);
        }
        if (selectedNodeId) {
            all.add("website");
            all.add("folder:pages");
            const parts = selectedNodeId.split(":");
            if (parts[1]) all.add(`page:${parts[1]}`);
            if (parts[0] === "element" && parts[1] && parts[2]) {
                all.add(`section:${parts[1]}:${parts[2]}`);
                for (let idx = 4; idx < parts.length; idx += 1) {
                    all.add(parts.slice(0, idx).join(":"));
                }
            }
        }
        return all;
    }, [activePageId, filteredTree, propCollapsedIds, searchQuery, selectedNodeId]);

    const toggleExpand = (nodeId) => onToggleExpand?.(nodeId);

    // Keyboard tree navigation (ArrowUp/Down/Left/Right, F2 Rename) when Explorer focused
    const handleTreeKeyDown = (e) => {
        if (!filteredTree || renamingNodeId) return;
        const flat = flattenVisibleExplorerNodes(filteredTree, expandedIds);
        const curIdx = flat.findIndex(
            (n) => n.nodeId === selectedNodeId || n.targetNodeId === selectedNodeId
        );
        const current = curIdx >= 0 ? flat[curIdx] : flat[0];

        if (e.key === "ArrowDown") {
            e.preventDefault();
            const next = flat[Math.min(flat.length - 1, curIdx + 1)];
            if (next && next.nodeType !== "folder") {
                onSelectNode?.(next.targetNodeId || next.nodeId, next);
            } else if (next) {
                toggleExpand(next.nodeId);
            }
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            const prev = flat[Math.max(0, curIdx - 1)];
            if (prev && prev.nodeType !== "folder") {
                onSelectNode?.(prev.targetNodeId || prev.nodeId, prev);
            }
        } else if (e.key === "ArrowRight" && current?.children?.length) {
            e.preventDefault();
            if (!expandedIds.has(current.nodeId)) toggleExpand(current.nodeId);
        } else if (e.key === "ArrowLeft" && current) {
            e.preventDefault();
            if (expandedIds.has(current.nodeId)) toggleExpand(current.nodeId);
        } else if (e.key === "F2" && current && current.nodeType !== "folder" && current.nodeType !== "website") {
            e.preventDefault();
            onStartRename?.(current.nodeId);
        }
    };

    return (
        <div
            ref={treeContainerRef}
            role="tree"
            tabIndex={0}
            onKeyDown={handleTreeKeyDown}
            className={`min-h-0 flex-1 overflow-y-auto px-2 py-2 outline-none [scrollbar-width:thin] ${
                isDark
                    ? "bg-[#171717] [scrollbar-color:#404040_transparent]"
                    : "bg-white [scrollbar-color:#d1d5db_transparent]"
            }`}
        >
            {filteredTree ? (
                <NavigatorNode
                    node={filteredTree}
                    depth={0}
                    expandedIds={expandedIds}
                    onToggleExpand={toggleExpand}
                    selectedNodeId={selectedNodeId}
                    renamingNodeId={renamingNodeId}
                    searchQuery={searchQuery}
                    sidebarTheme={sidebarTheme}
                    onSelectNode={onSelectNode}
                    onStartRename={onStartRename}
                    onCommitRename={onCommitRename}
                    onCancelRename={onCancelRename}
                    onContextMenu={onContextMenu}
                    onToggleVisible={onToggleVisible}
                    onRequestDelete={onRequestDelete}
                    onDropOnNode={onDropOnNode}
                />
            ) : (
                <div className="py-10 text-center text-xs">
                    <p className={isDark ? "text-neutral-400" : "text-gray-500"}>
                        No matching nodes for &ldquo;{searchQuery}&rdquo;
                    </p>
                </div>
            )}
        </div>
    );
}
