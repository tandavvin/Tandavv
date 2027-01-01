// src/features/admin-template-studio/navigator/NavigatorTree.jsx

import { useMemo, useState } from "react";
import NavigatorNode from "./NavigatorNode";
import { collectExpandableIds } from "./navigatorUtils";

export default function NavigatorTree({
    tree,
    selectedNodeId,
    onSelectNode,
    onToggleVisible,
    onDeleteNode,
    onDropOnNode,
}) {
    const [collapsedIds, setCollapsedIds] = useState(() => new Set());

    const expandedIds = useMemo(() => {
        const all = collectExpandableIds(tree);
        for (const id of collapsedIds) {
            all.delete(id);
        }
        if (selectedNodeId) {
            all.add("website");
            const parts = selectedNodeId.split(":");
            if (parts[1]) all.add(`page:${parts[1]}`);
            if (parts[0] === "element" && parts[1] && parts[2]) {
                all.add(`section:${parts[1]}:${parts[2]}`);
            }
        }
        return all;
    }, [tree, collapsedIds, selectedNodeId]);

    const toggleExpand = (nodeId) => {
        setCollapsedIds((prev) => {
            const next = new Set(prev);
            if (next.has(nodeId)) next.delete(nodeId);
            else next.add(nodeId);
            return next;
        });
    };

    const activePageNode = tree?.children?.[0] || null;
    const rootNode = activePageNode || tree;

    return (
        <div className="flex h-full min-h-0 flex-col">
            {activePageNode && (
                <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50/70 px-3 py-2 text-[11px]">
                    <span className="truncate font-semibold text-gray-700">
                        {activePageNode.label}
                    </span>
                    <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-gray-500 ring-1 ring-gray-200">
                        {activePageNode.slug || "/"}
                    </span>
                </div>
            )}

            <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3 [scrollbar-width:thin] [scrollbar-color:#d1d5db_transparent]">
                {rootNode && (
                    <NavigatorNode
                        node={rootNode}
                        depth={0}
                        expandedIds={expandedIds}
                        onToggleExpand={toggleExpand}
                        selectedNodeId={selectedNodeId}
                        onSelectNode={onSelectNode}
                        onToggleVisible={onToggleVisible}
                        onDeleteNode={onDeleteNode}
                        onDropOnNode={onDropOnNode}
                    />
                )}
            </div>
        </div>
    );
}
