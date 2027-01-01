// src/features/admin-template-studio/components/StudioLeftPanel.jsx

import { Plus, X } from "lucide-react";
import NavigatorTree from "../navigator/NavigatorTree";
import AddPanel from "../add-panel/AddPanel";

export default function StudioLeftPanel({ studio }) {
    const {
        leftMode,
        openAddPanel,
        closeAddPanel,
        activeAddTab,
        setActiveAddTab,
        navigatorTree,
        selectedNodeId,
        selectNode,
        insertItem,
        moveElement,
        updateSelectedNode,
        deleteNode,
        addPage,
    } = studio;

    const isAddMode = leftMode === "add";

    const handleDropOnNavigatorNode = (targetNode, payload) => {
        if (!targetNode || !payload) return;

        // Resolve target container section
        const targetSectionId =
            targetNode.nodeType === "container"
                ? targetNode.sectionId
                : targetNode.nodeType === "element"
                ? targetNode.sectionId
                : null;
        if (!targetSectionId) return;

        if (payload.moveExistingChild || payload.moveExistingSectionElement) {
            moveElement?.({
                fromSectionId: payload.fromSectionId,
                elementId: payload.elementId || null,
                toSectionId: targetSectionId,
                beforeElementId:
                    targetNode.nodeType === "element" ? targetNode.elementId : null,
            });
            return;
        }

        if (payload.category && payload.itemId) {
            insertItem?.({
                category: payload.category,
                itemId: payload.itemId,
                targetNodeId: `section:${targetNode.pageId}:${targetSectionId}`,
            });
        }
    };

    return (
        <aside className="flex h-full w-72 shrink-0 flex-col border-r border-slate-200 bg-white">
            {/* Header with top-right + / X toggle */}
            <div className="flex items-center justify-between border-b border-slate-200 px-3.5 py-2.5">
                <span className="text-xs font-bold tracking-tight text-slate-900">
                    {isAddMode ? "Add to Website" : "Navigator"}
                </span>

                {isAddMode ? (
                    <button
                        type="button"
                        aria-label="Close Add Panel"
                        title="Back to Navigator"
                        onClick={closeAddPanel}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                    >
                        <X size={15} />
                    </button>
                ) : (
                    <button
                        type="button"
                        aria-label="Add to Website"
                        title="Add Elements, Containers, or Sections"
                        onClick={() => openAddPanel("elements")}
                        className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-50 text-[#EA580C] transition hover:bg-[#EA580C] hover:text-white"
                    >
                        <Plus size={15} />
                    </button>
                )}
            </div>

            <div className="min-h-0 flex-1">
                {isAddMode ? (
                    <AddPanel
                        activeTab={activeAddTab}
                        onChangeTab={setActiveAddTab}
                        onInsert={(category, itemId) =>
                            insertItem({ category, itemId })
                        }
                    />
                ) : (
                    <NavigatorTree
                        tree={navigatorTree}
                        selectedNodeId={selectedNodeId}
                        onSelectNode={selectNode}
                        onToggleVisible={(node) => {
                            updateSelectedNode(node.nodeId, (target) => {
                                target.visible = target.visible === false;
                            });
                        }}
                        onDeleteNode={deleteNode}
                        onAddPage={addPage}
                        onDropOnNode={handleDropOnNavigatorNode}
                    />
                )}
            </div>
        </aside>
    );
}
