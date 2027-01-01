// src/features/admin-template-studio/components/StudioLeftPanel.jsx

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

const PANEL_ITEMS = [
    {
        id: "navigator",
        label: "Navigator",
        icon: Layers3,
    },
    {
        id: "pages",
        label: "Pages",
        icon: FileText,
    },
    {
        id: "library",
        label: "Section Library",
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

    const isAddOpen = leftMode === "add";

    const currentPanel =
        PANEL_ITEMS.find((item) => item.id === leftMode) ||
        PANEL_ITEMS[0];

    const CurrentIcon = currentPanel.icon;

    // Open the Add panel or return to Navigator.
    const handleAddClick = () => {
        if (isAddOpen) {
            setLeftMode("navigator");
            return;
        }

        openAddPanel(activeAddTab || "elements");
        setIsCollapsed(false);
    };

    // Switch between Pages, Navigator and Section Library.
    const handlePanelChange = (mode) => {
        setLeftMode(mode);
        setIsCollapsed(false);
    };

    // Return from Add panel to the hierarchy.
    const handleCloseAddPanel = () => {
        setLeftMode("navigator");
    };

    // Find currently selected section for Section Library.
    const activeSectionInfo = (() => {
        if (!selectedNodeId?.startsWith("section:")) return null;

        const [, pageId, sectionId] = selectedNodeId.split(":");

        if (
            !sectionId ||
            sectionId === "navbar" ||
            sectionId === "footer"
        ) {
            return null;
        }

        const page = (studioConfig?.pages || []).find(
            (item) => item.id === pageId
        );

        const section = (page?.sections || []).find(
            (item) => item.id === sectionId
        );

        return {
            sectionId,
            label: section?.label || sectionId,
        };
    })();

    // Handle drops on Navigator nodes.
    const handleDropOnNavigatorNode = (targetNode, payload) => {
        if (!targetNode || !payload) return;

        const targetSectionId =
            targetNode.nodeType === "container"
                ? targetNode.sectionId
                : targetNode.nodeType === "element"
                  ? targetNode.sectionId
                  : targetNode.nodeType === "section"
                    ? targetNode.sectionId
                    : null;

        if (!targetSectionId) return;

        if (
            payload.moveExistingChild ||
            payload.moveExistingSectionElement
        ) {
            moveElement?.({
                fromSectionId: payload.fromSectionId,
                elementId: payload.elementId || null,
                toSectionId: targetSectionId,
                beforeElementId:
                    targetNode.nodeType === "element"
                        ? targetNode.elementId
                        : null,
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

    const panelTitle = isAddOpen
        ? "Add to Website"
        : leftMode === "pages"
          ? "Website Pages"
          : leftMode === "library"
            ? "Section Library"
            : "Template Studio";

    return (
        <aside className="z-20 flex h-full shrink-0 border-r border-gray-200 bg-white shadow-sm">

            {/* Left Sidebar */}
            <div
                style={{
                    width: isCollapsed ? "56px" : `${leftWidth}px`,
                }}
                className="flex h-full min-w-0 flex-col transition-[width] duration-200"
            >

                {/* Top Header */}
                <div className="flex h-[57px] shrink-0 items-center justify-between border-b border-gray-100 px-3">

                    <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                            {isAddOpen ? (
                                <Plus size={18} />
                            ) : (
                                <CurrentIcon size={17} />
                            )}
                        </div>

                        {!isCollapsed && (
                            <div className="min-w-0">
                                <h3 className="truncate text-[13px] font-semibold text-gray-900">
                                    {panelTitle}
                                </h3>

                                <p className="text-[10px] font-medium text-gray-400">
                                    {isAddOpen
                                        ? "Add components to your page"
                                        : activePage?.name || "Website Builder"}
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">

                        {/* Main + button: top-right of sidebar */}
                        {!isCollapsed && (
                            <button
                                type="button"
                                onClick={handleAddClick}
                                title={
                                    isAddOpen
                                        ? "Back to Navigator"
                                        : "Add elements, containers or sections"
                                }
                                aria-label={
                                    isAddOpen
                                        ? "Back to Navigator"
                                        : "Add to website"
                                }
                                className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition ${
                                    isAddOpen
                                        ? "bg-orange-100 text-orange-700"
                                        : "bg-orange-600 text-white shadow-sm hover:bg-orange-700"
                                }`}
                            >
                                {isAddOpen ? (
                                    <X size={17} />
                                ) : (
                                    <Plus size={19} />
                                )}
                            </button>
                        )}

                        {/* Collapse / Expand */}
                        <button
                            type="button"
                            onClick={() =>
                                setIsCollapsed((previous) => !previous)
                            }
                            title={
                                isCollapsed
                                    ? "Expand sidebar"
                                    : "Collapse sidebar"
                            }
                            aria-label={
                                isCollapsed
                                    ? "Expand sidebar"
                                    : "Collapse sidebar"
                            }
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                        >
                            {isCollapsed ? (
                                <ChevronRight size={17} />
                            ) : (
                                <ChevronLeft size={17} />
                            )}
                        </button>
                    </div>
                </div>

                {/* Collapsed Sidebar Navigation */}
                {isCollapsed ? (
                    <div className="flex flex-1 flex-col items-center justify-between py-3">

                        <div className="flex flex-col items-center gap-2">
                            {PANEL_ITEMS.map((item) => {
                                const Icon = item.icon;
                                const active = leftMode === item.id;

                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() =>
                                            handlePanelChange(item.id)
                                        }
                                        title={item.label}
                                        aria-label={item.label}
                                        className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl transition ${
                                            active
                                                ? "bg-orange-600 text-white"
                                                : "text-gray-500 hover:bg-orange-50 hover:text-orange-600"
                                        }`}
                                    >
                                        <Icon size={18} />
                                    </button>
                                );
                            })}

                            <button
                                type="button"
                                onClick={handleAddClick}
                                title="Add to Website"
                                aria-label="Add to Website"
                                className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl transition ${
                                    isAddOpen
                                        ? "bg-orange-600 text-white"
                                        : "text-gray-500 hover:bg-orange-50 hover:text-orange-600"
                                }`}
                            >
                                <Plus size={19} />
                            </button>
                        </div>

                        <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-orange-200 bg-orange-100 text-xs font-bold text-orange-700">
                            {user?.avatar ? (
                                <img
                                    src={user.avatar}
                                    alt={user?.name || "Profile"}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                userInitial
                            )}
                        </div>
                    </div>
                ) : (
                    <>
                        {/* Secondary Navigation */}
                        {!isAddOpen && (
                            <div className="flex shrink-0 items-center gap-1 border-b border-gray-100 px-3 py-2">
                                {PANEL_ITEMS.map((item) => {
                                    const Icon = item.icon;
                                    const active = leftMode === item.id;

                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() =>
                                                handlePanelChange(item.id)
                                            }
                                            title={item.label}
                                            className={`flex min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-[10px] font-medium transition ${
                                                active
                                                    ? "bg-orange-50 text-orange-700"
                                                    : "text-gray-500 hover:bg-gray-50 hover:text-gray-800"
                                            }`}
                                        >
                                            <Icon size={16} />
                                            <span className="truncate">
                                                {item.label === "Section Library"
                                                    ? "Library"
                                                    : item.label}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        {/* Main Panel Content */}
                        <div className="min-h-0 flex-1 overflow-hidden bg-white">

                            {isAddOpen ? (
                                <AddPanel
                                    activeTab={activeAddTab}
                                    onChangeTab={setActiveAddTab}
                                    onInsert={(category, itemId) => {
                                        insertItem?.({
                                            category,
                                            itemId,
                                        });
                                    }}
                                />
                            ) : leftMode === "pages" ? (
                                <PagesPanel
                                    pages={studioConfig.pages}
                                    selectedPageId={selectedPageId}
                                    onSelectPage={(pageId) => {
                                        selectNode(`page:${pageId}`);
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
                                    onOpenNavigator={(pageId) => {
                                        selectNode(`page:${pageId}`);
                                        setLeftMode("navigator");
                                    }}
                                    onPreviewPage={(pageId) => {
                                        selectNode(`page:${pageId}`);
                                        setIsFullscreenPreview(true);
                                    }}
                                    onOpenMultiPageOverview={() => {
                                        setIsMultiPageOverviewOpen(true);
                                    }}
                                />
                            ) : leftMode === "library" ? (
                                <SectionLibraryPanel
                                    sections={savedSections}
                                    canSaveCurrentSection={Boolean(
                                        activeSectionInfo
                                    )}
                                    currentSectionLabel={
                                        activeSectionInfo?.label || ""
                                    }
                                    onSaveCurrentSection={(name) => {
                                        if (activeSectionInfo) {
                                            saveSelectedToLibrary(
                                                activeSectionInfo.sectionId,
                                                name
                                            );
                                        }
                                    }}
                                    onInsertSection={insertSavedSection}
                                    onDeleteSection={removeSavedSection}
                                />
                            ) : (
                                <NavigatorTree
                                    tree={navigatorTree}
                                    selectedNodeId={selectedNodeId}
                                    onSelectNode={selectNode}
                                    onToggleVisible={(node) => {
                                        updateSelectedNode(
                                            node.nodeId,
                                            (target) => {
                                                target.visible =
                                                    target.visible === false;
                                            }
                                        );
                                    }}
                                    onDeleteNode={deleteNode}
                                    onDropOnNode={
                                        handleDropOnNavigatorNode
                                    }
                                />
                            )}
                        </div>
                    </>
                )}
            </div>
        </aside>
    );
}