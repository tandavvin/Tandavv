// src/features/admin-template-studio/navigator/NavigatorTree.jsx

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import NavigatorNode from "./NavigatorNode";
import { collectExpandableIds } from "./navigatorUtils";

function filterNodeByQuery(node, q) {
    if (!node || !q) return node;
    const matchSelf =
        node.label?.toLowerCase().includes(q) ||
        node.kind?.toLowerCase().includes(q) ||
        node.sectionType?.toLowerCase().includes(q);

    const children = Array.isArray(node.children) ? node.children : [];
    const filteredChildren = children
        .map((ch) => filterNodeByQuery(ch, q))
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
    onSelectNode,
    onToggleVisible,
    onDeleteNode,
    onDropOnNode,
}) {
    const [collapsedIds, setCollapsedIds] = useState(() => new Set());
    const [searchTerm, setSearchTerm] = useState("");

    const activePageNode = tree?.children?.[0] || null;
    const rawRoot = activePageNode || tree;
    const q = searchTerm.trim().toLowerCase();
    const displayRoot = useMemo(() => {
        if (!rawRoot) return null;
        return q ? filterNodeByQuery(rawRoot, q) : rawRoot;
    }, [q, rawRoot]);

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

    return (
        <div className="animate-fadeIn flex h-full min-h-0 flex-col">
            <div className="space-y-3 p-4 pb-3">
                <div>
                    <h3 className="text-sm font-bold text-gray-900">
                        Page Navigator
                    </h3>
                    <p className="mt-0.5 text-[11px] text-gray-400">
                        Inspect sections and elements on the selected page.
                    </p>
                </div>

                {/* Search Input matching Merchant LayersTab */}
                <div className="relative">
                    <Search
                        size={13}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Search layers or sections..."
                        className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2 pl-8 pr-3 text-xs outline-none transition focus:border-orange-500 focus:bg-white"
                    />
                </div>

                {activePageNode && (
                    <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                            Active Page
                        </span>
                        <span className="rounded-md bg-orange-50 px-2 py-0.5 text-[10px] font-semibold text-orange-700 ring-1 ring-orange-200">
                            {activePageNode.label} ({activePageNode.slug || "/"})
                        </span>
                    </div>
                )}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 [scrollbar-width:thin] [scrollbar-color:#d1d5db_transparent]">
                {displayRoot ? (
                    <NavigatorNode
                        node={displayRoot}
                        depth={0}
                        expandedIds={expandedIds}
                        onToggleExpand={toggleExpand}
                        selectedNodeId={selectedNodeId}
                        onSelectNode={onSelectNode}
                        onToggleVisible={onToggleVisible}
                        onDeleteNode={onDeleteNode}
                        onDropOnNode={onDropOnNode}
                    />
                ) : (
                    <p className="py-8 text-center text-xs text-gray-400">
                        No layers match &ldquo;{searchTerm}&rdquo;.
                    </p>
                )}
            </div>
        </div>
    );
}
