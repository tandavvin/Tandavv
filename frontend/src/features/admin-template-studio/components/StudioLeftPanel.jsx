// src/features/admin-template-studio/components/StudioLeftPanel.jsx
//
// Android Studio-inspired IDE Left Sidebar:
// - Compact left tool-window rail (Navigator / Pages / Library / Add)
// - SidebarHeader (Project icon, template name, page jump menu, Dark/Light IDE toggle, Collapse)
// - SidebarToolbar (Mode title, Search, Expand All, Collapse All, Sort, right-aligned +/X Add)
// - Main Mode Views: NavigatorPanel (Explorer), PagesPanel, SectionLibraryPanel, AddPanel

import { useState } from "react";
import {
    Plus,
    FileText,
    FolderTree,
    Bookmark,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";
import SidebarHeader from "./SidebarHeader";
import SidebarToolbar from "./SidebarToolbar";
import NavigatorPanel from "../navigator/NavigatorPanel";
import AddPanel from "../add-panel/AddPanel";
import PagesPanel from "../page-manager/PagesPanel";
import SectionLibraryPanel from "../section-library/SectionLibraryPanel";
import { collectExpandableIds } from "../navigator/navigatorUtils";
import { getStoredUser } from "../../../utils/api";

const TOOL_WINDOW_ITEMS = [
    {
        id: "navigator",
        label: "Project Explorer",
        icon: FolderTree,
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
    {
        id: "add",
        label: "Add Component",
        icon: Plus,
    },
];

export default function StudioLeftPanel({ studio, leftWidth = 360 }) {
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [showSearch, setShowSearch] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [collapsedIds, setCollapsedIds] = useState(() => new Set());
    const [previousNonAddMode, setPreviousNonAddMode] = useState("navigator");

    const user = getStoredUser();
    const userInitial = user?.name
        ? user.name.trim().charAt(0).toUpperCase()
        : "A";

    const {
        templateMeta,
        leftMode,
        setLeftMode,
        openAddPanel,
        activeAddTab,
        setActiveAddTab,
        studioConfig,
        selectedPageId,
        activePage,
        explorerTree,
        explorerSortMode,
        setExplorerSortMode,
        sidebarTheme,
        setSidebarTheme,
        clipboard,
        selectedNodeId,
        selectNode,
        insertItem,
        moveElement,
        moveSectionByDrop,
        renameNode,
        toggleNodeLock,
        copySelected,
        cutSelected,
        pasteClipboard,
        duplicateSelected,
        updateSelectedNode,
        deleteNode,
        addPage,
        renamePage,
        updatePageSlug,
        duplicatePage,
        deletePage,
        setHomepage,
        reorderPage,
        reorderPageDrop,
        togglePageNav,
        updatePageSeo,
        setIsFullscreenPreview,
        setIsMultiPageOverviewOpen,
        savedSections,
        saveSelectedToLibrary,
        insertSavedSection,
        renameSavedSection,
        duplicateSavedSection,
        removeSavedSection,
    } = studio;

    const isDark = sidebarTheme === "dark";
    const isAddMode = leftMode === "add";

    const handleExpandAll = () => setCollapsedIds(new Set());
    const handleCollapseAll = () => {
        const all = collectExpandableIds(explorerTree);
        all.delete("website");
        all.delete("folder:pages");
        setCollapsedIds(all);
    };
    const handleToggleExpand = (nodeId) => {
        setCollapsedIds((prev) => {
            const next = new Set(prev);
            if (next.has(nodeId)) next.delete(nodeId);
            else next.add(nodeId);
            return next;
        });
    };

    const handleToolButtonClick = (id) => {
        if (leftMode === id && !isCollapsed) {
            setIsCollapsed(true);
            return;
        }
        if (id === "add") {
            if (leftMode !== "add") setPreviousNonAddMode(leftMode);
            openAddPanel(activeAddTab || "elements");
        } else {
            setPreviousNonAddMode(id);
            setLeftMode(id);
        }
        setIsCollapsed(false);
    };

    const handleToggleAdd = () => {
        if (isAddMode) {
            setLeftMode(previousNonAddMode || "navigator");
        } else {
            setPreviousNonAddMode(leftMode);
            openAddPanel(activeAddTab || "elements");
        }
    };

    const targetMeta = (() => {
        if (!selectedNodeId || selectedNodeId === "website") {
            return { label: activePage?.name || "Active Page", locked: Boolean(activePage?.locked) };
        }
        const parts = selectedNodeId.split(":");
        if (parts[0] === "page") {
            const p = (studioConfig?.pages || []).find((pg) => pg.id === parts[1]);
            return { label: p?.name || "Page", locked: Boolean(p?.locked) };
        }
        if (parts[0] === "section") {
            const p = (studioConfig?.pages || []).find((pg) => pg.id === parts[1]);
            const sec = (p?.sections || []).find((s) => s.id === parts[2]);
            const secCfg = p?.custom?.[parts[2]] || p?.content?.[parts[2]];
            return { label: sec?.label || parts[2], locked: Boolean(secCfg?.locked) };
        }
        if (parts[0] === "element") {
            const p = (studioConfig?.pages || []).find((pg) => pg.id === parts[1]);
            const secCfg = p?.custom?.[parts[2]];
            const el =
                secCfg?.type === "container"
                    ? (secCfg.elements || []).find((e) => e.id === parts[3])
                    : secCfg?.element;
            return {
                label: el?.label || el?.kind || parts[3],
                locked: Boolean(secCfg?.locked || el?.locked),
            };
        }
        return { label: "Active Page", locked: false };
    })();

    const activeSectionInfo = (() => {
        if (!selectedNodeId?.startsWith("section:")) return null;
        const [, pId, sId] = selectedNodeId.split(":");
        if (!sId || sId === "navbar" || sId === "footer") return null;
        const page = (studioConfig?.pages || []).find((p) => p.id === pId);
        const sec = (page?.sections || []).find((s) => s.id === sId);
        return { sectionId: sId, label: sec?.label || sId };
    })();

    const handleDropOnNavigatorNode = (targetNode, payload, position = "after") => {
        if (!targetNode || !payload) return;

        // 1. Page drag reorder
        if (payload.moveTreePage && targetNode.nodeType === "page") {
            reorderPageDrop?.(payload.pageId, targetNode.pageId, position);
            return;
        }

        // 2. Section drag reorder inside page (only top-level sections, not nested container elements)
        if (
            payload.moveTreeSection &&
            targetNode.nodeId?.startsWith("section:") &&
            (targetNode.nodeType === "section" || targetNode.nodeType === "container")
        ) {
            moveSectionByDrop?.(
                payload.pageId,
                payload.sectionId,
                targetNode.sectionId,
                position
            );
            return;
        }

        // 3. Element or Nested Container transfer across/within containers
        const isDestContainer =
            targetNode.nodeType === "container" ||
            targetNode.nodeType === "element" ||
            (targetNode.nodeType === "section" && targetNode.sectionId === "navbar");

        if (payload.moveExistingChild || payload.moveExistingSectionElement) {
            if (!isDestContainer || !targetNode.sectionId) return;
            const targetParts = targetNode.nodeId?.split(":") || [];
            const toContainerPath =
                targetNode.nodeType === "element"
                    ? targetParts.length >= 4
                        ? targetParts.slice(2, -1).join(":")
                        : targetNode.sectionId
                    : targetParts.slice(2).join(":") || targetNode.sectionId;

            moveElement?.({
                fromSectionId: payload.fromSectionId,
                fromContainerPath: payload.fromContainerPath || payload.fromSectionId,
                elementId: payload.elementId || null,
                toSectionId: targetNode.sectionId,
                toContainerPath,
                beforeElementId:
                    targetNode.nodeType === "element" && position === "before"
                        ? targetNode.elementId
                        : null,
            });
            return;
        }

        // 4. AddPanel item drag-drop into tree node
        if (payload.category && payload.itemId) {
            const targetId = targetNode.targetNodeId || targetNode.nodeId;
            const isNestDrop =
                (payload.category === "containers" || payload.category === "elements") &&
                (position === "inside" ||
                    targetNode.nodeType === "container" ||
                    targetNode.sectionId === "navbar");
            insertItem?.({
                category: payload.category,
                itemId: payload.itemId,
                targetNodeId: targetId,
                anchorSectionId: isNestDrop ? null : targetNode.sectionId || null,
                position: position === "inside" ? "after" : position,
            });
        }
    };

    const modeLabel =
        leftMode === "add"
            ? "Add Component"
            : leftMode === "pages"
            ? "Pages"
            : leftMode === "library"
            ? "Section Library"
            : "Project Explorer";

    return (
        <aside
            className={`z-20 flex h-full shrink-0 border-r shadow-sm ${
                isDark
                    ? "border-neutral-800 bg-[#171717] text-neutral-100"
                    : "border-gray-200 bg-white text-gray-900"
            }`}
        >
            {/* 1. Compact Vertical IDE Tool Window Strip (48px) */}
            <div
                className={`flex w-12 shrink-0 flex-col items-center justify-between border-r py-3 ${
                    isDark
                        ? "border-neutral-800 bg-[#121212]"
                        : "border-gray-200 bg-gray-50/90"
                }`}
            >
                <div className="flex w-full flex-col items-center gap-1.5 px-1.5">
                    {TOOL_WINDOW_ITEMS.map((item) => {
                        const Icon = item.icon;
                        const isActive = leftMode === item.id && !isCollapsed;

                        return (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => handleToolButtonClick(item.id)}
                                title={item.label}
                                aria-label={item.label}
                                aria-pressed={isActive}
                                className={`group relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg transition ${
                                    isActive
                                        ? "bg-[#EA580C] text-white shadow-sm"
                                        : isDark
                                        ? "text-neutral-400 hover:bg-neutral-800 hover:text-white"
                                        : "text-gray-500 hover:bg-orange-50 hover:text-[#EA580C]"
                                }`}
                            >
                                <Icon size={17} strokeWidth={isActive ? 2.2 : 1.8} />
                                {isActive && (
                                    <span className="absolute -left-[6px] h-5 w-[3px] rounded-r bg-[#EA580C]" />
                                )}
                            </button>
                        );
                    })}
                </div>

                <div className="flex flex-col items-center gap-2.5">
                    <span
                        title={user?.name || "Admin Studio"}
                        className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full border border-[#EA580C]/40 bg-[#EA580C]/15 text-[11px] font-bold text-[#EA580C]"
                    >
                        {userInitial}
                    </span>

                    <button
                        type="button"
                        onClick={() => setIsCollapsed((prev) => !prev)}
                        title={isCollapsed ? "Expand Explorer" : "Collapse Explorer"}
                        aria-label={isCollapsed ? "Expand Explorer" : "Collapse Explorer"}
                        className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-md transition ${
                            isDark
                                ? "text-neutral-400 hover:bg-neutral-800 hover:text-white"
                                : "text-gray-400 hover:bg-gray-200 hover:text-gray-700"
                        }`}
                    >
                        {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
                    </button>
                </div>
            </div>

            {/* 2. Resizable Explorer / IDE Panel */}
            {!isCollapsed && (
                <div
                    style={{ width: `${Math.max(212, leftWidth - 48)}px` }}
                    className="flex h-full min-w-0 flex-col"
                >
                    <SidebarHeader
                        projectName={templateMeta?.name || "My Website"}
                        pageCount={(studioConfig?.pages || []).length}
                        pages={studioConfig?.pages || []}
                        activePageId={selectedPageId}
                        sidebarTheme={sidebarTheme}
                        onToggleTheme={() =>
                            setSidebarTheme((prev) => (prev === "dark" ? "light" : "dark"))
                        }
                        onSelectPage={(pid) => selectNode(`page:${pid}`)}
                        onExpandAll={handleExpandAll}
                        onCollapseAll={handleCollapseAll}
                        onOpenMultiPageOverview={() => setIsMultiPageOverviewOpen(true)}
                        onCollapseSidebar={() => setIsCollapsed(true)}
                    />

                    <SidebarToolbar
                        modeLabel={modeLabel}
                        isAddMode={isAddMode}
                        showSearch={showSearch}
                        sortMode={explorerSortMode}
                        sidebarTheme={sidebarTheme}
                        onToggleSearch={() => setShowSearch((s) => !s)}
                        onExpandAll={handleExpandAll}
                        onCollapseAll={handleCollapseAll}
                        onToggleSortMode={() =>
                            setExplorerSortMode((m) => (m === "order" ? "alpha" : "order"))
                        }
                        onToggleAddMode={handleToggleAdd}
                    />

                    <div className="min-h-0 flex-1">
                        {leftMode === "add" ? (
                            <AddPanel
                                activeTab={activeAddTab}
                                targetLabel={targetMeta.label}
                                targetLocked={targetMeta.locked}
                                sidebarTheme={sidebarTheme}
                                onChangeTab={setActiveAddTab}
                                onInsert={(category, itemId) =>
                                    insertItem({ category, itemId })
                                }
                            />
                        ) : leftMode === "pages" ? (
                            <PagesPanel
                                pages={studioConfig.pages}
                                selectedPageId={selectedPageId}
                                sidebarTheme={sidebarTheme}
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
                                sidebarTheme={sidebarTheme}
                                onSaveCurrentSection={(name) =>
                                    activeSectionInfo &&
                                    saveSelectedToLibrary(activeSectionInfo.sectionId, name)
                                }
                                onInsertSection={insertSavedSection}
                                onRenameSection={renameSavedSection}
                                onDuplicateSection={duplicateSavedSection}
                                onDeleteSection={removeSavedSection}
                            />
                        ) : (
                            <NavigatorPanel
                                tree={explorerTree}
                                selectedNodeId={selectedNodeId}
                                activePageId={selectedPageId}
                                showSearch={showSearch}
                                searchQuery={searchQuery}
                                onChangeSearch={setSearchQuery}
                                collapsedIds={collapsedIds}
                                onToggleExpand={handleToggleExpand}
                                hasClipboard={Boolean(clipboard)}
                                sidebarTheme={sidebarTheme}
                                onSelectNode={(targetId) => selectNode(targetId)}
                                onRenameNode={renameNode}
                                onToggleVisible={(node) => {
                                    updateSelectedNode(
                                        node.targetNodeId || node.nodeId,
                                        (target) => {
                                            target.visible = target.visible === false;
                                        }
                                    );
                                }}
                                onToggleLock={toggleNodeLock}
                                onCopyNode={copySelected}
                                onCutNode={cutSelected}
                                onPasteNode={() => pasteClipboard()}
                                onDuplicateNode={duplicateSelected}
                                onDeleteNode={deleteNode}
                                onSaveToLibrary={(secId, label) =>
                                    saveSelectedToLibrary(secId, label)
                                }
                                onOpenAddForNode={(tab, nodeId) => {
                                    selectNode(nodeId);
                                    setPreviousNonAddMode("navigator");
                                    openAddPanel(tab);
                                }}
                                onSetHomepage={setHomepage}
                                onTogglePageNav={togglePageNav}
                                onOpenPageSeo={(pid) => {
                                    selectNode(`page:${pid}`);
                                    setLeftMode("pages");
                                }}
                                onDropOnNode={handleDropOnNavigatorNode}
                            />
                        )}
                    </div>
                </div>
            )}
        </aside>
    );
}
