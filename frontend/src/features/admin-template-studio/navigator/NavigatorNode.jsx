// src/features/admin-template-studio/navigator/NavigatorNode.jsx

import { useEffect, useRef, useState } from "react";
import {
    ChevronDown,
    ChevronRight,
    Folder,
    FolderOpen,
    FileText,
    Home,
    Globe,
    Layers,
    Box,
    Square,
    Heading1,
    AlignLeft,
    Image,
    Video,
    MousePointer2,
    PanelTop,
    PanelBottom,
    ShoppingBag,
    ShoppingCart,
    ListChecks,
    Mail,
    Tag,
    Minus,
    MoveVertical,
    Columns3,
    Palette,
    Eye,
    EyeOff,
    Lock,
    Trash2,
} from "lucide-react";
import { getNodeBadge, isValidTreeDrop } from "./navigatorUtils";
import { HighlightMatchText } from "./NavigatorSearch";
import { hasStudioDrag, readStudioDrag, startStudioDrag } from "../canvas/DragDropManager";

function getDistinctNodeIcon(node, isExpanded, isSelected, isDark) {
    const cls = isSelected
        ? "text-[#EA580C]"
        : isDark
        ? "text-neutral-400"
        : "text-gray-400";

    if (node.nodeType === "website") return <Globe size={14} className="text-[#EA580C]" />;
    if (node.nodeType === "folder") {
        const folderCls = isDark ? "text-[#ECB150]" : "text-amber-600";
        return isExpanded ? (
            <FolderOpen size={14} className={folderCls} />
        ) : (
            <Folder size={14} className={folderCls} />
        );
    }
    if (node.nodeType === "page") {
        return node.isHomePage ? (
            <Home size={13} className={isSelected ? "text-[#EA580C]" : "text-emerald-500"} />
        ) : (
            <FileText size={13} className={cls} />
        );
    }
    if (node.nodeType === "global") {
        if (node.globalKind === "navbar") return <PanelTop size={13} className={cls} />;
        if (node.globalKind === "footer") return <PanelBottom size={13} className={cls} />;
        return <Palette size={13} className={cls} />;
    }
    if (node.nodeType === "container") {
        return node.sectionType === "grid" || node.label?.toLowerCase().includes("grid") ? (
            <Columns3 size={13} className={cls} />
        ) : (
            <Box size={13} className={cls} />
        );
    }
    if (node.nodeType === "section") {
        if (node.sectionId === "navbar") return <PanelTop size={13} className={cls} />;
        if (node.sectionId === "footer") return <PanelBottom size={13} className={cls} />;
        if (node.sectionId === "products") return <ShoppingBag size={13} className={cls} />;
        if (node.sectionType === "form") return <Mail size={13} className={cls} />;
        return <Layers size={13} className={cls} />;
    }

    switch (node.kind) {
        case "heading":
            return <Heading1 size={13} className={cls} />;
        case "paragraph":
        case "text":
            return <AlignLeft size={13} className={cls} />;
        case "image":
            return <Image size={13} className={cls} />;
        case "video":
            return <Video size={13} className={cls} />;
        case "button":
        case "text_link":
            return <MousePointer2 size={13} className={cls} />;
        case "badge":
            return <Tag size={13} className={cls} />;
        case "list":
            return <ListChecks size={13} className={cls} />;
        case "divider":
            return <Minus size={13} className={cls} />;
        case "spacer":
            return <MoveVertical size={13} className={cls} />;
        case "commerce_widget":
            return <ShoppingCart size={13} className={cls} />;
        case "interactive_widget":
            return <Mail size={13} className={cls} />;
        default:
            return <Square size={12} className={cls} />;
    }
}

export default function NavigatorNode({
    node,
    depth = 0,
    expandedIds,
    onToggleExpand,
    selectedNodeId,
    renamingNodeId = null,
    searchQuery = "",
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
    const [dropState, setDropState] = useState(null); // null | "before" | "inside" | "after" | "invalid"
    const [renameDraft, setRenameDraft] = useState(node.label || "");
    const rowRef = useRef(null);
    const hoverExpandTimerRef = useRef(null);

    const isDark = sidebarTheme === "dark";
    const resolvedTargetId = node.targetNodeId || node.nodeId;
    const hasChildren = Array.isArray(node.children) && node.children.length > 0;
    const isExpanded = expandedIds.has(node.nodeId);
    const isSelected =
        selectedNodeId === resolvedTargetId || selectedNodeId === node.nodeId;
    const isRenaming = renamingNodeId === node.nodeId;
    const isLocked = Boolean(node.locked);
    const badge = getNodeBadge(node);

    useEffect(() => {
        if (isSelected && rowRef.current?.scrollIntoView) {
            rowRef.current.scrollIntoView({ block: "nearest" });
        }
    }, [isSelected]);

    useEffect(() => {
        return () => {
            if (hoverExpandTimerRef.current) clearTimeout(hoverExpandTimerRef.current);
        };
    }, []);

    const canRename =
        !isLocked &&
        (node.nodeType === "page" ||
            node.nodeType === "section" ||
            node.nodeType === "container" ||
            node.nodeType === "element");

    const canDelete =
        !isLocked &&
        (node.nodeType === "element" ||
            node.nodeType === "container" ||
            (node.nodeType === "section" && !node.isCore) ||
            (node.nodeType === "page" && !node.isHomePage));

    const canToggleVisible =
        !isLocked &&
        (node.nodeType === "element" ||
            node.nodeType === "container" ||
            (node.nodeType === "section" && node.sectionId !== "navbar"));

    const isDraggable =
        !isLocked &&
        (node.nodeType === "element" ||
            (node.nodeType === "page" && !node.isHomePage) ||
            ((node.nodeType === "section" || node.nodeType === "container") &&
                node.sectionId !== "navbar" &&
                node.sectionId !== "footer"));

    const handleDragStart = (e) => {
        if (!isDraggable) return;
        e.stopPropagation();
        if (node.nodeType === "page") {
            startStudioDrag(e, { moveTreePage: true, pageId: node.pageId });
            return;
        }
        if (node.nodeId?.startsWith("section:")) {
            startStudioDrag(e, {
                moveTreeSection: true,
                pageId: node.pageId,
                sectionId: node.sectionId,
            });
            return;
        }
        const isStandalone = node.sectionId?.startsWith("el-");
        const parts = node.nodeId?.split(":") || [];
        const fromContainerPath =
            parts.length >= 4 ? parts.slice(2, -1).join(":") : node.sectionId;
        startStudioDrag(
            e,
            isStandalone
                ? { moveExistingSectionElement: true, fromSectionId: node.sectionId }
                : {
                      moveExistingChild: true,
                      fromSectionId: node.sectionId,
                      fromContainerPath,
                      elementId: node.elementId,
                  }
        );
    };

    const handleDragOver = (e) => {
        if (!hasStudioDrag(e)) return;
        e.preventDefault();
        e.stopPropagation();

        const payload = readStudioDrag(e);
        if (payload && !isValidTreeDrop({ dragPayload: payload, targetNode: node })) {
            setDropState("invalid");
            return;
        }

        const rect = e.currentTarget.getBoundingClientRect();
        const relY = (e.clientY - rect.top) / Math.max(1, rect.height);
        if (node.nodeType === "container" && relY >= 0.25 && relY <= 0.75) {
            setDropState("inside");
        } else {
            setDropState(relY < 0.5 ? "before" : "after");
        }

        // Auto-expand collapsed nodes on hover
        if (hasChildren && !isExpanded && !hoverExpandTimerRef.current) {
            hoverExpandTimerRef.current = setTimeout(() => {
                onToggleExpand?.(node.nodeId);
                hoverExpandTimerRef.current = null;
            }, 420);
        }
    };

    const clearHoverDrag = () => {
        setDropState(null);
        if (hoverExpandTimerRef.current) {
            clearTimeout(hoverExpandTimerRef.current);
            hoverExpandTimerRef.current = null;
        }
    };

    const handleDrop = (e) => {
        const position = dropState === "invalid" ? null : dropState || "after";
        clearHoverDrag();
        const payload = readStudioDrag(e);
        if (!payload || !position) return;
        if (!isValidTreeDrop({ dragPayload: payload, targetNode: node })) return;
        e.preventDefault();
        e.stopPropagation();
        onDropOnNode?.(node, payload, position);
    };

    const commitRename = (e) => {
        e?.preventDefault();
        if (renameDraft.trim()) {
            onCommitRename?.(node.nodeId, renameDraft.trim());
        } else {
            onCancelRename?.();
        }
    };

    const rowBgCls =
        dropState === "invalid"
            ? "bg-red-500/15 ring-1 ring-red-500"
            : dropState === "inside"
            ? "bg-[#EA580C]/15 ring-1 ring-[#EA580C]"
            : isSelected
            ? isDark
                ? "bg-[#EA580C]/20 font-semibold text-white ring-1 ring-[#EA580C]/50"
                : "bg-orange-50 font-semibold text-[#EA580C]"
            : isDark
            ? "text-neutral-300 hover:bg-neutral-800/80"
            : "text-gray-700 hover:bg-gray-100";

    return (
        <div className="relative">
            {dropState === "before" && (
                <div className="pointer-events-none absolute inset-x-1 top-0 z-20 h-0.5 rounded bg-[#EA580C]" />
            )}

            <div
                ref={rowRef}
                role="treeitem"
                aria-expanded={hasChildren ? isExpanded : undefined}
                aria-selected={isSelected}
                style={{ paddingLeft: `${depth * 13 + 6}px` }}
                draggable={isDraggable && !isRenaming}
                onDragStart={handleDragStart}
                onDragOver={handleDragOver}
                onDragLeave={clearHoverDrag}
                onDrop={handleDrop}
                onClick={() => {
                    if (node.nodeType === "folder") {
                        onToggleExpand?.(node.nodeId);
                        return;
                    }
                    onSelectNode?.(resolvedTargetId, node);
                }}
                onDoubleClick={(e) => {
                    e.stopPropagation();
                    if (canRename) {
                        setRenameDraft(node.label || "");
                        onStartRename?.(node.nodeId);
                    }
                }}
                onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (node.nodeType !== "folder") {
                        onSelectNode?.(resolvedTargetId, node);
                    }
                    onContextMenu?.({ node, x: e.clientX, y: e.clientY });
                }}
                className={`group relative flex cursor-pointer items-center gap-1.5 rounded-md py-1 pr-1.5 text-[12px] transition ${rowBgCls}`}
            >
                {hasChildren ? (
                    <button
                        type="button"
                        aria-label={isExpanded ? "Collapse" : "Expand"}
                        onClick={(e) => {
                            e.stopPropagation();
                            onToggleExpand?.(node.nodeId);
                        }}
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded ${
                            isDark
                                ? "text-neutral-500 hover:bg-neutral-700 hover:text-white"
                                : "text-gray-400 hover:bg-gray-200 hover:text-gray-800"
                        }`}
                    >
                        {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                    </button>
                ) : (
                    <span className="h-4 w-4 shrink-0" />
                )}

                {getDistinctNodeIcon(node, isExpanded, isSelected, isDark)}

                {isRenaming ? (
                    <form
                        onSubmit={commitRename}
                        onClick={(e) => e.stopPropagation()}
                        className="min-w-0 flex-1"
                    >
                        <input
                            type="text"
                            autoFocus
                            value={renameDraft}
                            onChange={(e) => setRenameDraft(e.target.value)}
                            onBlur={commitRename}
                            onKeyDown={(e) => {
                                if (e.key === "Escape") {
                                    e.stopPropagation();
                                    onCancelRename?.();
                                }
                            }}
                            className={`w-full rounded border px-1.5 py-0.5 text-xs outline-none ${
                                isDark
                                    ? "border-[#EA580C] bg-neutral-900 text-white"
                                    : "border-[#EA580C] bg-white text-gray-900"
                            }`}
                        />
                    </form>
                ) : (
                    <span
                        className={`min-w-0 flex-1 truncate ${
                            node.visible === false ? "opacity-45 line-through" : ""
                        }`}
                    >
                        <HighlightMatchText text={node.label} query={searchQuery} />
                    </span>
                )}

                {isLocked && (
                    <Lock
                        size={10}
                        title="Locked"
                        className="shrink-0 text-[#ECB150]"
                    />
                )}

                {badge && !isRenaming && (
                    <span
                        className={`hidden rounded px-1 py-0.5 text-[9px] font-medium group-hover:hidden sm:inline-block ${
                            isDark
                                ? "bg-neutral-800 text-neutral-400"
                                : "bg-gray-100 text-gray-500"
                        }`}
                    >
                        {badge}
                    </span>
                )}

                <div className="hidden shrink-0 items-center gap-0.5 group-hover:flex">
                    {canToggleVisible && (
                        <button
                            type="button"
                            title={node.visible === false ? "Show" : "Hide"}
                            onClick={(e) => {
                                e.stopPropagation();
                                onToggleVisible?.(node);
                            }}
                            className={`rounded p-0.5 ${
                                isDark
                                    ? "text-neutral-400 hover:bg-neutral-700 hover:text-white"
                                    : "text-gray-400 hover:bg-gray-200 hover:text-gray-800"
                            }`}
                        >
                            {node.visible === false ? <EyeOff size={11} /> : <Eye size={11} />}
                        </button>
                    )}
                    {canDelete && (
                        <button
                            type="button"
                            title="Delete"
                            onClick={(e) => {
                                e.stopPropagation();
                                onRequestDelete?.(node);
                            }}
                            className="rounded p-0.5 text-gray-400 hover:bg-red-500/15 hover:text-red-500"
                        >
                            <Trash2 size={11} />
                        </button>
                    )}
                </div>
            </div>

            {dropState === "after" && (
                <div className="pointer-events-none absolute inset-x-1 bottom-0 z-20 h-0.5 rounded bg-[#EA580C]" />
            )}

            {hasChildren && isExpanded && (
                <div
                    className={`ml-[11px] space-y-0.5 border-l ${
                        isDark ? "border-neutral-800" : "border-gray-200/80"
                    }`}
                >
                    {node.children.map((child) => (
                        <NavigatorNode
                            key={child.nodeId}
                            node={child}
                            depth={depth + 1}
                            expandedIds={expandedIds}
                            onToggleExpand={onToggleExpand}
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
                    ))}
                </div>
            )}
        </div>
    );
}
