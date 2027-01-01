// src/features/admin-template-studio/navigator/NavigatorPanel.jsx

import { useState } from "react";
import NavigatorSearch from "./NavigatorSearch";
import NavigatorTree from "./NavigatorTree";
import NodeContextMenu from "./NodeContextMenu";
import NavigatorActions from "./NavigatorActions";

export default function NavigatorPanel({
    tree,
    selectedNodeId,
    activePageId,
    showSearch = false,
    searchQuery = "",
    onChangeSearch,
    collapsedIds,
    onToggleExpand,
    hasClipboard = false,
    sidebarTheme = "light",
    onSelectNode,
    onRenameNode,
    onToggleVisible,
    onToggleLock,
    onCopyNode,
    onCutNode,
    onPasteNode,
    onDuplicateNode,
    onDeleteNode,
    onSaveToLibrary,
    onOpenAddForNode,
    onSetHomepage,
    onTogglePageNav,
    onOpenPageSeo,
    onDropOnNode,
}) {
    const [renamingNodeId, setRenamingNodeId] = useState(null);
    const [contextMenu, setContextMenu] = useState(null);
    const [confirmDeleteNode, setConfirmDeleteNode] = useState(null);

    const handleRequestDelete = (node) => {
        if (!node || node.locked) return;
        const needsConfirm =
            node.nodeType === "page" ||
            node.nodeType === "container" ||
            (Array.isArray(node.children) && node.children.length > 0);
        if (needsConfirm) {
            setConfirmDeleteNode(node);
        } else {
            onDeleteNode?.(node.nodeId);
        }
    };

    const handleContextAction = (actionId, node) => {
        const targetId = node.targetNodeId || node.nodeId;
        switch (actionId) {
            case "select":
                onSelectNode?.(targetId, node);
                break;
            case "add_element":
                onOpenAddForNode?.("elements", targetId);
                break;
            case "add_container":
                onOpenAddForNode?.("containers", targetId);
                break;
            case "duplicate":
                onDuplicateNode?.(targetId);
                break;
            case "copy":
                onCopyNode?.(targetId);
                break;
            case "cut":
                onCutNode?.(targetId);
                break;
            case "paste":
                onPasteNode?.();
                break;
            case "save_library":
                if (node.sectionId) onSaveToLibrary?.(node.sectionId, node.label);
                break;
            case "rename":
                setRenamingNodeId(node.nodeId);
                break;
            case "toggle_visible":
                onToggleVisible?.(node);
                break;
            case "toggle_lock":
                onToggleLock?.(targetId);
                break;
            case "set_home":
                if (node.pageId) onSetHomepage?.(node.pageId);
                break;
            case "toggle_nav":
                if (node.pageId) onTogglePageNav?.(node.pageId);
                break;
            case "page_seo":
                if (node.pageId) onOpenPageSeo?.(node.pageId);
                break;
            case "delete":
                handleRequestDelete(node);
                break;
            default:
                break;
        }
    };

    return (
        <div className="flex h-full min-h-0 flex-col">
            {showSearch && (
                <NavigatorSearch
                    value={searchQuery}
                    onChange={onChangeSearch}
                    sidebarTheme={sidebarTheme}
                />
            )}

            <NavigatorTree
                tree={tree}
                selectedNodeId={selectedNodeId}
                activePageId={activePageId}
                searchQuery={searchQuery}
                collapsedIds={collapsedIds}
                onToggleExpand={onToggleExpand}
                renamingNodeId={renamingNodeId}
                sidebarTheme={sidebarTheme}
                onSelectNode={onSelectNode}
                onStartRename={(nid) => setRenamingNodeId(nid)}
                onCommitRename={(nid, label) => {
                    onRenameNode?.(nid, label);
                    setRenamingNodeId(null);
                }}
                onCancelRename={() => setRenamingNodeId(null)}
                onContextMenu={setContextMenu}
                onToggleVisible={onToggleVisible}
                onRequestDelete={handleRequestDelete}
                onDropOnNode={onDropOnNode}
            />

            <NodeContextMenu
                menuState={contextMenu}
                hasClipboard={hasClipboard}
                sidebarTheme={sidebarTheme}
                onClose={() => setContextMenu(null)}
                onAction={handleContextAction}
            />

            <NavigatorActions
                confirmDeleteNode={confirmDeleteNode}
                sidebarTheme={sidebarTheme}
                onCancelDelete={() => setConfirmDeleteNode(null)}
                onConfirmDelete={(nid) => {
                    onDeleteNode?.(nid);
                    setConfirmDeleteNode(null);
                }}
            />
        </div>
    );
}
