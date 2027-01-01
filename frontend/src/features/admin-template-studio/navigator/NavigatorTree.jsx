// src/features/admin-template-studio/navigator/NavigatorTree.jsx

import { useState } from "react";
import { Plus } from "lucide-react";
import NavigatorNode from "./NavigatorNode";
import { collectExpandableIds } from "./navigatorUtils";

export default function NavigatorTree({
    tree,
    selectedNodeId,
    onSelectNode,
    onToggleVisible,
    onDeleteNode,
    onAddPage,
}) {
    const [expandedIds, setExpandedIds] = useState(() => collectExpandableIds(tree));
    const [addingPage, setAddingPage] = useState(false);
    const [pageName, setPageName] = useState("");
    const [pageSlug, setPageSlug] = useState("");

    const toggleExpand = (nodeId) => {
        setExpandedIds((prev) => {
            const next = new Set(prev);
            if (next.has(nodeId)) next.delete(nodeId);
            else next.add(nodeId);
            return next;
        });
    };

    const handleCreatePage = (e) => {
        e.preventDefault();
        if (!pageName.trim()) return;
        const ok = onAddPage?.({
            name: pageName.trim(),
            slug: pageSlug.trim() || pageName.trim().toLowerCase().replace(/\s+/g, "-"),
        });
        if (ok) {
            setPageName("");
            setPageSlug("");
            setAddingPage(false);
        }
    };

    return (
        <div className="flex h-full flex-col">
            <div className="flex-1 overflow-y-auto px-2 py-2.5">
                <NavigatorNode
                    node={tree}
                    depth={0}
                    expandedIds={expandedIds}
                    onToggleExpand={toggleExpand}
                    selectedNodeId={selectedNodeId}
                    onSelectNode={onSelectNode}
                    onToggleVisible={onToggleVisible}
                    onDeleteNode={onDeleteNode}
                />
            </div>

            {/* Compact New Page footer */}
            <div className="border-t border-slate-200 bg-slate-50/80 p-2.5">
                {addingPage ? (
                    <form onSubmit={handleCreatePage} className="space-y-2">
                        <input
                            type="text"
                            value={pageName}
                            onChange={(e) => setPageName(e.target.value)}
                            placeholder="Page name (e.g. Portfolio)"
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#EA580C]"
                            autoFocus
                        />
                        <input
                            type="text"
                            value={pageSlug}
                            onChange={(e) => setPageSlug(e.target.value)}
                            placeholder="Slug (e.g. /portfolio)"
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#EA580C]"
                        />
                        <div className="flex items-center justify-end gap-1.5">
                            <button
                                type="button"
                                onClick={() => setAddingPage(false)}
                                className="rounded-lg px-2.5 py-1 text-[11px] font-semibold text-slate-500 hover:bg-slate-200"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="rounded-lg bg-[#EA580C] px-3 py-1 text-[11px] font-semibold text-white hover:bg-orange-700"
                            >
                                Create Page
                            </button>
                        </div>
                    </form>
                ) : (
                    <button
                        type="button"
                        onClick={() => setAddingPage(true)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-white py-2 text-xs font-semibold text-slate-600 transition hover:border-[#EA580C] hover:text-[#EA580C]"
                    >
                        <Plus size={13} />
                        New Page
                    </button>
                )}
            </div>
        </div>
    );
}
