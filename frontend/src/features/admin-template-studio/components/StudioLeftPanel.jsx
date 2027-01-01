// src/features/admin-template-studio/components/StudioLeftPanel.jsx
//
// Left sidebar matching the Merchant Template Editor (EditorSidebar.jsx):
// slim w-14 vertical icon rail + resizable expandable flyout panel + user avatar & collapse control.

import { useState } from "react";
import {
    Plus,
    FileText,
    Layers3,
    Bookmark,
    ChevronLeft,
    ChevronRight,
    X,
} from "lucide-react";
import NavigatorTree from "../navigator/NavigatorTree";
import AddPanel from "../add-panel/AddPanel";
import PagesPanel from "../page-manager/PagesPanel";
import SectionLibraryPanel from "../section-library/SectionLibraryPanel";
import { getStoredUser } from "../../../utils/api";

const ASIDE_NAV_ITEMS = [
    {
        id: "add",
        label: "Add Elements",
        icon: Plus,
    },
    {
        id: "pages",
        label: "Pages",
        icon: FileText,
    },
    {
        id: "navigator",
        label: "Navigator",
        icon: Layers3,
    },
    {
        id: "library",
        label: "Library",
        icon: Bookmark,
    },
];

export default function StudioLeftPanel({ studio, leftWidth = 360 }) {
    const [isCollapsed, setIsCollapsed] = useState(false);

    const user = getStoredUser();
    const userInitial = user?.name
        ? user.name.trim().charAt(0).toUpperCase()
        : "A";

    const {
        leftMode,
        setLeftMode,
        openAddPanel,
        activeAddTab,
        setActiveAddTab,
        studioConfig,
        selectedPageId,
        activePage,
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

    const activeItem =
        ASIDE_NAV_ITEMS.find((item) => item.id === leftMode) || ASIDE_NAV_ITEMS[2];
    const ActiveIcon = activeItem.icon;

    const handlePanelClick = (id) => {
        if (leftMode === id && !isCollapsed) {
            setIsCollapsed(true);
            return;
        }
        if (id === "add") {
            openAddPanel(activeAddTab || "elements");
        } else {
            setLeftMode(id);
        }
        setIsCollapsed(false);
    };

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

    const panelTitle =
        leftMode === "navigator" && activePage?.name
            ? `${activePage.name} Layers`
            : activeItem.label;

    return (
        <aside className="z-20 flex h-full shrink-0 border-r border-gray-200 bg-white shadow-sm">
            {/* 1. Icon Navigation Bar (matches Merchant EditorSidebar) */}
            <div className="flex w-14 shrink-0 flex-col items-center justify-between border-r border-gray-100 bg-gray-50/80 py-4">
                <div className="flex w-full flex-col items-center gap-2 px-2">
                    {ASIDE_NAV_ITEMS.map((item) => {
                        const Icon = item.icon;
                        const isActive = leftMode === item.id && !isCollapsed;

                        return (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => handlePanelClick(item.id)}
                                title={item.label}
                                aria-label={item.label}
                                aria-pressed={isActive}
                                className={`group relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl transition-all duration-200 ${
                                    isActive
                                        ? "bg-orange-600 text-white shadow-md shadow-orange-600/20"
                                        : "text-gray-500 hover:bg-orange-50 hover:text-orange-600"
                                }`}
                            >
                                <Icon size={19} strokeWidth={isActive ? 2.3 : 1.9} />

                                {isActive && (
                                    <span className="absolute -left-[8px] h-5 w-[3px] rounded-r-full bg-orange-600" />
                                )}
                            </button>
                        );
                    })}
                </div>

                {/* Bottom Profile Avatar + Collapse Toggle (matches Merchant EditorSidebar) */}
                <div className="flex flex-col items-center gap-3">
                    <button
                        type="button"
                        title={user?.name || "Admin Studio"}
                        aria-label="Admin profile"
                        className="flex h-9 w-9 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-orange-200 bg-orange-100 text-xs font-bold text-orange-700 shadow-sm transition-all hover:ring-2 hover:ring-orange-400 hover:ring-offset-2"
                    >
                        {user?.avatar ? (
                            <img
                                src={user.avatar}
                                alt={user?.name || "Profile"}
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            userInitial
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={() => setIsCollapsed((prev) => !prev)}
                        title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                        aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition-all hover:bg-gray-200 hover:text-gray-700"
                    >
                        {isCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
                    </button>
                </div>
            </div>

            {/* 2. Expandable Flyout Panel */}
            {!isCollapsed && (
                <div
                    style={{ width: `${Math.max(220, leftWidth - 56)}px` }}
                    className="animate-fadeIn flex h-full min-w-0 flex-col bg-white"
                >
                    {/* Panel Header */}
                    <div className="flex h-[57px] shrink-0 items-center justify-between border-b border-gray-100 px-4">
                        <div className="flex min-w-0 items-center gap-2.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                                {ActiveIcon && <ActiveIcon size={17} />}
                            </div>

                            <div className="min-w-0">
                                <h3 className="truncate text-[13px] font-semibold text-gray-900">
                                    {panelTitle}
                                </h3>
                                <p className="text-[10px] font-medium text-gray-400">
                                    Template Studio
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => setIsCollapsed(true)}
                            title="Close panel"
                            aria-label="Close panel"
                            className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                        >
                            <X size={16} />
                        </button>
                    </div>

                    {/* Panel Content */}
                    <div className="min-h-0 flex-1 bg-white">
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
                                onOpenMultiPageOverview={() =>
                                    setIsMultiPageOverviewOpen(true)
                                }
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
                </div>
            )}
        </aside>
    );
}
