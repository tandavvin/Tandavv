// src/features/admin-template-studio/components/StudioLeftPanel.jsx

import { Plus, X, FileStack, ListTree, Bookmark } from "lucide-react";
import NavigatorTree from "../navigator/NavigatorTree";
import AddPanel from "../add-panel/AddPanel";
import PagesPanel from "../page-manager/PagesPanel";
import SectionLibraryPanel from "../section-library/SectionLibraryPanel";

const SIDEBAR_VIEWS = [
    { id: "pages", label: "Pages", Icon: FileStack },
    { id: "navigator", label: "Navigator", Icon: ListTree },
    { id: "library", label: "Library", Icon: Bookmark },
];

export default function StudioLeftPanel({ studio }) {
    const {
        leftMode,
        setLeftMode,
        openAddPanel,
        closeAddPanel,
        activeAddTab,
        setActiveAddTab,
        studioConfig,
        selectedPageId,
        navigatorTree,
        selectedNodeId,
        selectNode,
        insertItem,
        moveElement,
        updateSelectedNode,
        deleteNode,
        addPage,
        renamePage,
        updatePageSlug,
        duplicatePage,
        deletePage,
        setHomepage,
        reorderPage,
        togglePageNav,
        updatePageSeo,
        setIsFullscreenPreview,
        setIsMultiPageOverviewOpen,
        savedSections,
        saveSelectedToLibrary,
        insertSavedSection,
        removeSavedSection,
    } = studio;

    const isAddMode = leftMode === "add";

    const activeSectionInfo = (() => {
        if (!selectedNodeId?.startsWith("section:")) return null;
        const [, pId, sId] = selectedNodeId.split(":");
        if (!sId || sId === "navbar" || sId === "footer") return null;
        const page = (studioConfig?.pages || []).find((p) => p.id === pId);
        const sec = (page?.sections || []).find((s) => s.id === sId);
        return { sectionId: sId, label: sec?.label || sId };
    })();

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

    const headerTitle =
        leftMode === "add"
            ? "Add to Website"
            : leftMode === "pages"
            ? "Page Manager"
            : leftMode === "library"
            ? "Section Library"
            : "Navigator";

    return (
        <aside className="flex h-full w-72 shrink-0 flex-col border-r border-slate-200 bg-white">
            {/* Header with top-right + / X toggle */}
            <div className="flex items-center justify-between border-b border-slate-200 px-3.5 py-2.5">
                <span className="text-xs font-bold tracking-tight text-slate-900">
                    {headerTitle}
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

            {/* Sidebar Mode Switcher: Pages | Navigator | Library */}
            {!isAddMode && (
                <div className="grid grid-cols-3 gap-1 border-b border-slate-200 bg-slate-50 p-1.5">
                    {SIDEBAR_VIEWS.map(({ id, label, Icon }) => {
                        const active = leftMode === id;
                        return (
                            <button
                                key={id}
                                type="button"
                                onClick={() => setLeftMode(id)}
                                className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
                                    active
                                        ? "bg-white text-[#EA580C] shadow-2xs"
                                        : "text-slate-500 hover:text-slate-900"
                                }`}
                            >
                                <Icon size={12} />
                                {label}
                            </button>
                        );
                    })}
                </div>
            )}

            <div className="min-h-0 flex-1">
                {leftMode === "add" ? (
                    <AddPanel
                        activeTab={activeAddTab}
                        onChangeTab={setActiveAddTab}
                        onInsert={(category, itemId) =>
                            insertItem({ category, itemId })
                        }
                    />
                ) : leftMode === "pages" ? (
                    <PagesPanel
                        pages={studioConfig.pages}
                        selectedPageId={selectedPageId}
                        onSelectPage={(pid) => {
                            selectNode(`page:${pid}`);
                        }}
                        onAddPage={addPage}
                        onRenamePage={renamePage}
                        onUpdatePageSlug={updatePageSlug}
                        onDuplicatePage={duplicatePage}
                        onDeletePage={deletePage}
                        onSetHomepage={setHomepage}
                        onReorderPage={reorderPage}
                        onTogglePageNav={togglePageNav}
                        onUpdatePageSeo={updatePageSeo}
                        onOpenNavigator={(pid) => {
                            selectNode(`page:${pid}`);
                            setLeftMode("navigator");
                        }}
                        onPreviewPage={(pid) => {
                            selectNode(`page:${pid}`);
                            setIsFullscreenPreview(true);
                        }}
                        onOpenMultiPageOverview={() => setIsMultiPageOverviewOpen(true)}
                    />
                ) : leftMode === "library" ? (
                    <SectionLibraryPanel
                        sections={savedSections}
                        canSaveCurrentSection={Boolean(activeSectionInfo)}
                        currentSectionLabel={activeSectionInfo?.label || ""}
                        onSaveCurrentSection={(name) =>
                            activeSectionInfo &&
                            saveSelectedToLibrary(activeSectionInfo.sectionId, name)
                        }
                        onInsertSection={insertSavedSection}
                        onDeleteSection={removeSavedSection}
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
                        onDropOnNode={handleDropOnNavigatorNode}
                    />
                )}
            </div>
        </aside>
    );
}
